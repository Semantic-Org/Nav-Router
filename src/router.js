import {
  each,
  extend,
  inArray,
  isArray,
  isEqual,
  isFunction,
  isPlainObject,
  isPromise,
  isString,
  noop,
  toBoolean,
  toDate,
  toDuration,
  toNumber,
  toString,
  wait,
} from './internal-helpers/utils.js';

import { isLazy } from './helpers/lazy.js';
import { getRouter, setRouter } from './helpers/router.js';
import { IS_ROUTER } from './internal-helpers/identity.js';
import { Navigator } from './navigator.js';
import { Route } from './route.js';
import { DomView } from './view.js';

// what a data() returns through notFound(), at navigation or on the standing page
const NOT_FOUND = Symbol('notFound');

// the routers waiting to hear who the user is. kept apart, so a logged router does not show it
const unanswered = new WeakSet();

// the routers whose user no guard has seen yet
const unseen = new WeakSet();

// what the navigation on its way has asked of each route, the router's loads once it lands
const nextLoads = new WeakMap();

// the pages and layouts that routes have left, the innermost first, until the next page has taken their places
const leftViews = new WeakMap();

// whether a param or a query key is another value than it was
const keysChanged = (keys, previous, next) => keys.some((key) => !isEqual(previous?.[key], next[key]));
const formatParam = (value) => (value instanceof Date ? value.toISOString() : String(value));
const titleText = (value) => (value == null || value === false || value === '' ? null : String(value));

export class Router {
  /*******************************
            Integration
  *******************************/

  // what an integration's router overrides: the view it renders with, and how a moment is held

  // the view a route's layout, slots and page are made with. the native one by default, functions
  // returning markup or nodes, so a plain app renders from one import; an integration's router
  // names its own. where there is no document, a server or a test, there is no page to render to
  // and so no view
  static View = globalThis.document ? DomView : null;

  // writes that belong together, one moment to anything watching: the page's write, its settle
  // and its render. nothing here, where nothing watches. a reactive router holds its notifications
  // to the end, and a renderer with its own schedule commits the page once
  batch(fn) {
    return fn();
  }

  // a no-op without reactivity
  // the navigate handler runs inside it, so an effect that navigates isnt re-run by its own navigation
  untrack(fn) {
    return fn();
  }

  // brand router
  get [IS_ROUTER]() {
    return true;
  }
  static [Symbol.hasInstance](value) {
    return !!value?.[IS_ROUTER];
  }

  static defaults = {
    base: '',
    // where the app goes on the page, a selector or an element
    mount: 'body',
    signInRoute: null,
    // the user the guards read: a value, or a function of the navigation returning one or a promise of one
    identity: null,
    // from the click, how long the page on screen stays before the loading view takes over
    loadingDelay: '200ms',
    loadingMin: '100ms',
    restoreScroll: null,
    attachGlobal: 'router',
    // the one state key declared here: the user the guards read. config keeps the last that a setting named,
    // this one or what identity answered, and router.user may be the app's
    user: null,
    onRender: null,
    onChange: null,
    // every error the router meets, a navigation that fails or a view that fails to render, with
    // the context of the route it was met at when there is one. logged, unless the app says otherwise
    onError: (error) => console.error(error),
    // whether data recomputed outside a navigation changed: a deep compare, since a render costs more
    // than the walk. plain data asks it of the whole entry, and a reactive entry asks its cells instead
    dataChanged: (previous, next) => !isEqual(next, previous),
  };

  // one bag: the keys the defaults declare are the router's settings, every other key is the root
  // route's, so the router holds nothing of a route's and the root nothing of the router's. a key
  // neither knows lands on the root, unchecked, as it landed on the router before
  constructor(options = {}) {
    const defaults = new.target.defaults; // new.target so a subclass can declare its own defaults
    const settings = {};
    const routeOptions = {};
    each(options, (value, key) => {
      const owner = key in defaults ? settings : routeOptions;
      owner[key] = value;
    });
    // the resolved settings, read from here and nowhere else; a plugin's default lands here too
    this.config = extend({}, defaults, settings);
    this.config.base = this.normalizeBase(this.config.base);
    // not settings, though declared among the defaults so the constructor keeps them from the root
    // route: the user is state that identity and the app write, the callbacks are the app's to assign
    let { user } = this.config;
    Object.defineProperty(this, 'user', {
      get: () => user,
      set: (next) => {
        const isChanged = this.config.dataChanged(user, next);
        user = next;
        if (isChanged) {
          unseen.add(this);
          this.checkUser();
        }
      },
      enumerable: true,
      configurable: true,
    });
    this.onRender = this.config.onRender;
    this.onChange = this.config.onChange;
    this.onError = this.config.onError;

    this.routesByName = new Map();
    this.leaves = [];
    this.root = new Route({ ...routeOptions, isSection: true }, null, this);
    this.documentTitle = null;

    this.current = null;
    this.page = null;
    this.pending = null;
    this.error = null;

    // what each route last loaded that reached the page: its data, and the params, query, user and url it was for
    this.loads = new Map();
    this.timers = new Set();
    this.listeners = new Set();
    this.initialAbort = null;

    this.navigator = new Navigator(this);
  }

  // the tree is built on the root, through the router
  index(options) {
    return this.root.index(options);
  }

  section(options) {
    return this.root.section(options);
  }

  route(options) {
    return this.root.route(options);
  }

  normalizeBase(base) {
    if (!base || base === '/') {
      return '';
    }
    const withLeading = base.startsWith('/') ? base : `/${base}`;
    return withLeading.endsWith('/') ? withLeading.slice(0, -1) : withLeading;
  }

  /*******************************
             Lifecycle
  *******************************/

  async start({ url } = {}) {
    this.documentTitle = globalThis.document?.title;
    this.navigator.attach();
    // the helpers reach the started router; on a server, setRouter writes into the request's scope box
    setRouter(this);
    if (this.config.attachGlobal && globalThis.window) {
      globalThis[this.config.attachGlobal] = this;
    }

    const initialUrl = url ?? globalThis.location?.href
      ?? this.navigator.entry?.url
      ?? (this.config.base || '/');

    const matched = this.match(initialUrl);
    this.initialAbort?.abort();
    const controller = new AbortController();
    this.initialAbort = controller;
    // the one navigation the platform fires no event for: the same entering flow, a stand-in event
    const event = {
      initial: true,
      navigationType: this.navigator.activation?.navigationType ?? 'push',
      destination: { key: null },
      signal: controller.signal,
    };
    try {
      if (matched) {
        this.setPending(matched, event.navigationType, controller.signal);
        await this.afterCommit(this.begin(matched, event), event);
      }
      else {
        await this.applyNotFound(initialUrl, event);
        // a route for the url may have been added while the not-found page loaded
        this.routeAdded();
      }
    }
    catch (error) {
      if (!controller.signal.aborted) {
        this.failed(error, event);
      }
    }
    if (!controller.signal.aborted) {
      this.pending = null;
      this.notify();
      this.checkUser();
    }
    return this;
  }

  // no route for the url: the root runs its entry as the routes above a refusal do, the user read
  // first, so a root with data frames the cold not-found with what it reads
  async applyNotFound(url, event) {
    const navigation = { signal: event.signal, reload: false, previous: null };
    // no route matched, so the page has none of its own
    const matched = { url, params: {}, query: {}, routes: [] };
    await this.resolveIdentity(navigation);
    const [view, { activeRoutes, views, error }] = await Promise.all([
      this.resolveStatusView(this.root, 'notFound'),
      this.loadRoutes([this.root], matched, navigation),
    ]);
    if (error) {
      throw error;
    }
    if (this.isAborted(event.signal)) {
      return;
    }
    await this.applyCascade(matched, { status: 'notFound', view, views, activeRoutes }, event);
  }

  // a route was added: a page standing as not-found for want of a route is matched again a
  // microtask later, when every route added with it is in, so a package that arrives late claims
  // its own urls. the reload it starts is pending at once, so routes added together reload once
  routeAdded() {
    const { page } = this;
    if (page?.status === 'notFound' && !page.route) {
      queueMicrotask(() => !this.pending && this.match(page.url) && this.reload());
    }
  }

