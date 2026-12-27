import { each, extend, inArray, isArray, isPlainObject, isString, toDuration } from './internal-helpers/utils.js';

import { IS_ROUTE } from './internal-helpers/identity.js';

// what a param or query key is coerced to, by the name a spec may use for it
const TYPES = { string: String, number: Number, boolean: Boolean, date: Date };
const TYPE_LIST = Object.values(TYPES);

const inferType = (value) => (inArray(value?.constructor, TYPE_LIST) ? value.constructor : String);

// a list is a type or a default in brackets, [String] or ['a', 'b'], and what its spec says is said of each item
const normalizeSpec = (spec) => {
  const isType = inArray(isArray(spec) ? spec[0] : spec, TYPE_LIST);
  const options = isPlainObject(spec) ? spec : { [isType ? 'type' : 'default']: spec };
  const { type: rawType, default: value, allowed, validator, load } = options;
  const isList = isArray(rawType) || isArray(value);
  const [type] = [rawType].flat();
  const [example] = [value ?? [], allowed ?? []].flat();
  return {
    type: TYPES[type] ?? type ?? inferType(example),
    isList,
    default: isList ? (value ?? []) : value,
    allowed,
    validator,
    load,
  };
};

const isSectionConfig = (config) =>
  Boolean(config.index || config.routes || (config.layout && !config.view && !config.redirect));

const arm = (signal, id, clear) => {
  signal?.addEventListener('abort', () => clear(id), { once: true });
  return id;
};

export class Route {
  // brand route
  get [IS_ROUTE]() {
    return true;
  }
  static [Symbol.hasInstance](value) {
    return !!value?.[IS_ROUTE];
  }

  static defaults = {
    params: {},
    query: {},
    slots: {},
  };

  // the root is made by its router, with no parent; every route below takes the router from its parent
  constructor(options = {}, parent = null, router = parent?.router ?? null) {
    const { index, routes, ...routeOptions } = options;

    this.parent = parent;
    this.router = router;
    this.children = [];
    this.indexRoute = null;
    this.active = false;

    const defaults = new.target.defaults;
    extend(this, defaults, routeOptions, {
      params: { ...defaults.params, ...routeOptions.params },
      query: { ...defaults.query, ...routeOptions.query },
      slots: { ...defaults.slots, ...routeOptions.slots },
    });

    // '30m' keeps what the route loaded for that long
    if (isString(this.cache)) {
      const duration = toDuration(this.cache);
      this.cache = ({ previous }) => Date.now() - previous.at < duration;
    }

    this.path = this.normalizePath(routeOptions.path, parent);
    this.assertPathPrefix(this.path, parent);
    this.id = this.resolveId(routeOptions, parent);
    this.ancestors = parent ? [...parent.ancestors, this] : [this];
    this.segments = this.path === '/' ? [] : this.path.slice(1).split('/');
    this.paramSpecs = this.buildSpecs('params');
    // every :name in the path is a param, a String unless declared, and the rest segment is one named '*', last only
    each(this.segments, (segment) => {
      const name = segment === '*' ? '*' : (segment.startsWith(':') ? segment.slice(1).replace(/\?$/, '') : null);
      if (name) {
        this.paramSpecs[name] ??= { type: String };
      }
    });
    this.querySpecs = this.buildSpecs('query');

    if (this.name && this.router && (!this.isIndex || !this.router.routesByName.has(this.name))) {
      this.router.routesByName.set(this.name, this);
    }

    if (index) {
      this.index(index);
    }

    if (routes) {
      each(routes, (childOptions, key) => {
        const namedOptions = isString(key) && !childOptions.name
          ? { name: key, ...childOptions }
          : childOptions;
        if (isSectionConfig(namedOptions)) {
          this.section(namedOptions);
        }
        else {
          this.route(namedOptions);
        }
      });
    }

    if (this.isLeaf && this.router) {
      this.router.leaves.push(this);
      this.router.routeAdded?.();
    }
  }

