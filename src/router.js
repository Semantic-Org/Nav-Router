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
export const NOT_FOUND = Symbol('notFound');

// whether a param or a query key is another value than it was
const keysChanged = (keys, previous, next) => keys.some((key) => !isEqual(previous?.[key], next[key]));
const formatParam = (value) => (value instanceof Date ? value.toISOString() : String(value));
export const titleText = (value) => (value == null || value === false || value === '' ? null : String(value));

// a plain router asks each hook once per navigation, and a hook that answers again between navigations is
// ReactiveRouter's, with all that its later answer does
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

  // groups every call core makes for one page: the page's write, its routes' settle and its views. an
  // integration overrides it so its framework renders once, and calls rendered() after each render.
  // plain DOM renders as each call is made, so the page has rendered when fn returns
  batch(fn) {
    const result = fn();
    this.rendered();
    return result;
  }

  // called by a view kind after each render. a view that is kept does not call its own rendered() again,
  // so a navigation waits for this call
  rendered() {
    for (const resolve of this.raw.pendingRenders.splice(0)) {
      resolve();
    }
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
    // whether the user changed, or data that a reactive router ran again outside a navigation: a deep
    // compare, since a render costs more than the walk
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
          this.raw.userChanged = true;
          this.checkUser();
        }
      },
      enumerable: true,
      configurable: true,
    });
    this.onRender = this.config.onRender;
    this.onChange = this.config.onChange;
    this.onError = this.config.onError;

    // bookkeeping, kept in one object so that a logged router shows what an app reads
    this.raw = {
      // the kind of view this router renders with: its class's, or the one a server sets for a request
      View: new.target.View,
      // the routes with no routes below them, which a url is matched against
      leaves: [],
      // what each route last loaded that reached the page: its data, and the params, query, user and url it was for
      loads: new Map(),
      // what the navigation in progress loaded for each route. it becomes `loads` when its page renders
      pendingLoads: null,
      timers: new Set(),
      listeners: new Set(),
      // aborts the first navigation, which the platform fires no event for
      initialAbort: null,
      // false while a navigation still has to resolve the identity
      identityResolved: true,
      // true from a change of `user` until guards have run for the new user
      userChanged: false,
      // the resolvers of the navigations that wait for a render
      pendingRenders: [],
    };

    this.routesByName = new Map();
    this.root = new Route({ ...routeOptions, isSection: true }, null, this);
    this.documentTitle = null;

    this.current = null;
    this.page = null;
    this.pending = null;
    this.error = null;

    // a view of the router's kind with no component. a view with no layout above it fills its default slot
    this.rootView = this.raw.View ? new this.raw.View({ router: this, view: null, placement: {} }) : null;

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
    this.raw.initialAbort?.abort();
    const controller = new AbortController();
    this.raw.initialAbort = controller;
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
    this.raw.initialAbort?.abort();
    this.raw.initialAbort = null;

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

    each(this.raw.leaves, (leaf) => {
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
    this.raw.loads.delete(route);
    this.raw.pendingLoads?.delete(route);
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
    this.raw.initialAbort?.abort();
    this.raw.initialAbort = null;
    this.raw.hydrating?.clear?.();
    delete this.raw.hydrating;
    this.setPending(matched, event.navigationType, event.signal);
    this.notify();
  }

  // safari 26.2 and 26.3 never abort event.signal when a newer navigation starts (webkit 301883),
  // so also check that this navigation is still the latest
  isAborted(signal) {
    return signal?.aborted || Boolean(signal && (this.pending?.signal ?? this.raw.initialAbort?.signal) !== signal);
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
    each(this.raw.timers, (timer) => clearTimeout(timer));
    this.raw.timers.clear();
  }

  settled(event) {
    // it landed on a page that sends them on, and that navigation is about to begin. so this one ends as one that was
    // overtaken: nothing is loaded again for it, and a loading view stays up
    if (this.raw.timers.size) {
      this.failed();
      return;
    }
    const { pending } = this;
    this.pending = null;
    this.error = null;
    this.notify();
    // invalidate() came while the page was on its way
    if (pending && this.page?.activeRoutes.some(({ route }) => !this.raw.loads.has(route))) {
      this.navigator.reload();
    }
    this.checkUser(pending);
  }

  // loads the page again when the user changed and no guards have run for the new one. a moment later, since
  // an app that signs somebody out often navigates right after, and that navigation's guards run for them. a
  // navigation in progress finishes first
  async checkUser(landed) {
    await null;
    // not after a reload, or a guard or data() that sets another user each time would go on for ever
    if (!this.pending && landed?.navigationType !== 'reload' && this.raw.userChanged) {
      this.raw.userChanged = false;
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
      this.raw.pendingLoads = null;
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
        this.renderPage(() => page).catch(noop);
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
    // a change of the query alone does not resolve the identity again, unless an earlier navigation was aborted
    // before it resolved, as a reload() after signing out can be
    if (!isQueryOnly) {
      this.raw.identityResolved = false;
    }
    const work = {
      matched,
      isSamePage,
      settled: false,
      redirected: null,
      identity: identity
        ?? (!this.raw.identityResolved || this.raw.pendingIdentity
          ? this.resolveIdentity(navigation)
          : Promise.resolve()),
    };
    // overtaken, it asks nothing more
    const isAborted = () => this.isAborted(navigation.signal);
    work.guards = work.identity.then(() => {
      if (isAborted()) {
        return {};
      }
      this.raw.identityResolved = true;
      this.raw.userChanged = false;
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

    if (!active.settled && !this.raw.hydrating) {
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
          await this.renderPage(() => loading, event);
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

  // the door a hook rides: a function is called with its context, a value is handed back as it is. a reactive
  // router runs the function again when what it read changes and hands each later answer to changed. kind is
  // guard or data: a guard runs every navigation, data only when its route does. a plugin's own hook rides
  // the same door
  evaluateHook(route, fn, context, { kind, changed }) {
    return isFunction(fn) ? fn(context) : fn;
  }

  // one seam per hook, each saying its kind. changed is what a later answer does to the standing page, which
  // only a reactive router has to say: it overrides the seam and hands it in. whoever wraps a seam passes it on
  evaluateRedirect(route, fn, context, { changed } = {}) {
    return this.evaluateHook(route, fn, context, { kind: 'guard', changed });
  }

  evaluatePermission(route, fn, context, { changed } = {}) {
    return this.evaluateHook(route, fn, context, { kind: 'guard', changed });
  }

  evaluateData(route, fn, context, { changed } = {}) {
    if (this.raw.hydrating && Object.hasOwn(this.raw.hydrating.data, route.id)) {
      return this.raw.hydrating.data[route.id];
    }
    return this.evaluateHook(route, fn, context, { kind: 'data', changed });
  }

  evaluateTitle(route, fn, context, { changed } = {}) {
    return this.evaluateHook(route, fn, context, { kind: 'data', changed });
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

  // whether what a route loaded before stands for this visit. never when something changed for it, and else as its
  // cache says, by default while the route stays on the page. loading in place asks only for what was forgotten,
  // whatever a cache says
  isReused(route, matched, previous) {
    if (this.hasChanged(route, previous, matched) || this.config.dataChanged(previous.user, this.user)) {
      return false;
    }
    const { active } = route;
    const { navigationType } = this.pending ?? {};
    const cache = navigationType === 'reload' || (this.getCache(route) ?? active);
    return isFunction(cache)
      ? cache({ ...this.pageFor(matched), user: this.user, route, router: this, active, navigationType, previous })
      : cache;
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
    const loads = new Map(this.raw.loads);
    this.raw.pendingLoads = loads;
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
      return page?.activeRoutes.find((item) => item.route === route) ?? this.createActiveRoute(route, previous.data);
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

  // whether the url changed for a route: a param or a query key in its specs, ancestors' included. a query key with
  // load: false is left out
  hasChanged({ paramSpecs, querySpecs }, previous, matched) {
    const dataKeys = Object.keys(querySpecs).filter((key) => querySpecs[key].load !== false);
    return keysChanged(Object.keys(paramSpecs), previous.params, matched.params)
      || keysChanged(dataKeys, previous.query, matched.query);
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
    this.raw.loads = this.raw.pendingLoads ?? this.raw.loads;
    const titles = this.getTitles(activeRoutes);
    // the page's write, its settle and its render are one moment to anything watching
    await this.renderPage(() => {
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
      this.raw.hydrating?.adopt(activeRoutes);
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
  // reverse, then created and updated in route order. onUpdated is not called for a route that stays
  // with the entry it had, and whether its views are updated depends on their kind
  settleRoutes(previous, page) {
    const before = (previous?.activeRoutes ?? []).map((activeRoute) => activeRoute.route);
    const after = page.activeRoutes.map((activeRoute) => activeRoute.route);
    const findActiveRoute = (page, route) =>
      page?.activeRoutes?.find((activeRoute) => activeRoute.route === route) ?? null;

    // a route that refused, was not found or failed asks again at the next visit
    each(page.unresolvedRoutes, ({ route }) => {
      this.raw.loads.delete(route);
    });
    each([...before].reverse(), (route) => {
      if (!inArray(route, after)) {
        this.destroyRoute(route, this.lifecycleContext(route, page, previous));
      }
    });
    each(after, (route) => {
      if (!inArray(route, before)) {
        route.activate(page);
        this.onRouteCreated(route, this.lifecycleContext(route, page, previous));
      }
      else if (findActiveRoute(page, route) !== findActiveRoute(previous, route)) {
        route.update(page);
        this.onRouteUpdated(route, this.lifecycleContext(route, page, previous));
      }
      else {
        // a kind that is updated in place is updated on every navigation, so a layout that is kept never
        // has the context of an earlier page. the rest is for a kind that an update creates again, which
        // would lose what was typed in it:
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
        if (this.raw.View?.updatesInPlace || layout?.retry || view?.retry || queryChanged) {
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

  clearMountView() {
    if (this.raw.mountView) {
      this.destroyView({ viewInstance: this.raw.mountView });
      this.raw.mountView = null;
      this.raw.mountPage = null;
    }
  }

  async renderView(page, event = null) {
    // the last active route shows the page's view, so a view swapped in place, a status view or
    // the loading view, is told here, once, for every path that swaps one; its layout and slots
    // stand as settle left them
    const leaf = page.activeRoutes?.at(-1)?.route;
    if (leaf?.rendered && leaf.rendered.page !== page) {
      leaf.renderView(page);
    }
    // a page with no route active, refused or failed at the root or loading on a cold boot, shows
    // its view at the mount
    if (leaf || this.raw.mountPage?.view !== page.view) {
      this.clearMountView();
    }
    if (!leaf && page.view && !this.raw.mountView) {
      this.raw.mountPage = page;
      this.raw.mountView = this.createView({
        view: page.view,
        placement: { parent: null, slot: undefined },
        context: this.root.viewContext(page),
      });
    }
  }

  // every page goes on screen through here. setPage, the page's views and notify are one batch. batch
  // returning does not mean the page has rendered, so onRender and scroll restore wait for rendered()
  // returns null when a newer navigation took over while it rendered
  async renderPage(setPage, event = null) {
    // an error view still on its way belongs to the page this one replaces
    delete this.raw.failing;
    let page;
    const rendered = this.whenRendered();
    await this.batch(() => {
      page = setPage();
      const rendering = this.renderView(page, event);
      this.notify();
      return rendering;
    });
    // plain DOM, and a framework that renders inside batch, have rendered by now
    if (this.isRendering) {
      await rendered;
    }
    // a framework renders at the end of batch, so a view that threw there queues its error view for right after
    while (this.raw.failing) {
      await this.raw.failing;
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

  // resolves at the next render. before the root view was rendered for the first time that is its first
  // render. after the root view was destroyed nothing can render a page, so it resolves at once
  whenRendered() {
    return this.rootView?.renderCount === 0
      ? Promise.resolve()
      : new Promise((resolve) => this.raw.pendingRenders.push(resolve));
  }

  // true while a navigation waits for rendered()
  get isRendering() {
    return this.raw.pendingRenders.length > 0;
  }

  /*******************************
                Views
  *******************************/

  // a route creates, updates and destroys its views through these three, and an integration wraps them
  // for its components. each takes one bag: the view, where it goes as placement { parent, slot }, the
  // layout view above it and a slot name, absent for the default slot, the context the view is rendered
  // with, and the view instance createView returned, which updateView returns or replaces and destroyView
  // ends. a view's life ends at destroyView, never at its route's signal
  createView({ view, placement, context }) {
    const { View } = this.raw;
    if (!View) {
      return undefined;
    }
    const viewInstance = new View({ router: this, view, placement });
    // the route it renders for. a status view's context has the route whose status it shows
    viewInstance.route = placement.route ?? context.route;
    viewInstance.context = context;
    // nothing is created inside a layout that failed, which is no failure of the view's own
    viewInstance.failed = viewInstance.parent?.failed;
    if (!viewInstance.failed) {
      try {
        viewInstance.create({ view, context });
        viewInstance.layout = viewInstance.findLayout();
        viewInstance.layout.fillSlot(viewInstance.slot, viewInstance);
      }
      catch (error) {
        // create threw, or the layout has no slot for the view. a view with no slot to fill is destroyed
        // first, so no error view is created in its place
        if (viewInstance.layout) {
          this.destroyView({ viewInstance });
        }
        viewInstance.errored(error);
      }
    }
    return viewInstance;
  }

  // a view that was updated is the same view, unless it answers with the one that took its place.
  // one that failed to render, or the error view standing in for it, is made again
  updateView({ viewInstance, view, placement, context }) {
    if (viewInstance.retry) {
      this.destroyView({ viewInstance });
      return this.createView({ view, placement, context });
    }
    viewInstance.context = context;
    return viewInstance.update(context) ?? viewInstance;
  }

  // isDestroyed marks a view that core destroyed. one that was rendered stays in its slot until it calls
  // destroyed(): a framework runs a component's cleanup after destroy() returns, and the cleanup has to
  // run while the component is inside its layout. one that was never rendered is removed at once
  destroyView({ viewInstance }) {
    const { isRendered } = viewInstance;
    viewInstance.isDestroyed = true;
    viewInstance.destroy();
    if (!isRendered) {
      viewInstance.layout?.emptySlot(viewInstance.slot, viewInstance);
    }
  }

  // called by a view when its component was destroyed
  viewDestroyed(view) {
    if (view === this.rootView) {
      // nothing renders the root view now, so a navigation that waits for a render stops waiting
      if (!view.isRendered) {
        this.rendered();
      }
    }
    else if (view.isDestroyed && !view.isRendered) {
      view.layout?.emptySlot(view.slot, view);
    }
  }

  // a view with no layout above it fills a slot of the router, which is its root view's
  fillSlot(name, view) {
    this.rootView.fillSlot(name, view);
  }

  emptySlot(name, view) {
    this.rootView.emptySlot(name, view);
  }

  // a view that threw gives its place on its route to the nearest error view, outside the handler that caught it
  showErrorView(failed, error) {
    if (!this.getStatusView(failed.route, 'error')) {
      return;
    }
    const tracked = Promise.all([this.raw.failing, this.resolveStatusView(failed.route, 'error')])
      .then(
        ([, view]) =>
          view && !failed.isDestroyed && this.batch(() => {
            const rendered = failed.route.rendered;
            const key = rendered?.view === failed ? 'view' : (rendered?.layout === failed ? 'layout' : null);
            if (failed.isDestroyed || (!key && this.raw.mountView !== failed)) {
              return;
            }
            this.destroyView({ viewInstance: failed });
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
              this.raw.mountView = replacement;
            }
          }),
        (cause) => this.onError(cause, failed.context),
      )
      .finally(() => {
        if (this.raw.failing === tracked) {
          delete this.raw.failing;
        }
      });
    this.raw.failing = tracked;
  }

  subscribe(listener) {
    if (isFunction(listener)) {
      this.raw.listeners.add(listener);
    }
    return () => this.raw.listeners.delete(listener);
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
    for (const listener of this.raw.listeners) {
      tell(listener);
    }
  }
}

export const router = (options) => new Router(options);
export const createRouter = router;