  stop() {
    this.navigator.detach();
    // only while the helpers still point here, since another router may have started
    if (getRouter() === this) {
      setRouter(null);
      if (globalThis.document && this.page?.title) {
        globalThis.document.title = this.documentTitle;
      }
    }
    if (this.config.attachGlobal && globalThis[this.config.attachGlobal] === this) {
      delete globalThis[this.config.attachGlobal];
    }
    this.initialAbort?.abort();
    this.initialAbort = null;

    this.clearTimers();

    each(
      [...(this.page?.activeRoutes ?? [])].reverse(),
      ({ route }) => this.destroyRoute(route, this.lifecycleContext(route, null, this.page)),
    );
    this.clearMountView();
    this.page =
      this.current =
      this.pending =
      this.error =
        null;
    this.forget(this.root);
  }

  /*******************************
               Reads
  *******************************/

  match(url) {
    if (url == null) {
      return null;
    }
    const origin = globalThis.location?.origin ?? 'http://localhost';
    let parsed;
    let pathname;
    let urlSegments;
    try {
      parsed = url instanceof URL ? url : new URL(String(url), origin);
      // another origin is never ours in a browser, and a non-http scheme or malformed escape is no path of ours
      if (globalThis.location ? parsed.origin !== origin : !/^https?:$/.test(parsed.protocol)) {
        return null;
      }
      pathname = this.stripBase(parsed.pathname);
      if (pathname === null) {
        return null;
      }
      urlSegments = pathname === '/' ? [] : pathname.slice(1).split('/').map((part) => decodeURIComponent(part));
    }
    catch {
      return null;
    }

    let bestLeaf = null;
    let bestParams = null;
    let bestScores = null;

    each(this.leaves, (leaf) => {
      const candidate = this.matchLeaf(leaf, urlSegments);
      if (candidate && (!bestLeaf || this.compareScores(candidate.scores, bestScores) > 0)) {
        bestLeaf = leaf;
        bestParams = candidate.params;
        bestScores = candidate.scores;
      }
    });

    if (!bestLeaf) {
      return null;
    }

    const query = this.coerceQuery(bestLeaf, parsed.searchParams);
    const routes = [...bestLeaf.ancestors];

    return {
      route: bestLeaf,
      url: parsed.href,
      pathname,
      search: parsed.search,
      hash: parsed.hash,
      params: bestParams,
      query,
      routes,
      redirect: bestLeaf.redirect ?? null,
    };
  }

  stripBase(rawPathname) {
    if (!this.config.base) {
      return this.normalizeBase(rawPathname) || '/';
    }
    if (rawPathname === this.config.base) {
      return '/';
    }
    if (rawPathname.startsWith(`${this.config.base}/`)) {
      return this.normalizeBase(rawPathname.slice(this.config.base.length)) || '/';
    }
    return null;
  }

  // a leaf as it is written, and then without an optional that has more path after it, as in /:lang?/about
  matchLeaf(leaf, urlSegments, patternSegments = leaf.segments, last = patternSegments.length - 2) {
    let matched = this.matchSegments(leaf, urlSegments, patternSegments);
    for (let index = last; !matched && index >= 0; index--) {
      if (patternSegments[index].endsWith('?')) {
        // only what comes before it is left out next, so each set is tried once
        matched = this.matchLeaf(leaf, urlSegments, patternSegments.filter((_, at) => at !== index), index - 1);
        // what was left out ranks below a route that never had it
        matched?.scores.push(-1);
      }
    }
    return matched;
  }

  matchSegments(leaf, urlSegments, patternSegments) {
    if (urlSegments.length > patternSegments.length && patternSegments.at(-1) !== '*') {
      return null;
    }

    const params = {};
    const scores = [];

    for (let index = 0; index < patternSegments.length; index++) {
      const pattern = patternSegments[index];
      const segment = urlSegments[index];

      if (pattern === '*') {
        // the rest takes the lowest rung, and empty it ranks below a route that ends here
        params['*'] = urlSegments.slice(index).join('/');
        scores.push(segment !== undefined ? 1 : -2);
        break;
      }
      if (!pattern.startsWith(':')) {
        if (segment !== pattern) {
          return null;
        }
        scores.push(5);
        continue;
      }

      const isOptionalFlag = pattern.endsWith('?');
      const paramName = pattern.slice(1).replace(/\?$/, '');
      const spec = leaf.paramSpecs[paramName];

      if (segment !== undefined) {
        params[paramName] = this.readValue(segment, spec);
        if (params[paramName] === null) {
          return null;
        }
        // an allowed set beats a typed or validated param beats a bare one, so siblings on one segment resolve by what they claim
        scores.push(
          spec?.allowed
            ? 4
            : (spec?.validator || (spec && spec.type !== String) ? 3 : 2),
        );
      }
      else if (spec?.default !== undefined) {
        params[paramName] = spec.default;
        scores.push(-1);
      }
      else if (isOptionalFlag) {
        params[paramName] = undefined;
        scores.push(-1);
      }
      else {
        return null;
      }
    }

    each(leaf.paramSpecs, (spec, key) => {
      if (params[key] === undefined && spec.default !== undefined) {
        params[key] = spec.default;
      }
    });

    return { params, scores };
  }

  compareScores(scoresA, scoresB) {
    const maxLength = Math.max(scoresA.length, scoresB.length);
    for (let index = 0; index < maxLength; index++) {
      const diff = (scoresA[index] ?? 0) - (scoresB[index] ?? 0);
      if (diff !== 0) {
        return diff;
      }
    }
    return 0;
  }

  coerceQuery(leaf, searchParams) {
    const query = {};
    each(new Set([...Object.keys(leaf.querySpecs), ...searchParams.keys()]), (key) => {
      const spec = leaf.querySpecs[key];
      const values = searchParams.getAll(key)
        // the return address is a path on this origin, declared or not
        .filter((rawValue) => key !== 'returnTo' || (rawValue.startsWith('/') && this.sameOrigin(rawValue)))
        // one that can't be read, or that the spec refuses, is left out, and an empty one of a list
        .map((rawValue) => this.readValue(rawValue, spec))
        .filter((value) => value !== null && (value !== '' || !spec?.isList));
      const value = values.at(-1) ?? spec?.default;
      if (spec?.isList) {
        // ?tags= is a list with nothing in it. the default is copied, so a page may change the list it has
        query[key] = values.length || searchParams.get(key) === '' ? values : [...spec.default];
      }
      else if (value !== undefined) {
        query[key] = value;
      }
    });
    return query;
  }

  sameOrigin(url) {
    const origin = globalThis.location?.origin ?? 'http://localhost';
    try {
      return new URL(url, origin).origin === origin;
    }
    catch {
      return false;
    }
  }

  // one value of the url as its type, or null when it can't be read as one
  // an integration with words of its own for true and false overrides this. a spec's rules stand apart from it
  coerceValue(rawValue, spec) {
    const type = spec?.type;
    if (type === Boolean) { return toBoolean(rawValue); }
    if (type === Number) { return toNumber(rawValue); }
    if (type === Date) { return toDate(rawValue); }
    return toString(rawValue);
  }

  // a param or a query value as its spec reads it, or null where the spec refuses it
  readValue(rawValue, spec = {}) {
    const { type, allowed, validator } = spec;
    const value = type === Boolean && rawValue === '' ? true : this.coerceValue(rawValue, spec);
    return (allowed && !inArray(value, allowed)) || (validator && value !== null && !validator(value)) ? null : value;
  }