  normalizePath(rawPath, parent) {
    if (!rawPath) {
      return parent?.path ?? '/';
    }
    const withLeading = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
    return withLeading.length > 1 && withLeading.endsWith('/')
      ? withLeading.slice(0, -1)
      : withLeading;
  }

  assertPathPrefix(path, parent) {
    if (parent?.path && parent.path !== '/' && path !== parent.path && !path.startsWith(`${parent.path}/`)) {
      throw new Error(`Route: path '${path}' must start with parent path '${parent.path}'`);
    }
    // it takes the rest of the url, so what is written after it would never be asked for
    if (path.includes('/*/')) {
      throw new Error(`Route: '*' must come last in path '${path}'`);
    }
  }

  resolveId(routeOptions, parent) {
    if (routeOptions.id) {
      return routeOptions.id;
    }
    if (this.isIndex && parent) {
      return routeOptions.name && routeOptions.name !== parent.name
        ? routeOptions.name
        : `${parent.id}:index`;
    }
    return this.name || this.path;
  }

  buildSpecs(field) {
    const specs = {};
    each(this.ancestors, (ancestor) => {
      each(ancestor[field], (rawSpec, key) => {
        specs[key] = normalizeSpec(rawSpec);
      });
    });
    return specs;
  }

  /*******************************
            Active Life
  *******************************/

  // a route's active life is its signal: whatever it stores while active hangs on it, and
  // onDestroyed is where that is released. what it shows lives with it too: its layout, its named
  // slot content and, as the leaf route, the page's view go through the router's seams when it
  // activates, are told when it or the data above it changes, and are destroyed when it deactivates.
  // rendered mirrors those three declarations with what the seams returned, a rendered element or
  // component, and the page they were rendered for

  activate(page) {
    this.abortController = new AbortController();
    this.abortSignal = this.abortController.signal;
    this.active = true;
    this.rendered = { page: null, slots: {} };
    this.render(page);
  }

  deactivate() {
    this.active = false;
    this.destroyViews();
    this.abortController?.abort('Route destroyed');
  }

  // told which slots, only those are rendered again: an override below entered or left. a route a
  // layout's cascade above it already rendered for this page is not rendered a second time
  update(page, { slots } = {}) {
    if (this.rendered.page === page) {
      return;
    }
    if (slots) {
      this.renderSlots(page, slots);
    }
    else {
      this.render(page);
    }
  }

  // each of the route's views through its seam: new, it is created, otherwise it is told. the
  // page's view swaps in place, a page going not-found, so one rendered for another page leaves
  // first. a layout that came back from its update as a new one has what hung inside it, this
  // route's own content and every route below, leave and come back
  render(page) {
    const { rendered } = this;
    const { layout, slots } = page.views?.find((entry) => entry.route === this) ?? {};
    const context = () => this.viewContext(page);
    const layoutBefore = rendered.layout;
    rendered.layout = this.createOrUpdateView({
      prior: rendered.layout,
      view: layout,
      placement: { parent: this.parentLayout(), slot: undefined },
      context,
    });
    if (layoutBefore !== undefined && rendered.layout !== layoutBefore) {
      // the routes below that stand; one not yet active renders when it activates
      const routes = page.activeRoutes.map((activeRoute) => activeRoute.route);
      const routesBelow = routes.slice(routes.indexOf(this) + 1).filter((route) => route.active);
      each([...routesBelow].reverse(), (route) => route.destroyViews());
      this.destroyViews({ keepLayout: true });
      each(routesBelow, (route) => route.render(page));
    }
    this.renderSlots(page, Object.keys(slots ?? {}));
    this.renderView(page);
  }

  // the page's view, which the last active route shows: its own as the leaf, or a status view
  // standing in for the routes below that are not on the page. a route that only became the last, or
  // stopped being it, is told this alone, its layout and slots left as they stand
  renderView(page) {
    const { rendered } = this;
    if (page.activeRoutes.at(-1)?.route === this) {
      if (rendered.view && rendered.page?.view !== page.view) {
        this.router.destroyView({ rendered: rendered.view });
        rendered.view = undefined;
      }
      rendered.view = this.createOrUpdateView({
        prior: rendered.view,
        view: page.view,
        placement: { parent: rendered.layout ?? this.parentLayout(), slot: undefined, route: this },
        context: () => this.viewContext(page, page.unresolvedRoutes?.[0]?.route),
      });
    }
    else if (rendered.view) {
      this.router.destroyView({ rendered: rendered.view });
      rendered.view = undefined;
    }
    rendered.page = page;
  }

