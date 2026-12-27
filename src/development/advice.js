import {
  each,
  isArray,
  isFunction,
  isObject,
  isPlainObject,
  isPromise,
  isString,
  toDuration,
} from '../internal-helpers/utils.js';
import { Navigator } from '../navigator.js';
import { Route } from '../route.js';
import { Router } from '../router.js';
import { DomView, View } from '../view.js';
import { warnOnce } from './warn-once.js';

// development warnings for mistakes the router can see
// * wraps router methods the way a plugin does, so the router itself ships none of this
// * only watches and never changes a result, so an app behaves the same once built
// * loaded through package.json's development condition, never by a production build

const nameOf = (route) => route.name ?? route.path ?? 'root';

const { catchNavigation, documentLoad } = Navigator.prototype;
const {
  afterCommit,
  begin,
  commitPage,
  evaluateData,
  getData,
  href,
  invalidate,
  loadRoute,
  resolveView,
  routeAdded,
  start,
} = Router.prototype;
const { assertPathPrefix, normalizePath, resolveId } = Route.prototype;
const { create: createDomView } = DomView.prototype;
const { findSlot, start: startView } = View.prototype;

/*******************************
              Data
*******************************/

// data that isnt a plain object reaches views as {}. a rejected promise is the router's to report
const checkData = async (route, value) => {
  const data = await Promise.resolve(value).catch(() => null);
  if (isObject(data) && !isPlainObject(data)) {
    const kind = isArray(data) ? 'an array' : `a ${data.constructor?.name ?? 'class instance'}`;
    warnOnce(
      `route '${
        nameOf(route)
      }': \`data()\` returned ${kind}, which is ignored because data must be a plain object. Return one, such as \`{ items }\``,
    );
  }
};

// warn only when data() directly reads a query key the route (and its ancestors) did not declare,
// so stray keys like ?utm_source never trigger noise and spreads ({ ...query }) stay quiet.
// a Proxy cannot be passed directly to structuredClone() or postMessage() in development (spread
// first: { ...query }), which is the one observable difference from production
const watchQuery = (route, query) => {
  if (!isObject(query)) {
    return query;
  }
  let enumerating = null;
  return new Proxy(query, {
    ownKeys(target) {
      const keys = Reflect.ownKeys(target);
      // spread ({ ...query }), Object.assign/entries/values and JSON.stringify list own keys right
      // before reading them; mark those keys so enumerating the bag never fires on stray URL params
      enumerating = new Set(keys);
      queueMicrotask(() => {
        enumerating = null;
      });
      return keys;
    },
    get(target, prop) {
      if (
        isString(prop)
        && !Object.hasOwn(route.querySpecs, prop)
        && !(prop in Object.prototype)
        && prop !== 'toJSON'
        && prop !== 'then'
        && !enumerating?.delete(prop)
      ) {
        warnOnce(
          `route '${
            nameOf(route)
          }': \`data()\` read undeclared query key '${prop}', so changes to '?${prop}=...' will not re-run \`data()\`. Declare it in \`query: { ${prop}: '' }\` on the route`,
        );
      }
      return Reflect.get(target, prop);
    },
  });
};

// the routes above load at the same time as this one, so data() has parent() and no data. a getter that a
// spread or a log leaves alone, on the context as the function gets it
const watchParent = (route, fn) => {
  const watched = (context) =>
    fn(Object.defineProperty(context, 'data', {
      get() {
        warnOnce(
          `route '${
            nameOf(route)
          }': \`data()\` read \`data\`, which it does not have, because every route's \`data()\` starts at once. Wait for the routes above with \`await parent()\`, as in \`data: async ({ parent }) => { const { team } = await parent(); ... }\``,
        );
      },
      enumerable: false,
      configurable: true,
    }));
  // solid names the function in its own message
  return Object.defineProperty(watched, 'name', { value: fn.name });
};

// changed is what a reactive router does with a later answer, which is checked as the first one is
Router.prototype.evaluateData = function(route, fn, context, { changed } = {}) {
  const isWatched = isFunction(fn) && context;
  const watched = isWatched ? { ...context, query: watchQuery(route, context.query) } : context;
  const checked = changed && ((later) => {
    checkData(route, later);
    return changed(later);
  });
  const value = evaluateData.call(this, route, isWatched ? watchParent(route, fn) : fn, watched, { changed: checked });
  checkData(route, value);
  return value;
};