  // a route by name, a Route, or a literal path. args is one flat bag: a key the route declares as a
  // param fills the path, every other key is query. the fragment and the origin are options
  href(target, args = {}, { hash, absolute = false, keepQuery = false } = {}) {
    const route = this.routeFor(target);
    const { params, query: own } = this.splitArgs(route, args);
    const query = { ...(keepQuery && this.current && this.wholeQuery(this.current)) };
    let rawPath = route ? route.path : '/';
    // a literal is a url: another origin or a path outside base passes through whole, its own query and fragment ride
    if (!route && isString(target) && target) {
      const origin = globalThis.location?.origin ?? 'http://localhost';
      const literal = new URL(target, globalThis.location?.href ?? origin);
      const stripped = literal.origin === origin ? this.stripBase(literal.pathname) : null;
      if (stripped === null) {
        return target;
      }
      rawPath = stripped;
      each([...literal.searchParams.keys()], (key) => {
        query[key] = literal.searchParams.getAll(key);
      });
      hash ??= literal.hash.slice(1) || undefined;
    }
    Object.assign(query, own);

    const segments = rawPath === '/' ? [] : rawPath.replace(/^\//, '').split('/');
    const valueFor = (paramName) => params[paramName] ?? route.paramSpecs[paramName]?.default;
    const resolvedSegments = [];
    for (let index = 0; index < segments.length; index++) {
      const segment = segments[index];
      // a literal is literal: nothing in it expands
      if (!route) {
        resolvedSegments.push(segment);
        continue;
      }
      if (segment === '*') {
        resolvedSegments.push(...String(params['*'] ?? '').split('/').filter(Boolean).map(encodeURIComponent));
        continue;
      }
      if (!segment.startsWith(':')) {
        resolvedSegments.push(segment);
        continue;
      }
      const isOptionalFlag = segment.endsWith('?');
      const paramName = segment.slice(1).replace(/\?$/, '');
      const value = valueFor(paramName);
      if (value === undefined || value === null) {
        // an optional leaves the path when a literal or the end is next. a param after it would read back in its place
        const next = segments.slice(index + 1).find((later) =>
          later === '*' ? params['*'] : !later.endsWith('?') || valueFor(later.slice(1, -1)) != null
        );
        if (isOptionalFlag && !/^[:*]/.test(next ?? '')) {
          continue;
        }
        throw new Error(`Router.href: missing required param '${paramName}' for '${route?.name ?? target}'`);
      }
      resolvedSegments.push(encodeURIComponent(formatParam(value)));
    }

    const pathname = `/${resolvedSegments.join('/')}`;
    const pairs = [];
    each(query, (value, key) => {
      const spec = route?.querySpecs[key];
      // a value equal to its default leaves the url, and a declared boolean's true is the bare key
      if (value === undefined || value === null || isEqual(value, spec?.default)) {
        return;
      }
      const name = encodeURIComponent(key);
      const isBare = value === true && spec?.type === Boolean;
      // a list is its key once for each item, and once with none where its default has some
      const items = isArray(value) ? value : [value];
      each(spec?.isList && !items.length ? [''] : items, (item) => {
        pairs.push(isBare ? name : `${name}=${encodeURIComponent(formatParam(item))}`);
      });
    });
    const search = pairs.join('&');
    const path = this.prependBase(search ? `${pathname}?${search}` : pathname) + (hash ? `#${hash}` : '');
    return absolute && globalThis.location ? new URL(path, globalThis.location.origin).href : path;
  }

  // a query to be written again. a key with no spec may stand in the url more than once, and query holds its
  // last value alone
  wholeQuery({ route, url, query }) {
    const { searchParams } = new URL(url);
    const whole = {};
    each(query, (value, key) => {
      const values = searchParams.getAll(key);
      whole[key] = values.length > 1 && !route.querySpecs[key] ? values : value;
    });
    return whole;
  }

  // a name, a Route, or nothing: a literal path has no route and keeps every arg as query
  routeFor(target) {
    if (target === this) {
      return this.root;
    }
    if (target instanceof Route) {
      return target;
    }
    const named = isString(target) ? this.routesByName.get(target) : null;
    return named ? (named.indexRoute ?? named) : null;
  }

  splitArgs(route, args = {}) {
    const params = {};
    const query = {};
    each(args, (value, key) => {
      if (route && key in route.paramSpecs) {
        params[key] = value;
      }
      else {
        query[key] = value;
      }
    });
    return { params, query };
  }

  // the args a redirect carries: the current params the target also declares
  paramsFor(target, params = {}) {
    return this.splitArgs(this.routeFor(target), params).params;
  }

  prependBase(path) {
    if (!this.config.base) { return path; }
    if (path === '/') { return this.config.base; }
    return path.startsWith('/') ? `${this.config.base}${path}` : `${this.config.base}/${path}`;
  }

  // the address a sign-in redirect carries back: a path under base, so the sign-in page can navigate to it
  returnAddress({ pathname, search, hash }) {
    return `${this.prependBase(pathname)}${search}${hash}`;
  }

  argsMatch(route, args) {
    const { params, query } = this.current;
    return Object.keys(args).every((key) =>
      isEqual(key in route.paramSpecs || key in params ? params[key] : query[key], args[key])
    );
  }

  get canGoBack() {
    return this.navigator.canGoBack;
  }

  get canGoForward() {
    return this.navigator.canGoForward;
  }

  get entry() {
    return this.navigator.entry;
  }
  get entries() {
    return this.navigator.entries;
  }
  get activation() {
    return this.navigator.activation;
  }
  get transition() {
    return this.navigator.transition;
  }

  /*******************************
              Writes
  *******************************/

  navigate(
    target,
    args = {},
    { history = 'auto', state, info, resetScroll, resetFocus, hash, keepQuery, absolute } = {},
  ) {
    return this.untrack(() =>
      this.navigator.navigate(this.href(target, args, { hash, keepQuery, absolute }), {
        state,
        info,
        history,
        resetScroll,
        resetFocus,
      })
    );
  }

  // asks for everything afresh, and so does the next visit to any other page
  reload(options) {
    this.forget(this.root);
    return this.navigator.reload(options);
  }

  // a route, by name or as a Route, and those below it ask for their data again at the next visit, or now where
  // they are on the page. one on its way lands first, and nobody waits for that: data() itself may be asking
  invalidate(target = this.root) {
    const route = this.routesByName.get(target) ?? target;
    this.forget(route);
    // called inside data(), it does not make data() follow the page
    return this.untrack(() =>
      !this.pending && inArray(route, this.matchedRoutes(this.page).flatMap(({ ancestors }) => ancestors))
        ? this.navigator.reload()
        : this.navigator.catchNavigation()
    );
  }

  // what a route and those below it loaded no longer stands
  forget(route) {
    this.loads.delete(route);
    nextLoads.get(this)?.delete(route);
    each(route.children, (child) => this.forget(child));
  }

  back(fallback = this.root.name, args = {}) {
    return this.navigator.back(fallback ? this.href(fallback, args) : (this.config.base || '/'));
  }

  forward() {
    return this.navigator.forward();
  }

  traverseTo(key, options) {
    return this.navigator.traverseTo(key, options);
  }

  /*******************************
              Moments
  *******************************/

  // the navigator hands each platform moment here by name: the only writers of the router's state

  intercepted(matched, event) {
    // a redirect that still waits is for a page they have left again
    this.clearTimers();
    // the initial load is the one navigation the platform holds no signal for
    this.initialAbort?.abort();
    this.initialAbort = null;
    this.hydrating?.clear?.();
    delete this.hydrating;
    this.setPending(matched, event.navigationType, event.signal);
    this.notify();
  }

  // safari 26.2 and 26.3 never abort event.signal when a newer navigation starts (webkit 301883),
  // so also check that this navigation is still the latest
  isAborted(signal) {
    return signal?.aborted || Boolean(signal && (this.pending?.signal ?? this.initialAbort?.signal) !== signal);
  }

  // the platform runs one navigation at a time, so pending is one match
  setPending(matched, navigationType, signal = null) {
    this.pending = matched
      ? {
        route: matched.route,
        url: matched.url,
        params: matched.params,
        query: matched.query,
        routes: matched.routes,
        navigationType,
        signal,
        // a redirect goes on under the loading view it found
        loading: Boolean(this.pending?.loading),
        committed: false,
      }
      : null;
  }

  entryChanged(entry, event) {
    // a state-only change, such as scroll memory, changes no route and says nothing
    if (event?.navigationType === null) {
      return;
    }
    if (this.pending) {
      this.pending = { ...this.pending, committed: true };
    }
    const matched = this.match(entry?.url);
    if (matched) {
      this.commitRoute(matched);
    }
    else {
      this.notify();
    }
  }

  clearTimers() {
    each(this.timers, (timer) => clearTimeout(timer));
    this.timers.clear();
  }

  settled(event) {
    // it landed on a page that sends them on, and that navigation is about to begin. so this one ends as one that was
    // overtaken: nothing is loaded again for it, and a loading view stays up
    if (this.timers.size) {
      this.failed();
      return;
    }
    const { pending } = this;
    this.pending = null;
    this.error = null;
    this.notify();
    // invalidate() came while the page was on its way
    if (pending && this.page?.activeRoutes.some(({ route }) => !this.loads.has(route))) {
      this.navigator.reload();
    }
    this.checkUser(pending);
  }

  // loads the page again for a user its guards haven't seen. a moment later, since an app that signs somebody
  // out often goes elsewhere in the same breath, and that navigation's guards see them. one on its way lands first
  async checkUser(landed) {
    await null;
    // not after a reload, or a guard or data() that sets another user each time would go on for ever
    if (!this.pending && landed?.navigationType !== 'reload' && unseen.delete(this)) {
      // without a route or the Navigation API a reload is the document's, and an app that sets the user as it
      // starts would do it again
      this.current && globalThis.navigation ? this.navigator.reload() : this.notify();
    }
  }

  async failed(error, event) {
    const { page, pending } = this;
    this.pending = null;
    this.checkUser(pending);
    // a superseded, cancelled or refused navigation is not an error to show, nor is one that was sent on
    if (error && error.name !== 'AbortError') {
      this.error = {
        error,
        // transition is still set inside navigateerror, and its from is the last page that settled
        from: globalThis.navigation?.transition?.from ?? null,
        url: pending?.url ?? this.navigator.entry?.url ?? null,
      };
      // a route's failed load was handed to onError as it failed, and its error page stands
      if (page?.error === error) {
        this.notify();
        return;
      }
      this.onError(error, pending && this.contextFor(pending.route, pending));
      nextLoads.delete(this);
      // a failure before commit leaves the standing page in place, where there is one. any other is shown
      if (!page || !pending || pending.committed) {
        // the error view nearest the route the navigation was going to
        const route = pending?.route ?? page?.route ?? this.root;
        const view = await this.resolveStatusView(route, 'error').catch(() => null);
        // the routes on screen stay active under the error page. a cold error, nothing yet shown, is
        // framed by the root when it has no data of its own, since the data that failed may be the
        // root's, and stands at the mount with no route active otherwise
        const views = page?.views ?? await this.resolveRouteView(this.root).then((v) => [v], () => []);
        // a newer navigation began or landed while the views loaded: the error page is not this one's
        // to write. a navigation that failed is finished, so its signal says nothing of what came after
        if (this.pending || this.page !== page) {
          return;
        }
        const activeRoutes = page?.activeRoutes
          ?? (this.root.data === undefined ? [this.createActiveRoute(this.root, {})] : []);
        // landed as every page is, at the page the navigation was going to, or the one standing
        const matched = pending ?? { ...page, routes: [] };
        await this.applyCascade(matched, { status: 'error', error, view, views, activeRoutes })
          .catch(() => this.notify());
        return;
      }
    }
    // a loading view stays up for whoever goes on to another page, until that one takes its place. the page
    // behind it comes back when it is the one they go to, or when they go nowhere
    if (pending?.loading && page) {
      // the next navigation begins a moment after this one has ended
      await wait(0);
      const next = this.pending ?? page;
      // that one has landed already, or the router has stopped
      if (this.page !== page) {
        return;
      }
      if (next.route === page.route && isEqual(next.params, page.params)) {
        this.commitPage(() => page).catch(noop);
        return;
      }
      this.pending = { ...next, loading: true };
    }
    this.notify();
  }

  // back from bfcache with the dom intact: the route lifecycle sees an update, the page stays
  restored() {
    const matched = this.match(globalThis.location?.href ?? this.navigator.entry?.url);
    if (matched) {
      this.commitRoute(matched);
    }
  }

  /*******************************
          Entering a Route
  *******************************/

  // the guard phase answers before the url may move, the data phase may run on after commit
  // read once per navigation, ahead of the guards. absent, user is whatever the app set
  async resolveIdentity(navigation) {
    if (this.config.identity == null) {
      return;
    }
    const user = (await (isFunction(this.config.identity) ? this.config.identity(navigation) : this.config.identity))
      ?? null;
    if (!this.isAborted(navigation.signal)) {
      this.takeIdentity(user);
    }
  }

  // whoever changed the user last is believed. an identity that answers as it did before has nothing to say of
  // somebody the app has signed in or out since
  takeIdentity(user) {
    const { config } = this;
    if (config.dataChanged(config.user, user)) {
      this.user = user;
    }
    config.user = user;
  }

  begin(matched, event, isQueryOnly, isSamePage, identity) {
    // what the cascade knows of the navigation: its signal, whether it is a reload, the page it leaves
    const navigation = { signal: event.signal, reload: event.navigationType === 'reload', previous: this.page };
    // a change of the query alone does not ask again who the user is, unless the last to ask was overtaken
    // before the answer came, as a reload() after signing out can be. it waits for an answer on its way
    if (!isQueryOnly) {
      unanswered.add(this);
    }
    const work = {
      matched,
      isSamePage,
      settled: false,
      redirected: null,
      identity: identity
        ?? (unanswered.has(this) || this.pendingIdentity ? this.resolveIdentity(navigation) : Promise.resolve()),
    };
    // overtaken, it asks nothing more
    const isAborted = () => this.isAborted(navigation.signal);
    work.guards = work.identity.then(() => {
      if (isAborted()) {
        return {};
      }
      unanswered.delete(this);
      unseen.delete(this);
      return this.runGuards(matched, navigation);
    });
    work.ready = work.guards.then((guard) => guard ?? (isAborted() ? {} : this.runData(matched, navigation)));
    const settle = () => {
      work.settled = true;
    };
    work.ready.then(settle, settle);
    return work;
  }

  // one clock for the url and the loading view. it starts here and not at the click: a plugin that asks the user
  // first holds this back, and the time they take to answer is no wait
  async beforeCommit(work, event, controller) {
    const delay = toDuration(this.config.loadingDelay);
    const due = wait(delay, { abortController: event.signal });
    let active = work;
    for (let hop = 0; hop < 5; hop++) {
      const guard = await active.guards;
      // a back or forward and a reload land where they were going, and afterCommit puts the redirect in that place. a
      // refused back would leave there the page that turns away whoever presses once more
      if (guard?.status !== 'redirect' || !inArray(event.navigationType, ['push', 'replace'])) {
        break;
      }
      const redirectedMatch = this.match(guard.redirect);
      if (!redirectedMatch) {
        // a target outside the routes is the browser's: stay put, then go where the guard says
        this.navigator.deferNavigate(guard.redirect, { history: event.navigationType });
        throw new DOMException('Navigation refused', 'AbortError');
      }
      controller.redirect(guard.redirect);
      this.setPending(redirectedMatch, event.navigationType, event.signal);
      this.navigator.transition.url = redirectedMatch.url;
      active = work.redirected = this.begin(redirectedMatch, event, false, false, active.identity);
    }

    // guards can outlast the clock. a page that is ready right behind them gets a moment, and no loading view
    work.due = Promise.all([due, wait(Math.min(delay, 50), { abortController: event.signal })]);

    // the url moves with the page, or with the loading view when that comes first. a change of the query alone moves
    // it at once, for a field that shows it, and so do back and forward: held, a second press can be lost
    if (event.navigationType !== 'traverse' && !active.isSamePage) {
      await Promise.race([active.ready.catch(noop), work.due]);
    }
  }

  async afterCommit(work, event) {
    const active = work.redirected ?? work;
    const { matched } = active;
    // the handler runs only once the url has moved, so this is a commit even where the platform's
    // event did not say so (safari 26.x private browsing, webkit 314976)
    if (this.pending && !this.pending.committed) {
      this.entryChanged(matched, event);
    }

    // on the first page there is nothing on screen to keep, so its loading view comes at once and leaves at once
    const { loadingDelay, loadingMin } = event.initial ? {} : this.config;
    let stay = null;

    if (!active.settled && !this.hydrating) {
      await Promise.race([
        active.ready.catch(noop),
        // where nothing was held, the clock starts when the guards have let somebody in, and the page on screen stays
        // until then. a first visit has none, so it starts at once
        work.due
          ?? Promise.resolve(event.initial || active.guards).then(() =>
            wait(toDuration(loadingDelay), { abortController: event.signal })
          ),
      ]);
      if (!active.settled && !this.isAborted(event.signal)) {
        if (this.pending) {
          this.pending = { ...this.pending, loading: true };
        }
        // the page on screen stays while it is the one asked for, whether its query changes or a save has it load
        // again. an error page is not that page, and nobody sees the page of whoever was signed in before them
        const loadingView = active.isSamePage && isEqual(this.page.user, this.user) && this.page.status === 'ok'
          ? null
          : await this.resolveStatusView(matched.route, 'loading');
        if (loadingView && !active.settled && !this.isAborted(event.signal)) {
          stay = wait(toDuration(loadingMin), { abortController: event.signal });
          // page stays the settled page: a loading view is rendered over it by its last active
          // route, and pending.loading says so. on a cold boot no route is active, so the render
          // shows it at the mount, where the page that lands replaces it
          const loading = {
            ...this.pageFor(matched),
            views: this.page?.views ?? [],
            activeRoutes: this.page?.activeRoutes ?? [],
            data: this.page?.data ?? {},
            view: loadingView,
            status: 'loading',
          };
          await this.commitPage(() => loading, event);
        }
        else {
          this.notify();
        }
      }
    }

    try {
      const resolved = await active.ready;
      await stay;
      if (this.isAborted(event.signal)) {
        return;
      }

      if (resolved.status === 'redirect' && resolved.redirect) {
        if (!work.redirected) {
          // nothing could be redirected before commit, so the refused url has shown. its slot becomes the redirect
          // target, a task later so this handler is not aborted by its own replacement
          this.navigator.deferNavigate(resolved.redirect, {
            history: 'replace',
          });
        }
        return;
      }

      await this.applyCascade(matched, resolved, event);
      // the error page stands, and the navigation still failed, which the platform and whoever
      // awaits it are told
      if (resolved.status === 'error') {
        throw resolved.error;
      }
    }
    finally {
      // a cold boot's loading view, shown at the mount, leaves with a navigation that was aborted
      if (this.isAborted(event.signal) && (this.pending?.signal ?? event.signal) === event.signal) {
        this.clearMountView();
      }
    }
  }

  /*******************************
              Cascade
  *******************************/

  // the door a hook rides, with what to do should its answer change. nothing here, since plain
  // data never changes on its own; the reactive scaffold runs the hook again when what it read changes
  // and hands each later answer to changed. kind is guard or data: a guard runs every navigation,
  // data only when its route does. a plugin's own hook rides the same door
  evaluateHook(route, fn, context, { kind, changed }) {
    return isFunction(fn) ? fn(context) : fn;
  }

  // one seam per hook, each naming its consequence: a redirect moves the page, a refused
  // permission lands as it would at navigation, data replaces its entry, a title its title
  evaluateRedirect(route, fn, context) {
    return this.evaluateHook(route, fn, context, {
      kind: 'guard',
      changed: (target) => this.redirectChanged(route, target),
    });
  }

  evaluatePermission(route, fn, context) {
    return this.evaluateHook(route, fn, context, {
      kind: 'guard',
      changed: (allowed) => this.permissionChanged(route, allowed),
    });
  }

  evaluateData(route, fn, context) {
    if (this.hydrating && Object.hasOwn(this.hydrating.data, route.id)) {
      return this.hydrating.data[route.id];
    }
    return this.evaluateHook(route, fn, context, {
      kind: 'data',
      changed: (value) => this.updateData(route, value),
    });
  }

  evaluateTitle(route, fn, context) {
    return this.evaluateHook(route, fn, context, {
      kind: 'data',
      changed: (value) => this.updateTitle(route, value),
    });
  }

  // what a hook sees. activeRoutes is what the routes above settled, route by route, none before
  // the data phase, and data is theirs merged; the signal is the navigation's while one is in
  // flight and the route's own otherwise
  contextFor(route, matched, { activeRoutes = [], signal = route.abortSignal } = {}) {
    return {
      ...this.pageFor(matched),
      signal,
      user: this.user,
      route,
      router: this,
      data: this.getData(activeRoutes),
      activeRoutes,
    };
  }

  // null when the route may be entered, otherwise the redirect or forbidden result
  async runGuards(matched, navigation) {
    const { signal } = navigation;
    const { params, routes, hash } = matched;

    for (const ancestor of routes) {
      if (ancestor.redirect) {
        const target = await this.evaluateRedirect(
          ancestor,
          ancestor.redirect,
          this.contextFor(ancestor, matched, { signal }),
        );
        // a redirect that answers nothing leaves the navigation on its way, as it does on the standing page
        if (target) {
          const address = this.href(target, this.paramsFor(target, params));
          // a page that has moved takes the fragment along unless the new address has one, as a browser does with a
          // redirect from a server. a function has decided where to go, and what came with a sign-in may be in it
          return {
            status: 'redirect',
            redirect: isFunction(ancestor.redirect) || address.includes('#') ? address : address + hash,
          };
        }
      }
    }

    for (const ancestor of routes) {
      if (ancestor.permission !== undefined) {
        const allowed = await this.evaluatePermission(
          ancestor,
          ancestor.permission,
          this.contextFor(ancestor, matched, { signal }),
        );
        if (!allowed) {
          if ((!this.user || !this.getStatusView(ancestor, 'forbidden')) && this.config.signInRoute) {
            // the return address rides to the sign-in page, which reads it as query.returnTo
            return {
              status: 'redirect',
              redirect: this.href(this.config.signInRoute, { returnTo: this.returnAddress(matched) }),
            };
          }
          // the routes above the refusing one run their data as a landing would, so their layouts
          // stand with what they read; one of them returning not-found wins, as it does on the data path
          const loaded = await this.loadRoutes(routes.slice(0, routes.indexOf(ancestor)), matched, navigation);
          return this.statusResult(matched, { status: 'forbidden', ...loaded });
        }
      }
    }

    return null;
  }

  // a route's own cache or the nearest above
  getCache(route) {
    return route.ancestors.findLast((above) => above.cache !== undefined)?.cache;
  }

  // whether what a route loaded before stands for this visit. by default it does while the route stays on the
  // page and nothing changed for it. loading in place asks only for what was forgotten, whatever a cache says
  isReused(route, matched, previous) {
    const { active } = route;
    const changes = this.getChanges(route, previous, matched);
    const changed = inArray(true, Object.values(changes));
    const { navigationType } = this.pending ?? {};
    const cache = navigationType === 'reload' || (this.getCache(route) ?? active);
    if (!isFunction(cache)) {
      return cache && !changed;
    }
    return cache({
      ...this.pageFor(matched),
      user: this.user,
      route,
      router: this,
      active,
      navigationType,
      changed,
      changes,
      previous,
    });
  }

  async runData(matched, navigation) {
    const loaded = await this.loadRoutes(matched.routes, matched, navigation);
    return loaded.status
      ? this.statusResult(matched, loaded)
      : { status: 'ok', view: loaded.views.at(-1)?.view ?? null, ...loaded };
  }

  // the page's active routes, in route order. every route starts its data and view chunks at once,
  // and the first that is not found or fails, from the root down, ends the page there. the data
  // path loads every route; a refusal loads only the routes above the refusing one
  async loadRoutes(routes, matched, { signal, previous }) {
    const activeRoutes = [];
    const views = [];
    const loads = new Map(this.loads);
    nextLoads.set(this, loads);
    const loading = [];
    const chunks = [];
    each(routes, (route) => {
      const chunk = this.resolveRouteView(route);
      const entry = this.loadRoute(route, matched, { signal, page: previous, loads, above: [...loading] });
      chunk.catch(noop);
      entry.catch(noop);
      chunks.push(chunk);
      loading.push(entry);
    });

    try {
      for (const entry of loading) {
        const activeRoute = await entry;
        const { route } = activeRoute;
        if (route.title !== undefined && !inArray(activeRoute, previous?.activeRoutes)) {
          activeRoute.title = await this.resolveTitle(route, matched, {
            activeRoutes: [...activeRoutes, activeRoute],
            titles: this.getTitles(activeRoutes),
            signal,
          });
        }
        const view = await chunks.shift();
        activeRoutes.push(activeRoute);
        views.push(view);
      }
    }
    catch (error) {
      if (error === NOT_FOUND) {
        return { activeRoutes, views, status: 'notFound' };
      }
      // a navigation that was superseded or cancelled is not an error to show
      if (this.isAborted(signal) || error?.name === 'AbortError') {
        throw error;
      }
      return { activeRoutes, views, status: 'error', error };
    }

    return { activeRoutes, views };
  }

  // one route's entry on the page, with what it loaded before where that stands and what data() returns otherwise.
  // data() is given parent(), a promise of the data above, and waits only if it calls it
  async loadRoute(route, matched, { signal, page, loads, above }) {
    const previous = loads.get(route);
    if (previous && this.isReused(route, matched, previous)) {
      const activeRoute = page?.activeRoutes.find((item) => item.route === route);
      // the same entry means that nothing changed, so a route whose url did gets a new one with the data it had
      return activeRoute && !inArray(true, Object.values(this.getChanges(route, page, matched)))
        ? activeRoute
        : this.createActiveRoute(route, previous.data);
    }

    const load = this.createLoad(matched, {});
    loads.set(route, load);
    if (route.data !== undefined) {
      let isMissing = false;
      const rawData = await this.evaluateData(route, route.data, {
        ...this.contextFor(route, matched, { signal }),
        data: undefined,
        parent: () => {
          const data = Promise.all(above).then((activeRoutes) => this.getData(activeRoutes));
          data.catch(noop);
          return data;
        },
        notFound: () => {
          isMissing = true;
          return NOT_FOUND;
        },
      });
      if (isMissing) {
        throw NOT_FOUND;
      }
      if (isPlainObject(rawData)) {
        load.data = await this.resolveData(rawData);
      }
    }
    return this.createActiveRoute(route, load.data);
  }

  // a route has no page: it refused, returned not-found or failed to load. the routes above it
  // are the page, and the status view stands in for it and the routes below
  async statusResult(matched, { activeRoutes, views, status, error }) {
    // routes load in order, so the one this is for is the first that is not active
    const route = matched.routes[activeRoutes.length];
    if (error) {
      // before anything is awaited, so a navigation superseded while its page loads has still said so
      this.onError(error, this.contextFor(route, matched, { activeRoutes }));
    }
    return { status, ...(error && { error }), view: await this.resolveStatusView(route, status), views, activeRoutes };
  }

  // what a route loaded, when and for what, which its cache decides by
  createLoad({ params, query, url }, data) {
    return { params, query, data, user: this.user, url, at: Date.now() };
  }

  // a route's share of the page. the reactive scaffold gives it a signal the routes below read
  createActiveRoute(route, data) {
    return { route, data, title: null };
  }

  // what changed for a route's data: a param or a query key in its specs, ancestors' included, or the user. a
  // query key with load: false is left out
  getChanges({ paramSpecs, querySpecs }, previous, matched) {
    const dataKeys = Object.keys(querySpecs).filter((key) => querySpecs[key].load !== false);
    return {
      params: keysChanged(Object.keys(paramSpecs), previous.params, matched.params),
      query: keysChanged(dataKeys, previous.query, matched.query),
      user: this.config.dataChanged(previous.user, this.user),
    };
  }

  // the data of the routes given, merged root first: what a route's context holds, and a page
  getData(activeRoutes) {
    const data = {};
    each(activeRoutes, (activeRoute) => extend(data, activeRoute.data));
    return data;
  }

  // the titles a page carries, nearest first: the leaf's, its parent's, up to the root's
  getTitles(activeRoutes) {
    return activeRoutes.map((activeRoute) => activeRoute.title).filter((title) => title !== null).reverse();
  }

  // a title function is handed the titles above it, nearest first. each parent's title already
  // includes its own ancestors, so take only the nearest one:
  // ({ data, titles }) => [data.member.name, ...titles.slice(0, 1)].join(' | ')
  // for multi-level routes where each returns only its own part, use formatTitle in @nav-router/plugins/head
  async resolveTitle(route, matched, { activeRoutes, titles, signal }) {
    const value = await this.evaluateTitle(
      route,
      route.title,
      { ...this.contextFor(route, matched, { activeRoutes, signal }), titles },
    );
    return titleText(value);
  }

  // the view a status shows at a route: the route's own, or the nearest above that names one, the
  // root's last. null or false on a route is an answer too, and no route above is asked
  getStatusView(route, status) {
    return route?.ancestors.findLast((above) => above.statusViews?.[status] !== undefined)?.statusViews[status];
  }

  resolveStatusView(route, status) {
    return this.resolveView(this.getStatusView(route, status));
  }

  // a value, a class, a module object, a promise, or a lazy thunk. a plain function is a view
  async resolveView(target) {
    if (!target) {
      return null;
    }
    if (isLazy(target)) {
      return target();
    }
    if (isPromise(target)) {
      const resolved = await target;
      return resolved?.default ?? resolved;
    }
    return target?.default ?? target;
  }

  // what one route shows: its layout, its view, and the slots it declares by name.
  // whoever renders places them, a route's content filling the nearest slot above it
  async resolveRouteView(route) {
    const [layout, view] = await Promise.all([this.resolveView(route.layout), this.resolveView(route.view)]);
    const slots = {};
    for (const name of Object.keys(route.slots ?? {})) {
      slots[name] = await this.resolveView(route.slots[name]);
    }
    return { route, layout, view, slots };
  }

  async resolveData(rawData) {
    const resolved = {};
    const pending = [];
    each(rawData, (value, key) => {
      if (isPromise(value)) {
        pending.push(value.then((settled) => {
          resolved[key] = settled;
        }));
      }
      else {
        resolved[key] = value;
      }
    });
    if (pending.length) {
      await Promise.all(pending);
    }
    return resolved;
  }

  commitRoute(matched) {
    if (!matched) {
      return null;
    }

    const snapshot = this.getEntrySnapshot();
    // the committed match and its entry, nothing of the page: the page is written at settle
    this.current = { ...matched, ...snapshot };

    this.notify();
    return this.current;
  }

  // every moment carries the navigation that caused it, so a plugin never holds one across moments
  async applyCascade(matched, resolved, event = null) {
    const { key } = this.getEntrySnapshot();
    const previous = this.page;
    const { activeRoutes } = resolved;
    this.loads = nextLoads.get(this) ?? this.loads;
    const titles = this.getTitles(activeRoutes);
    // the page's write, its settle and its render are one moment to anything watching
    await this.commitPage(() => {
      // loading ends when the page is written, before the navigation finishes
      if (this.pending?.loading) {
        this.pending = { ...this.pending, loading: false };
      }
      // what stood at the mount with no route active leaves before the page's routes are created
      this.clearMountView();
      // a result holds what was loaded, and the page reads the rest from its active routes
      this.page = {
        ...this.pageFor(matched),
        ...resolved,
        unresolvedRoutes: this.getUnresolvedRoutes(activeRoutes, matched.routes),
        data: this.getData(activeRoutes),
        titles,
        title: titles[0] ?? '',
        key,
        user: this.user,
      };
      this.hydrating?.adopt(activeRoutes);
      if (this.navigator.transition?.reset && resolved.status !== 'error') {
        this.navigator.transition.page = this.page;
      }
      this.settleRoutes(previous, this.page);
      this.writeTitle(previous);
      return this.page;
    }, event);
  }

  // an untitled page after a titled one restores the document's original title
  // an app whose routes have no titles is never written to, so it can set its own
  writeTitle(previous) {
    const { title } = this.page;
    if (globalThis.document && (title || previous?.title)) {
      globalThis.document.title = title || this.documentTitle;
    }
  }

  pageFor({ route, url, params, query }) {
    return { route, url, params, query };
  }

  getEntrySnapshot() {
    const entry = this.navigator.entry ?? globalThis.navigation?.currentEntry ?? null;
    return {
      entry,
      key: entry?.key ?? null,
      id: entry?.id ?? null,
      state: entry?.getState?.() ?? null,
    };
  }

  /*******************************
          Route Lifecycles
  *******************************/

  // the matched routes that are not on the page, from the one that refused, was not found or failed
  // down to the leaf. they have no life on it, and are listed beside the active ones to say what happened
  getUnresolvedRoutes(activeRoutes, matched) {
    return matched.filter((route) => !activeRoutes.some((activeRoute) => activeRoute.route === route)).map((route) => ({
      route,
    }));
  }

  // every route the page's url matched, active or not
  matchedRoutes(page) {
    return [...(page?.activeRoutes ?? []), ...(page?.unresolvedRoutes ?? [])].map((entry) => entry.route);
  }

  // the page's active routes are the active set. settle diffs it against the page before: destroyed in
  // reverse, then created and updated in route order. a retained route whose entry is the one it
  // had did not move and hears nothing
  settleRoutes(previous, page) {
    const before = (previous?.activeRoutes ?? []).map((activeRoute) => activeRoute.route);
    const after = page.activeRoutes.map((activeRoute) => activeRoute.route);
    const findActiveRoute = (page, route) =>
      page?.activeRoutes?.find((activeRoute) => activeRoute.route === route) ?? null;

    // a route that refused, was not found or failed asks again at the next visit
    each(page.unresolvedRoutes, ({ route }) => {
      this.loads.delete(route);
    });
    const left = [];
    leftViews.set(this, left);
    each([...before].reverse(), (route) => {
      if (!inArray(route, after)) {
        const { rendered } = route;
        left.push(...[rendered.view, rendered.layout].filter(Boolean));
        rendered.view = rendered.layout = undefined;
        this.destroyRoute(route, this.lifecycleContext(route, page, previous));
      }
    });
    let isBelowNewData = false;
    each(after, (route) => {
      if (!inArray(route, before)) {
        route.activate(page);
        this.onRouteCreated(route, this.lifecycleContext(route, page, previous));
      }
      else if (findActiveRoute(page, route) !== findActiveRoute(previous, route)) {
        route.update(page);
        this.onRouteUpdated(route, this.lifecycleContext(route, page, previous));
        isBelowNewData = true;
      }
      else {
        // a route that stays re-renders only a failed layout or view, a failed slot, or a slot taken or given back below it
        // the page's own route also updates on any query change, so its slots and layout match its view, and so
        // does one with a key that changes without its data
        const { layout, slots, view } = route.rendered;
        const changedSlots = Object.keys(route.slots).filter((slot) =>
          slots[slot]?.failed || route.hasSlotBelow(previous, slot) !== route.hasSlotBelow(page, slot)
        );
        const queryChanged = route === page.route
          ? !isEqual(previous.query, page.query)
          : keysChanged(Object.keys(route.querySpecs), previous.query, page.query);
        // and one whose data a cache kept is told of the data above it
        if (layout?.retry || view?.retry || queryChanged || isBelowNewData) {
          route.update(page);
        }
        else if (changedSlots.length) {
          route.update(page, { slots: changedSlots });
        }
        // and one that became the last active shows the page's view, or gives it up when a route enters below
        if ((before.at(-1) === route) !== (after.at(-1) === route)) {
          route.renderView(page);
        }
      }
    });
    each(left.splice(0), (rendered) => this.destroyView({ rendered }));
  }

  destroyRoute(route, context) {
    this.onRouteDestroyed(route, context);
    route.deactivate();
  }

  // what a route's lifecycle callback sees, in the template's shape
  lifecycleContext(route, page, previous = null) {
    return {
      router: this,
      route,
      params: page?.params ?? {},
      query: page?.query ?? {},
      data: page?.data ?? {},
      previous,
      abortSignal: route.abortSignal,
      abortController: route.abortController,
      timeout: route.timeout.bind(route),
      interval: route.interval.bind(route),
    };
  }

  onRouteCreated(route, context) {
    return route.onCreated?.(context);
  }

  onRouteUpdated(route, context) {
    return route.onUpdated?.(context);
  }

  onRouteDestroyed(route, context) {
    return route.onDestroyed?.(context);
  }

  // what a hook's later answer does to the standing page, each the same landing as at navigation

  async redirectChanged(route, target) {
    const resolved = await target;
    if (resolved && inArray(route, this.matchedRoutes(this.page))) {
      this.navigator.navigate(this.href(resolved, this.paramsFor(resolved, this.page.params)), { history: 'replace' });
    }
  }

  async permissionChanged(route, allowed) {
    const page = this.page;
    // a navigation or another answer meanwhile brings its own routes, which are not this answer's to change
    // new data or a new title does not, so a refusal that came with one still lands
    const stale = () => this.page?.activeRoutes !== page.activeRoutes;
    if (!inArray(route, this.matchedRoutes(page))) {
      return;
    }
    const result = await allowed;
    if (stale()) {
      return;
    }
    if (result) {
      // a forbidden page whose guard now allows enters the route, as a fresh navigation would
      if (this.page.status === 'forbidden') {
        this.navigator.reload();
      }
      return;
    }
    if ((!this.user || !this.getStatusView(route, 'forbidden')) && this.config.signInRoute) {
      this.navigator.navigate(this.href(this.config.signInRoute, { returnTo: this.returnAddress(this.current) }), {
        history: 'replace',
      });
      return;
    }
    // a route already refused has nothing more to lose
    if (!route.active) {
      return;
    }
    const view = await this.resolveStatusView(route, 'forbidden');
    if (stale()) {
      return;
    }
    await this.updatePage(route, { view, status: 'forbidden' });
  }

  async updateTitle(route, value) {
    const activeRoutes = this.page?.activeRoutes;
    const activeRoute = activeRoutes?.find((item) => item.route === route);
    if (!activeRoute) {
      return;
    }
    const version = activeRoute.titleVersion = (activeRoute.titleVersion ?? 0) + 1;
    const title = titleText(await value);
    // a navigation settled meanwhile, a newer run landed first, or nothing changed
    if (
      this.page?.activeRoutes !== activeRoutes || activeRoute.titleVersion !== version || title === activeRoute.title
    ) {
      return;
    }
    activeRoute.title = title;
    await this.updatePage(route);
  }

  // a route's data recomputed outside a navigation: the entry is set, the page re-reads itself and
  // renders, and anything that read the entry follows on its own. notFound() lands as it does at
  // navigation: the not-found view in place, and the route's entry leaves with it, as the route
  // that returned not-found never has one. so data arriving for a route with no entry enters it as
  // a fresh navigation would, while an ancestor's data changing on a not-found page only keeps it current
  async updateData(route, value) {
    const page = this.page;
    const activeRoutes = page?.activeRoutes;
    const activeRoute = activeRoutes?.find((item) => item.route === route);
    if (!activeRoute) {
      // on a not-found page the route that returned it is the first unresolved, and its data arriving is the reload
      const returnedNotFound = page?.status === 'notFound' && page.unresolvedRoutes?.[0]?.route === route;
      // the standing page is known by its routes: a parent's data changing in the same tick re-reads the
      // page from its active routes, which keeps them, while a navigation brings a new one
      if (
        returnedNotFound && (await value) !== NOT_FOUND && this.page?.activeRoutes === activeRoutes
        && this.page.status === 'notFound'
      ) {
        this.navigator.reload();
      }
      return;
    }
    const version = activeRoute.version = (activeRoute.version ?? 0) + 1;
    // the entry left the page, a navigation changed it, or a newer run landed first: checked after every await
    const stale = () => !inArray(activeRoute, this.page?.activeRoutes ?? []) || activeRoute.version !== version;
    const resolved = await value;
    if (stale()) {
      return;
    }
    if (resolved === NOT_FOUND) {
      const view = await this.resolveStatusView(route, 'notFound');
      if (stale()) {
        return;
      }
      await this.updatePage(route, { view, status: 'notFound' });
      return;
    }
    const data = isPlainObject(resolved) ? await this.resolveData(resolved) : {};
    if (stale()) {
      return;
    }
    const isChanged = this.setRouteData(activeRoute, data);
    Object.assign(this.loads.get(route) ?? {}, this.createLoad(this.page, activeRoute.data));
    if (isChanged) {
      await this.updatePage(route);
    }
  }

  // sets the entry and says whether it changed, one dataChanged compare. the reactive scaffold
  // writes each key through its cell and lets the cell's equality say
  setRouteData(activeRoute, data) {
    if (!this.config.dataChanged(activeRoute.data, data)) {
      return false;
    }
    activeRoute.data = data;
    return true;
  }

  // the page re-read from its active routes, which several updates in one tick share, so none of them
  // writes over another's. new data tells its route and the routes below it at the render
  // moment, since data flows down. a status landing at the route, a refusal or a not-found, brings
  // its view: the route and those below are no longer on the page, and settle ends them
  async updatePage(route, changes) {
    const previous = this.page;
    const index = previous.activeRoutes.findIndex((activeRoute) => activeRoute.route === route);
    if (index < 0) {
      return;
    }
    const activeRoutes = changes ? previous.activeRoutes.slice(0, index) : previous.activeRoutes;
    const titles = this.getTitles(activeRoutes);
    await this.commitPage(() => {
      this.page = {
        ...previous,
        ...changes,
        activeRoutes,
        data: this.getData(activeRoutes),
        titles,
        title: titles[0] ?? '',
      };
      this.writeTitle(previous);
      if (changes) {
        this.page.unresolvedRoutes = this.getUnresolvedRoutes(activeRoutes, this.matchedRoutes(previous));
        this.settleRoutes(previous, this.page, { inPlace: true });
      }
      else {
        each(activeRoutes.slice(index), (activeRoute) => activeRoute.route.update(this.page));
      }
      return this.page;
    });
  }

  clearMountView() {
    if (this.mountView) {
      this.destroyView({ rendered: this.mountView });
      this.mountView = null;
      this.mountPage = null;
    }
  }

  async renderPage(page, event = null) {
    // the last active route shows the page's view, so a view swapped in place, a status view or
    // the loading view, is told here, once, for every path that swaps one; its layout and slots
    // stand as settle left them
    const leaf = page.activeRoutes?.at(-1)?.route;
    if (leaf?.rendered && leaf.rendered.page !== page) {
      leaf.renderView(page);
    }
    // a page with no route active, refused or failed at the root or loading on a cold boot, shows
    // its view at the mount
    if (leaf || this.mountPage?.view !== page.view) {
      this.clearMountView();
    }
    if (!leaf && page.view && !this.mountView) {
      this.mountPage = page;
      this.mountView = this.createView({
        view: page.view,
        placement: { parent: null, slot: undefined },
        context: this.root.viewContext(page),
      });
    }
  }

  // every page goes on screen through here. the write, its views and notify are one batch, so all
  // readers have rendered before onRender and scroll restore. awaited for renderers that commit later
  // returns null when a newer navigation took over mid-commit
  async commitPage(write, event = null) {
    // an error view still on its way belongs to the page this one replaces
    delete this.failing;
    let page;
    await this.batch(() => {
      page = write();
      const rendering = this.renderPage(page, event);
      this.notify();
      return rendering;
    });
    // a framework renders at the end of batch, so a view that threw there queues its error view for right after
    while (this.failing) {
      await this.failing;
    }
    const isStale = () => this.isAborted(event?.signal) || (page.status !== 'loading' && this.page !== page);
    if (isStale()) {
      return null;
    }
    try {
      await this.onRender?.(page, event);
    }
    catch (error) {
      this.onError(error);
    }
    if (isStale()) {
      return null;
    }
    // scroll containers are restored here, at the swap, so a view transition's update includes it
    if (event?.navigationType === 'traverse' && this.config.restoreScroll && page.status !== 'loading') {
      this.navigator.restoreScroll(this.navigator.entry);
    }
    return page;
  }

  /*******************************
                Views
  *******************************/

  // the three seams of anything that appears, no-ops here: native shows nothing on its own. the dom
  // plugin makes them the native how and an integration wraps them for its components. a route runs
  // its own views through them as it activates, is told and deactivates. each takes one bag: the
  // view, where it attaches as placement { parent, slot }, the parent's rendered layout and a slot
  // name, absent for the default slot, the context the view is rendered with, and the rendered
  // view createView returned, an element or a component, which update hands back or replaces and
  // destroy ends. a view's life ends at destroyView, never at its route's signal
  createView({ view, placement, context }) {
    const { View } = this.constructor;
    return View ? new View({ router: this, view, placement }).start(context) : undefined;
  }

  // what a route has left in this place stays where the next one shows the same component there. another one ends, and
  // what hangs inside it before that. a named slot is the route's own
  takeLeftView(view, { parent, slot }) {
    const left = leftViews.get(this) ?? [];
    const index = slot ? -1 : left.findIndex((rendered) => rendered.parent === parent);
    if (left[index]?.view === view) {
      return left.splice(index, 1)[0];
    }
    each(left.splice(0, index + 1), (rendered) => this.destroyView({ rendered }));
  }

  // a view that was updated is the same view, unless it answers with the one that took its place.
  // one that failed to render, or the error view standing in for it, is made again
  updateView({ rendered, view, placement, context }) {
    if (rendered.retry) {
      this.destroyView({ rendered });
      return this.createView({ view, placement, context });
    }
    Object.assign(rendered, { context, placement, route: placement.route ?? context.route });
    return rendered.update(context) ?? rendered;
  }

  destroyView({ rendered }) {
    rendered.ended = true;
    rendered.destroy();
  }

  // a view that threw gives its place on its route to the nearest error view, outside the handler that caught it
  showErrorView(failed, error) {
    if (!this.getStatusView(failed.route, 'error')) {
      return;
    }
    const tracked = Promise.all([this.failing, this.resolveStatusView(failed.route, 'error')])
      .then(
        ([, view]) =>
          view && !failed.ended && this.batch(() => {
            const rendered = failed.route.rendered;
            const key = rendered?.view === failed ? 'view' : (rendered?.layout === failed ? 'layout' : null);
            if (failed.ended || (!key && this.mountView !== failed)) {
              return;
            }
            failed.destroy();
            const replacement = this.createView({
              view,
              placement: failed.placement,
              context: {
                ...failed.context,
                page: { ...failed.context.page, status: 'error', error },
              },
            });
            if (replacement) {
              replacement.error = error;
            }
            if (key) {
              rendered[key] = replacement;
            }
            else {
              this.mountView = replacement;
            }
          }),
        (cause) => this.onError(cause, failed.context),
      )
      .finally(() => {
        if (this.failing === tracked) {
          delete this.failing;
        }
      });
    this.failing = tracked;
  }

  subscribe(listener) {
    if (isFunction(listener)) {
      this.listeners.add(listener);
    }
    return () => this.listeners.delete(listener);
  }

  // a listener that throws goes to onError and stops nothing: not the next listener, the page or the navigation
  notify() {
    const tell = (listener) => {
      try {
        listener?.call(this, this);
      }
      catch (error) {
        this.onError(error);
      }
    };
    tell(this.onChange);
    // not each(), which stops at a false return
    for (const listener of this.listeners) {
      tell(listener);
    }
  }
}

export const router = (options) => new Router(options);
export const createRouter = router;