  // the named slots through their seams. a slot a route below declares is the route below's to fill,
  // nearest to the leaf winning, and an explicit empty, null or false, is a declaration too: the
  // slot shows its own fallback
  renderSlots(page, names) {
    const { slots = {} } = page.views?.find((entry) => entry.route === this) ?? {};
    const parent = this.rendered.layout ?? this.parentLayout();
    const context = () => this.viewContext(page);
    each(names, (slot) => {
      const view = this.hasSlotBelow(page, slot) ? null : slots[slot];
      this.rendered.slots[slot] = this.createOrUpdateView({
        prior: this.rendered.slots[slot],
        view,
        placement: { parent, slot },
        context,
      });
    });
  }

  // whether an active route below this one on the page declares the slot, an explicit empty included
  hasSlotBelow(page, slot) {
    const routes = (page?.activeRoutes ?? []).map((activeRoute) => activeRoute.route);
    return routes.slice(routes.indexOf(this) + 1).some((other) => slot in other.slots);
  }

  // prior is the rendered view as it stands, context a thunk built only for a view that is created or told
  createOrUpdateView({ prior, view, placement, context }) {
    if (!view) {
      if (prior) {
        this.router.destroyView({ rendered: prior });
      }
      return undefined;
    }
    return prior
      ? this.router.updateView({ rendered: prior, view, placement, context: context() })
      : this.router.createView({ view, placement, context: context() });
  }

  // view first, layout last; the layout stays when what hung inside it is to come back. the record
  // is reset in place, since a render in progress holds it
  destroyViews({ keepLayout = false } = {}) {
    if (!this.rendered) {
      return;
    }
    const { layout, slots, view } = this.rendered;
    each([view, ...Object.values(slots), keepLayout ? null : layout], (rendered) => {
      if (rendered) {
        this.router.destroyView({ rendered });
      }
    });
    extend(this.rendered, { page: null, slots: {}, view: undefined, layout: keepLayout ? layout : undefined });
  }

  // the nearest rendered layout above this route, or null for the mount
  parentLayout() {
    let route = this.parent;
    while (route && !route.rendered?.layout) {
      route = route.parent;
    }
    return route?.rendered.layout ?? null;
  }

  // what a view sees: the page's params and query, and the data of this route and the routes above it
  // a status view speaks for the route that refused, was not found or failed, which is not the one it is drawn on
  viewContext(page, route = this) {
    const activeRoutes = (page.activeRoutes ?? []).filter((activeRoute) => inArray(activeRoute.route, this.ancestors));
    // the url is a hook's, which decides on it. a view has it on page, and its own props may hold slots
    const { url, ...context } = this.router.contextFor(this, page, { activeRoutes });
    return { ...context, route, page };
  }

  timeout(fn, ms) {
    return arm(this.abortSignal, setTimeout(fn, ms), clearTimeout);
  }

  interval(fn, ms) {
    return arm(this.abortSignal, setInterval(fn, ms), clearInterval);
  }

  /*******************************
             Structure
  *******************************/

  index(options = {}) {
    const child = new this.constructor({
      path: this.path,
      name: this.name,
      ...options,
      isIndex: true,
      isLeaf: true,
    }, this);
    this.indexRoute = child;
    this.children.push(child);
    return child;
  }

  section(options = {}) {
    const child = new this.constructor({ ...options, isSection: true, isLeaf: false }, this);
    this.children.push(child);
    return child;
  }

  route(options = {}) {
    const child = new this.constructor({ ...options, isLeaf: true }, this);
    this.children.push(child);
    return child;
  }
}

export const route = (options, parent) => new Route(options, parent);