// a child route's data key replaces its parent's without a word, so warn
Router.prototype.getData = function(activeRoutes) {
  const owners = new Map();
  for (const { route, data } of activeRoutes) {
    if (isPlainObject(data)) {
      for (const key of Object.keys(data)) {
        const owner = owners.get(key);
        if (owner && owner !== route) {
          warnOnce(
            `route '${nameOf(route)}': \`data()\` key '${key}' replaces '${key}' from parent route '${
              nameOf(owner)
            }'. Rename one if views need both`,
          );
        }
        owners.set(key, route);
      }
    }
  }
  return getData.call(this, activeRoutes);
};

/*******************************
              Views
*******************************/

// a bare () => import() is a plain function, so the router takes it for a view
// the pattern also matches what webpack and esbuild compile import() to
const BARE_IMPORT = /^\(\)\s*=>\s*(import\(|__webpack_require__\.e\(|Promise\.resolve\(\)\.then\()/;

Router.prototype.resolveView = function(view) {
  if (isFunction(view) && BARE_IMPORT.test(view)) {
    warnOnce(
      "a view is a bare `() => import(...)`, which is treated as the view itself, so the view it exports never renders. Wrap it in `lazy()`, as in `view: lazy(() => import('./page.js'))`",
    );
  }
  return resolveView.call(this, view);
};

// the fix to add
const howToFind = ({ slot, ancestors }) => {
  if (slot) {
    return ancestors.length
      ? `. Add \`<slot name="${slot}"></slot>\` to one`
      : '. Add a `layout` to a route above to show it in';
  }
  return ancestors.length
    ? '. Add `<slot></slot>` to the layout where the child view should render'
    : '. Add it to your HTML, or call `start()` after the element exists';
};

// a tag that a value could bring along: <img, </p, <!--
const TAG = /<[a-z/!]/i;

// where a value with a tag in it stands in a view's plain string as it is, or null. a long list is looked at only
// in part, and [] in place of an index, so one mistake is said once
const findUnescaped = (markup, context) => {
  const seen = new Set();
  let looks = 0;
  const look = (value, path) => {
    if (isString(value)) {
      return TAG.test(value) && markup.includes(value) ? path : null;
    }
    if (!(isArray(value) || isPlainObject(value)) || seen.has(value)) {
      return null;
    }
    seen.add(value);
    let found = null;
    each(value, (item, key) => {
      found = look(item, isArray(value) ? `${path}[]` : `${path}.${key}`);
      return !found && ++looks < 2000;
    });
    return found;
  };
  return ['params', 'query', 'data', 'user'].map((key) => look(context[key], key)).find(Boolean);
};

const watchMarkup = (view, route) => (context) => {
  const result = view(context);
  // a string or html`` is what can be trimmed. in the browser such a list fails, and on a server commas stand in it
  if (isArray(result) && result.some((item) => item?.trim)) {
    warnOnce(
      `route '${
        nameOf(route)
      }': a view returned a list of markup, which cannot stand on its own. Put it in one html\`...\`, as in html\`\${items.map((item) => html\`<li>\${item.name}</li>\`)}\``,
    );
  }
  const path = isString(result) && findUnescaped(result, context);
  if (path) {
    warnOnce(
      `route '${
        nameOf(route)
      }': a view put \`${path}\` into its HTML as it is, so markup or a script in that value runs on your page. Return html\`...\`, which escapes what is filled in, and pass markup you trust through \`html.unsafe()\``,
    );
  }
  return result;
};

View.prototype.start = function(context) {
  const { view } = this;
  // the two kinds that take a string, the second on a server
  if (isFunction(view) && (this instanceof DomView || 'raw' in this)) {
    this.view = watchMarkup(view, this.placement.route ?? context.route ?? this.router.root);
  }
  try {
    return startView.call(this, context);
  }
  catch (error) {
    if (!globalThis.document && error instanceof ReferenceError) {
      error.message =
        '`nav-router` needs a browser DOM to render views. Call `start()` in the browser, not on the server';
    }
    throw error;
  }
  finally {
    this.view = view;
    watchSlot(this);
  }
};

// a page's slot goes to the nearest layout, which can be one that has no place for it. then it's shown nowhere, and
// nobody is told. a framework reads `view` off a view when it draws it, so the first read of it is watched for
// * looks a moment after the view has begun, when a framework has long drawn
// * says nothing where a route above names the slot. that is the cure, and the way to say that a layout shows it only at
//   times, such as a drawer that is shut
const watchSlot = (instance) => {
  const { slot, view, router, ancestors } = instance;
  const layout = globalThis.document && slot && instance.findLayout();
  if (!layout || ancestors.length < 2 || ancestors.some(({ route }) => slot in route.slots)) {
    return;
  }
  let isDrawn = false;
  const unwatch = (value) =>
    Object.defineProperty(instance, 'view', { value, writable: true, configurable: true, enumerable: true });
  Object.defineProperty(instance, 'view', {
    get: () => {
      isDrawn = true;
      unwatch(view);
      return view;
    },
    set: unwatch,
    configurable: true,
    enumerable: true,
  });
  setTimeout(() => {
    if (isDrawn || instance.failed || instance.ended || !router.page) {
      return;
    }
    const nameLayout = ({ route }) => (route.parent ? `route '${nameOf(route)}'` : 'the router itself');
    warnOnce(
      `route '${
        nameOf(instance.route)
      }' fills the slot '${slot}', and nothing shows it: it went to the nearest layout, that of ${
        nameLayout(layout)
      }. Add \`slots: { ${slot}: null }\` to the one whose layout has the place for it, ${
        ancestors.slice(1).map(nameLayout).join(' or ')
      }. Or to ${nameLayout(layout)}, if its layout shows the slot only at times`,
    );
  }, 500);
};

View.prototype.findSlot = function() {
  try {
    return findSlot.call(this);
  }
  catch (error) {
    // only the router's own errors get a hint. the browser's error for an invalid selector says enough
    if (error.message.startsWith('view: ')) {
      error.message += howToFind(this);
    }
    throw error;
  }
};

// returning a <template>'s live .content moves its children out on the first render and leaves later visits blank
const usedFragments = new WeakSet();
const checkTemplateContent = (viewInstance, target, result) => {
  const doc = target?.ownerDocument ?? globalThis.document;
  for (const node of [result].flat(Infinity)) {
    if (typeof DocumentFragment === 'function' && node instanceof DocumentFragment) {
      const fromDocTemplate = doc
        && [...doc.querySelectorAll('template')].some((template) => template.content === node);
      if (fromDocTemplate || (usedFragments.has(node) && !node.childNodes.length)) {
        warnOnce(
          `route '${
            nameOf(viewInstance.route ?? viewInstance.router.root)
          }': view returned a \`<template>\`'s \`.content\` directly, which empties the template after the first render and leaves later visits blank. Pass the \`<template>\` element directly, or return \`template.content.cloneNode(true)\``,
        );
      }
      usedFragments.add(node);
    }
  }
  return result;
};

DomView.prototype.create = function(args) {
  const { view, target } = args;
  return createDomView.call(this, {
    ...args,
    view: isFunction(view)
      ? (context) => checkTemplateContent(this, target, view(context))
      : checkTemplateContent(this, target, view),
  });
};

/*******************************
            Starting
*******************************/

// a RouterView starts its router as it comes and stops it as it goes. a condition around it that reads the
// router and closes while a page loads takes it away as soon as it starts, and brings it back, without an end
const starts = new WeakMap();

Router.prototype.start = async function(...args) {
  const count = (starts.get(this) ?? 0) + 1;
  starts.set(this, count);
  if (count === 1) {
    setTimeout(() => starts.delete(this));
  }
  if (globalThis.document && !globalThis.navigation) {
    warnOnce(
      '`window.navigation` is missing, so every link loads a new document. Import `@nav-router/polyfill` before your router, or `@nav-router/polyfill/sync` in a test with jsdom or happy-dom',
    );
  }
  if (count > 20) {
    throw new Error(
      'RouterView: it was taken away and shown again without an end, because a condition around it closes while a page loads, and a RouterView that goes away stops its router. Leave it on the page, and show that something loads with `statusViews: { loading: ... }` or beside it',
    );
  }
  return start.apply(this, args);
};

/*******************************
             Mount
*******************************/

// what the page had in <body> before the app
// * a script has already run, and the announcer plugin puts its own element back, so losing those is no loss
const NOT_CONTENT = 'script, noscript, [data-router-announcer]';
const contentOf = (body) =>
  [...(body?.childNodes ?? [])].filter((node) =>
    node.matches ? !node.matches(NOT_CONTENT) : node.nodeType === Node.TEXT_NODE && node.data.trim()
  );

const contentByRouter = new WeakMap();

// most frameworks remove what is in the element they mount in, some only when the next page replaces the first.
// `mount` is <body> by default, so that can be the page's own header
// * looks as soon as the page has rendered, before onRender, where an app may remove its own splash screen
Router.prototype.commitPage = function(write, event) {
  let page;
  const checkLeafView = () => {
    const rendersViews = Boolean(this.View ?? this.constructor.View)
      && !(this.constructor === Router && this.config.mount === false);
    const leaf = page?.route;
    if (
      rendersViews
      && page?.status === 'ok'
      && leaf?.isLeaf
      && leaf.view === undefined
      && page.view == null
      && leaf.component === undefined
      && !Object.keys(leaf.slots ?? {}).length
    ) {
      warnOnce(
        `route '${
          nameOf(leaf)
        }' matched, and rendered nothing because it has no \`view\`. Add \`view\`, or \`view: null\` if it should render nothing`,
      );
    }
    const { status } = page ?? {};
    if (
      rendersViews && leaf && ['forbidden', 'notFound'].includes(status)
      && this.getStatusView(leaf, status) === undefined
    ) {
      warnOnce(
        `route '${nameOf(leaf)}' ${
          status === 'forbidden' ? 'refused this user' : 'answered `notFound()`'
        }, and rendered nothing because there is no \`${status}\` view. Add \`statusViews: { ${status}: ... }\` to the route or one above it, or \`${status}: null\` if it should render nothing`,
      );
    }
  };
  if (this.config.mount !== 'body') {
    const committed = commitPage.call(this, () => (page = write()), event);
    checkLeafView();
    return committed;
  }
  const content = (contentByRouter.get(this) ?? contentOf(globalThis.document?.body)).filter((node) =>
    node.isConnected
  );
  const committed = commitPage.call(this, () => (page = write()), event);
  checkLeafView();
  const removed = content.filter((node) => !node.isConnected);
  // said once for a router, though react leaves a <style> for the next page to remove
  contentByRouter.set(this, removed.length ? [] : content);
  if (removed.length) {
    const names = removed.slice(0, 3).map(({ localName, id }) =>
      localName ? `\`<${localName}${id ? ` id="${id}"` : ''}>\`` : 'text'
    );
    const more = removed.length > 3 ? ` and ${removed.length - 3} more` : '';
    warnOnce(
      `the app is mounted in \`<body>\`, the default for \`mount\`, and rendering there removed ${
        names.join(', ')
      }${more}. Set \`mount\` to an element of its own, as in \`mount: '#app'\``,
    );
  }
  return committed;
};

/*******************************
            Targets
*******************************/

// a string that isnt a route name is read as a url, so a mistyped name becomes a relative path
// a url starts with /, ?, #, a dot or a scheme. a bare word is a mistyped name
const ADDRESS = /^([/?#]|\.\.?(\/|$)|[a-z][a-z\d+.-]*:)/i;

Router.prototype.href = function(target, args, options) {
  if (typeof target === 'number') {
    const hint = Number.isNaN(target)
      ? '`NaN` is not a route or path'
      : target === 0
      ? '`0` is a number, not a route or path. Call `reload()` to reload the current page'
      : target === -1
      ? '`-1` is a number, not a route or path. Call `back()` to step back in history'
      : target === 1
      ? '`1` is a number, not a route or path. Call `forward()` to step forward in history'
      : `\`${target}\` is a number, not a route or path. Use \`back()\`, \`forward()\` or \`traverseTo(key)\` to move through history`;
    warnOnce(hint);
  }
  else if (isString(target) && target && !this.routeFor(target) && !ADDRESS.test(target)) {
    warnOnce(`no route is named '${target}', so it was treated as a path. Check the name, or start a path with \`/\``);
  }
  return href.call(this, target, args, options);
};

Router.prototype.invalidate = function(...args) {
  const [target] = args;
  if (isString(target) && !this.routesByName.has(target)) {
    warnOnce(
      `no route is named '${target}', so \`invalidate()\` did nothing. It takes a route's name or a \`Route\`, not a path`,
    );
  }
  return invalidate.apply(this, args);
};

/*******************************
            Options
*******************************/

// routes carry an app's own keys and plugins add more, so an arbitrary key cant be flagged;
// only known options in the wrong place or option names from other routers (history, children, component) are
const STATUS_VIEWS = new Set(['notFound', 'forbidden', 'error', 'loading']);
// short names are left out, since a real word is one letter from each: date, note, views, titles, slot, side
const ROUTE_TYPO_TARGETS = [
  'permission',
  'redirect',
  'statusViews',
  'onCreated',
  'onUpdated',
  'onDestroyed',
  'canLeave',
];
const ROUTER_TYPO_TARGETS = [
  'identity',
  'signInRoute',
  'loadingDelay',
  'loadingMin',
  'restoreScroll',
  'attachGlobal',
  'onRender',
  'onChange',
  'onError',
  'chunkReload',
  'formatTitle',
  'timelineGroup',
  'viewTransitions',
  'setupApp',
];

// the only real words one letter from these names. an app may use one for its own data, as in
// permissions: ['admin'], so only a function there is taken for a mistake
const REAL_WORDS = new Set(['identify', 'permissions', 'redirects']);

const isOneEditFrom = (a, b) => {
  if (a === b) {
    return false;
  }
  if (a.toLowerCase() === b.toLowerCase()) {
    return true;
  }
  const la = a.length;
  const lb = b.length;
  if (Math.abs(la - lb) > 1) {
    return false;
  }
  let index = 0;
  while (index < la && index < lb && a[index] === b[index]) {
    index++;
  }
  if (la === lb) {
    if (a.slice(index + 1) === b.slice(index + 1)) {
      return true;
    }
    return a[index] === b[index + 1] && a[index + 1] === b[index] && a.slice(index + 2) === b.slice(index + 2);
  }
  return la < lb ? a.slice(index) === b.slice(index + 1) : a.slice(index + 1) === b.slice(index);
};

const typoFor = (key, value, routerDefaults, isRoot) => {
  if (key in routerDefaults || (REAL_WORDS.has(key) && !isFunction(value))) {
    return null;
  }
  if (key === 'onDestroy') {
    return 'onDestroyed';
  }
  const targets = isRoot ? [...ROUTE_TYPO_TARGETS, ...ROUTER_TYPO_TARGETS] : ROUTE_TYPO_TARGETS;
  return targets.find((target) => isOneEditFrom(key, target)) ?? null;
};

const rawPaths = new WeakMap();

Route.prototype.normalizePath = function(rawPath, parent) {
  if (rawPath != null) {
    rawPaths.set(this, rawPath);
    const named = rawPath.split('/').find((segment) => segment.includes('*') && segment !== '*');
    if (named) {
      warnOnce(
        `route '${
          nameOf(this)
        }': \`${named}\` in '${rawPath}' is no wildcard. A wildcard is \`*\` by itself at the end of a path, and what it matched is \`params['*']\``,
      );
    }
  }
  return normalizePath.call(this, rawPath, parent);
};

Route.prototype.assertPathPrefix = function(path, parent) {
  try {
    return assertPathPrefix.call(this, path, parent);
  }
  catch (error) {
    if (path.includes('/*/')) {
      throw error;
    }
    const raw = rawPaths.get(this) ?? path;
    // a path with no leading slash was meant as relative, so the full path is known
    const full = raw.startsWith('/') ? '' : ` '${parent.path}${path}'`;
    error.message =
      `Route: path '${raw}' must start with its parent's path '${parent.path}' because relative child paths are not supported. Write the full path${full} so any URL can be found with one search`;
    throw error;
  }
};

Route.prototype.resolveId = function(routeOptions, parent) {
  const prefix = !parent && !this.name ? 'router' : `route '${nameOf(this)}'`;
  const routerDefaults = this.router?.constructor.defaults ?? Router.defaults;
  each(routeOptions, (value, key) => {
    if (STATUS_VIEWS.has(key)) {
      warnOnce(`${prefix}: \`${key}\` belongs inside \`statusViews: { ${key}: ... }\``);
    }
    else if (parent && key in routerDefaults) {
      warnOnce(`${prefix}: \`${key}\` is a router setting, not a route option. Pass it to \`router({ ${key}: ... })\``);
    }
    else if (!parent && key === 'history') {
      warnOnce(
        "router: `history` is not a router setting; `nav-router` uses the browser's Navigation API directly. Leave it out",
      );
    }
    else if (!parent && key === 'holdCommit') {
      warnOnce(
        'router: `holdCommit` was removed because the URL now changes together with the page or its loading view. Set `loadingDelay`, the time from the click to the loading view',
      );
    }
    else if (key === 'children' && routeOptions.routes === undefined) {
      warnOnce(`${prefix}: use \`routes\` instead of \`children\``);
    }
    else if (key === 'component') {
      const hasNested = !this.isLeaf || routeOptions.children !== undefined;
      if (hasNested ? routeOptions.layout === undefined : routeOptions.view === undefined) {
        warnOnce(`${prefix}: use \`${hasNested ? 'layout' : 'view'}\` instead of \`component\``);
      }
    }
    else {
      const meant = typoFor(key, value, routerDefaults, !parent);
      if (meant && routeOptions[meant] === undefined) {
        warnOnce(`${prefix}: \`${key}\` is not a known option. Did you mean \`${meant}\`?`);
      }
    }
  });
  return resolveId.call(this, routeOptions, parent);
};

/*******************************
            Shapes
*******************************/

// two leaf routes whose paths differ only in param names leave the second unreachable, since the first wins ties
// routes with param specs are skipped, as a spec can tell them apart
const plainShape = (route) =>
  route.ancestors.some((ancestor) => Object.keys(ancestor.params).length)
    ? null
    : route.segments.map((segment) => (segment.startsWith(':') ? (segment.endsWith('?') ? ':?' : ':') : `=${segment}`))
      .join('/');

const shapesByRouter = new WeakMap();
const namesByRouter = new WeakMap();

// a dev server runs a saved file again, and the routes in it come a second time as they were. that is once a page
// stands: before it, the same route twice is somebody's mistake
const isSameAgain = (router, prior, route) =>
  prior === route || (router.page && prior.id === route.id && prior.path === route.path);

// a name belongs to one route, and the last one to take it wins. an index shares its section's
const checkNames = (router, leaf) => {
  let names = namesByRouter.get(router);
  if (!names) {
    names = new Map();
    namesByRouter.set(router, names);
  }
  each(leaf?.ancestors ?? [], (route) => {
    // a section comes by once for every page in it
    if (!route.name || route.isIndex || names.has(route)) {
      return;
    }
    const prior = names.get(route.name);
    names.set(route, true).set(route.name, route);
    if (prior && !isSameAgain(router, prior, route)) {
      // a section is announced with its first page, so the one that comes by last need not be the one that has the name
      const { path } = router.routesByName.get(route.name);
      warnOnce(
        `two routes are named '${route.name}' ('${prior.path}' and '${route.path}'), so \`href('${route.name}')\` always gives '${path}'. Give one of them another \`name\``,
      );
    }
  });
};

// href(), navigate() and update() take params and query in one object, where a param comes first.
// a route below inherits both, so it is said of the topmost route that has the two
const checkKeys = (leaf) => {
  each(Object.keys(leaf?.querySpecs ?? {}), (key) => {
    const route = leaf.ancestors.find(({ paramSpecs, querySpecs }) => paramSpecs[key] && querySpecs[key]);
    if (route) {
      warnOnce(
        `route '${
          nameOf(route)
        }': '${key}' is both a param and a query key, and \`href()\`, \`navigate()\` and \`update()\` always take it for the param. Rename one of them`,
      );
    }
  });
};

Router.prototype.routeAdded = function() {
  const leaf = this.leaves.at(-1);
  checkNames(this, leaf);
  checkKeys(leaf);
  const shape = leaf && plainShape(leaf);
  if (shape != null) {
    let shapes = shapesByRouter.get(this);
    if (!shapes) {
      shapes = new Map();
      shapesByRouter.set(this, shapes);
    }
    const prior = shapes.get(shape);
    if (!prior || isSameAgain(this, prior, leaf)) {
      shapes.set(shape, leaf);
    }
    else {
      warnOnce(
        `route '${nameOf(leaf)}' ('${leaf.path}') can never match, because '${
          nameOf(prior)
        }' ('${prior.path}') matches the same URLs and was added first. Remove one, or add a \`params\` spec that tells them apart`,
      );
    }
  }
  return routeAdded.call(this);
};

/*******************************
          Environment
*******************************/

// the browser refused it: a state it can't copy, or an entry that isn't there. awaiting it doesn't throw, so it's said here
Navigator.prototype.catchNavigation = function(result) {
  const caught = catchNavigation.call(this, result);
  caught.finished?.catch((error) => {
    if (error?.name !== 'AbortError' && error !== this.router.error?.error) {
      warnOnce(`the browser refused a navigation: ${error?.message ?? error}`);
    }
  });
  return caught;
};

// without window.navigation, navigate(), reload() and back() fall back to a full page load and
// return promises that never settle. a real browser unloads the page. jsdom and happy-dom hang the test
Navigator.prototype.documentLoad = function(load) {
  warnOnce(
    '`window.navigation` is missing, so `navigate()`, `reload()` and `back()` fall back to a full page load and their promises never settle, which hangs a test in jsdom or happy-dom. Import `@nav-router/polyfill/sync` there, or test in a real browser, such as Playwright or Vitest browser mode',
  );
  return documentLoad.call(this, load);
};

/*******************************
             Access
*******************************/

// when a route or ancestor has an async permission guard, canAccess() returns a Promise, which is
// truthy in `if (canAccess(...))` or `{#if canAccess(...)}` and leaks restricted links.
// both `await` and `.then()`/`Promise.all()` read `promise.constructor` (ECMAScript
// PromiseResolve / SpeciesConstructor), whereas truthiness checks do not. an own getter on
// `constructor` tells waited-for promises apart from ones used as a boolean without changing values
export const watchAccess = (canAccess) => (target, args) => {
  const result = canAccess(target, args);
  if (isPromise(result)) {
    let used = false;
    Object.defineProperty(result, 'constructor', {
      configurable: true,
      get() {
        used = true;
        return Promise;
      },
    });
    setTimeout(() => {
      if (!used) {
        const label = isString(target) ? `'${target}'` : `'${target ? nameOf(target) : String(target)}'`;
        warnOnce(
          `\`canAccess(${label})\` returned a Promise because a \`permission\` guard is async, so using it in an \`if\` treats it as true. Await it, or keep guards checked by \`canAccess()\` synchronous`,
        );
      }
    }, 0);
  }
  return result;
};

// update() changes params or query on the matched route; before start() settles a page or on a 404 URL it does nothing
export const watchUpdate = (update, getRouter) => (args, options) => {
  const instance = getRouter();
  const [pending, current, page] = instance
    ? instance.untrack(() => [instance.pending, instance.current, instance.page])
    : [];
  const base = pending ?? current;
  if (instance && !base?.route) {
    warnOnce(
      page
        ? '`update()` did nothing because the current URL did not match a route'
        : '`update()` did nothing because the router has not started yet. Call `start()` first',
    );
  }
  return update(args, options);
};

/*******************************
           Load Times
*******************************/

const now = () => globalThis.performance?.now() ?? Date.now();
const navTimings = new WeakMap();
const dataTimes = new WeakMap();
const visitsByRouter = new WeakMap();
const warnedHeldRouters = new WeakSet();
const warnedSlowRouters = new WeakSet();

const recordVisit = (router, route, visit) => {
  let byRoute = visitsByRouter.get(router);
  if (!byRoute) {
    byRoute = new WeakMap();
    visitsByRouter.set(router, byRoute);
  }
  let history = byRoute.get(route);
  if (!history) {
    history = [];
    byRoute.set(route, history);
  }
  history.push(visit);
  if (history.length > 5) {
    history.shift();
  }
  return history;
};

const warnSlowOnce = (router, message) => {
  if (!warnedSlowRouters.has(router)) {
    warnedSlowRouters.add(router);
    console.warn(`[nav-router] ${message}`);
  }
};

// start the clock where the router does (ahead of guards), and note when ready settles before stay()
Router.prototype.begin = function(matched, event, isQueryOnly, isSamePage, identity) {
  const startedAt = now();
  const work = begin.call(this, matched, event, isQueryOnly, isSamePage, identity);
  if (!event?.initial && !isSamePage && !this.hydrating) {
    const timing = { startedAt, readyAt: null };
    navTimings.set(work, timing);
    work.ready.then(
      (result) => {
        if (result?.status === 'ok') {
          timing.readyAt = now();
        }
      },
      () => {},
    );
  }
  return work;
};

// measure data() alone so a dev server compiling a lazy view chunk never triggers a slow-data warning
Router.prototype.loadRoute = async function(route, matched, options) {
  if (route.data === undefined || this.hydrating || !options?.page) {
    return loadRoute.call(this, route, matched, options);
  }
  const startedAt = now();
  const activeRoute = await loadRoute.call(this, route, matched, options);
  const signal = options.signal;
  if (signal && !this.isAborted(signal)) {
    const elapsed = Math.round(now() - startedAt);
    dataTimes.set(signal, Math.max(dataTimes.get(signal) ?? 0, elapsed));
  }
  return activeRoute;
};

Router.prototype.afterCommit = async function(work, event, options) {
  try {
    return await afterCommit.call(this, work, event, options);
  }
  finally {
    const signal = event?.signal;
    const dataMs = signal ? dataTimes.get(signal) : undefined;
    if (signal) {
      dataTimes.delete(signal);
    }
    const active = work?.redirected ?? work;
    const timing = active && navTimings.get(active);
    if (timing) {
      navTimings.delete(active);
    }
    if (
      !event?.initial
      && !active?.isSamePage
      && signal
      && !this.isAborted(signal)
      && this.page?.status === 'ok'
    ) {
      const route = active.matched.route;
      const loadingView = this.getStatusView(route, 'loading');
      if (loadingView && timing?.readyAt != null) {
        const delay = toDuration(this.config.loadingDelay);
        const min = toDuration(this.config.loadingMin);
        const readyMs = Math.round(timing.readyAt - timing.startedAt);
        const shownMs = Math.round(now() - timing.startedAt);
        const waited = shownMs - readyMs;
        const held = waited >= 35 && readyMs > delay && delay + min - readyMs >= 35;
        const history = recordVisit(this, route, { held, readyMs, shownMs });
        if (held && !warnedHeldRouters.has(this)) {
          const heldCount = history.filter((item) => item.held).length;
          if (heldCount >= 2 && heldCount * 2 >= history.length) {
            warnedHeldRouters.add(this);
            const suggestedDelay = Math.ceil((readyMs + 15) / 50) * 50;
            const advice = suggestedDelay <= 300 && suggestedDelay > delay
              ? `If your server answers like this in production, \`loadingDelay: '${suggestedDelay}ms'\` shows the page as soon as it's ready. A slower page then says that it's loading ${
                suggestedDelay - delay
              }ms later`
              : 'A lower `loadingMin` would show it sooner';
            console.warn(
              `[nav-router] route '${
                nameOf(route)
              }' was ready after ${readyMs}ms and shown at ${shownMs}ms, on ${heldCount} of its last ${history.length} visits. The loading view came at \`loadingDelay\` (${delay}ms) and stayed for \`loadingMin\` (${min}ms). ${advice}`,
            );
          }
        }
      }
      else if (loadingView === undefined && dataMs >= 500) {
        warnSlowOnce(
          this,
          `route '${
            nameOf(route)
          }' took ${dataMs}ms to load its data, and nothing on the screen said so. Give it a loading view with \`statusViews: { loading: ... }\`, on the route or on one above it`,
        );
      }
    }
  }
};
