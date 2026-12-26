import { createDeferred } from './internal-helpers/deferred.js';
import {
  each,
  inArray,
  isEqual,
  isEqualData,
  isFunction,
  isPromise,
  isString,
  noop,
} from './internal-helpers/utils.js';

import { Router } from './router.js';

// the scaffolding every reactive provider would otherwise repeat. each hook runs inside the
// provider's reaction, learning its dependencies on the cascade's first pass without computing
// twice. when something it read changes, a later run lands the way that hook lands at navigation:
// a redirect moves the page, a refused permission redirects or shows forbidden, data updates its
// entry, and a title updates its title. an active route's data is a store with a cell per key for the
// hooks, and a view's data has cells of its own, so a key that changed wakes only what reads it. a
// route holds its runs, and a run made while its navigation is in flight belongs to that navigation
// until it is attached to the route at settle: it ends with the navigation's signal before, and with
// the route's after. a provider supplies the four
// primitives below; the fifth, the per-key store, is built from signals unless the provider has a
// native one ($state, a store, reactive())
export class ReactiveRouter extends Router {
  // the comparator for each kind of cell the scaffold makes, on the class as Signal.equality is so
  // a provider or an app overrides it once: a data key, a param, a query key or the user compares
  // deep, the active routes by their members since the router builds that array fresh at every update,
  // and the page by identity since it carries the route and the router, which a walk would enter
  static equality = {
    // a snapshot carries routes and the router, which a walk would enter: current, page, pending, error
    snapshot: Object.is,
    // the router builds a view's active routes array fresh at every update; the same ones in it are the same
    activeRoutes: (a, b) => a.length === b.length && a.every((activeRoute, index) => activeRoute === b[index]),
  };

  constructor(options) {
    super(options);

    // the runs the navigation in flight made and not yet attached to a route
    this.pendingRuns = [];
    // the identity being read, or null
    this.pendingIdentity = null;
    // the router's own state as cells, so whatever reads current, page, pending, error or user is live,
    // the helpers and an app's chrome among them. core writes the fields as it always has
    const { equality } = this.constructor;
    each(['current', 'page', 'pending', 'error'], (key) => this.defineCell(key, equality.snapshot));
    this.defineCell('user', (a, b) => !this.config.dataChanged(a, b));
    // the page's params and query, live by key: params.org tracks org alone. the page's and so the
    // router's, written once per settle, which is what keeps a kept layout's reads current
    this.paramCells = this.createStore({});
    this.queryCells = this.createStore({});
    this.params = this.liveObject(this.paramCells);
    this.query = this.liveObject(this.queryCells);
  }

  // the keys of a page written to their cells, and the plain object under the live one kept to
  // the page's keys, so what it enumerates is exact
  writeLive(live, cells, values) {
    each(Object.keys(live), (key) => {
      if (!(key in values)) {
        delete live[key];
        cells.set(key, undefined);
      }
    });
    each(values, (value, key) => {
      live[key] = value;
      cells.set(key, value);
    });
  }

  // an object read live by key, every string key through its cell: a key the page does not hold
  // yet tracks too, so a layout on / that reads params.org wakes when /team/acme lands. the one
  // proxy in the scaffold, for what a view would otherwise reach through a get(key); a provider
  // with a native per-key object overrides it with writeLive
  liveObject(cells) {
    return new Proxy({}, {
      get: (target, key) => (isString(key) && !(key in Object.prototype) ? cells.get(key) : target[key]),
    });
  }

  // a field of the router, or of the target given, backed by a cell: the write is the field's, the read tracks it
  defineCell(key, equals, target = this) {
    const cell = this.createSignal(target[key], { equals });
    Object.defineProperty(target, key, { get: cell.get, set: cell.set, enumerable: true, configurable: true });
  }

  // the navigator's readouts move when the current entry does, so reading current first makes them live
  get canGoBack() {
    return !!this.current && this.navigator.canGoBack;
  }

  get canGoForward() {
    return !!this.current && this.navigator.canGoForward;
  }

  get entry() {
    return this.current && this.navigator.entry;
  }

  get entries() {
    return this.current ? this.navigator.entries : [];
  }

  get transition() {
    return this.pending && this.navigator.transition;
  }

  /*******************************
              Moments
  *******************************/

  // identity as a function runs for the router's life, so the user changes on the standing page as it
  // does at a navigation, and a guard that read it lands where the navigation's own read would
  async start(options) {
    if (isFunction(this.config.identity)) {
      this.abortController = new AbortController();
      this.stopIdentity = this.createReaction(() => {
        this.readIdentity({ signal: this.abortController.signal, reload: false, previous: null });
      });
    }
    return super.start(options);
  }

  stop() {
    this.stopIdentity?.();
    this.stopIdentity = null;
    this.pendingIdentity?.resolve();
    this.pendingIdentity = null;
    this.abortController?.abort();
    // an unresolved route has no signal to end its runs, so the page's watch ends here
    this.pageAbort?.abort();
    each(this.page?.unresolvedRoutes ?? [], ({ route }) => this.stopRuns(route));
    return super.stop();
  }

  // a navigation waits for the read the reaction has in flight, and starts its own when there is none, so
  // an identity reading nothing reactive, a cookie or a fetch, still changes with the page
  // reload() always starts one. in place of the reaction's, it keeps the router's signal, so cancelling
  // the reload doesnt lose the change of user that read was for
  async resolveIdentity(navigation) {
    if (!this.stopIdentity) {
      return super.resolveIdentity(navigation);
    }
    const { signal } = this.abortController;
    const isReading = () => this.pendingIdentity?.context.signal === signal;
    // some frameworks run a reaction a microtask after the write, and that write may come just before this
    if (!isReading()) {
      await null;
      if (this.isAborted(navigation.signal)) {
        return;
      }
    }
    if (!isReading() || navigation.reload) {
      this.readIdentity(isReading() ? { ...navigation, signal } : navigation);
    }
    this.pendingIdentity.navigation = navigation;
    return this.pendingIdentity.promise;
  }

  // the reads in flight share one promise that only the newest settles, so a navigation never goes ahead
  // with the user of an older read
  async readIdentity(context) {
    const pending = this.pendingIdentity ??= createDeferred();
    pending.context = context;
    let user;
    let failure;
    try {
      // inside a promise, so a throw lands no sooner than a rejection, once the navigation is waiting
      user = await new Promise((resolve) => resolve(this.config.identity(context)));
    }
    catch (error) {
      failure = { error };
    }
    if (this.pendingIdentity !== pending || pending.context !== context) {
      return;
    }
    this.pendingIdentity = null;
    // a navigation's own read ends with the navigation
    const isWaited = pending.navigation && !this.isAborted(pending.navigation.signal);
    const stands = isWaited || context.signal === this.abortController.signal;
    if (failure) {
      pending.reject(failure.error);
      // a waiting navigation reports the error itself
      if (stands && !isWaited) {
        this.onError(failure.error);
      }
      return;
    }
    if (stands) {
      this.takeIdentity(user ?? null);
    }
    pending.resolve();
  }

  // signing out changes the guard and the identity both, and the app often goes elsewhere as it does.
  // a refusal asks who the user is now, to choose between sign-in and forbidden, and is only for a
  // page that still stands, so it waits for the identity and for a navigation already under way
  permissionChanged(route, allowed) {
    const settled = Promise.resolve(allowed).then(async (result) => {
      if (!result) {
        await this.pendingIdentity?.promise.catch(noop);
        await globalThis.navigation?.transition?.finished.catch(noop);
      }
      return result;
    });
    // a route that has left the page leaves this unread
    settled.catch(noop);
    return super.permissionChanged(route, settled);
  }

  /*******************************
            Provider
  *******************************/

  // { get, set, peek }, equal values leaving dependents alone. equals is the cell's comparator, handed
  // by the scaffold from its equality table, so a provider's own default never decides
  createSignal(initialValue, { equals } = {}) {
    throw new Error('ReactiveRouter: a provider supplies `createSignal(value, { equals })`');
  }

  // runs fn(isFirst) now and again whenever what it read changes; returns the dispose
  createReaction(fn) {
    throw new Error('ReactiveRouter: a provider supplies `createReaction(fn)`');
  }

  untrack(fn) {
    return fn();
  }

  batch(fn) {
    return fn();
  }

  // { get(key), set(key, value), peek(key) }: a cell per key, made on first touch. a provider with a
  // native per-key object overrides it
  createStore(initialValue = {}) {
    const cells = new Map();
    const cell = (key) => {
      if (!cells.has(key)) {
        // a data cell compares as the router's dataChanged says, the instance's word on data
        cells.set(
          key,
          this.createSignal(initialValue[key], { equals: (a, b) => !this.config.dataChanged(a, b) }),
        );
      }
      return cells.get(key);
    };
    return {
      get: (key) => cell(key).get(),
      set: (key, value) => cell(key).set(value),
      peek: (key) => cell(key).peek(),
    };
  }

  // a view's data, a getter for each key that reads a cell, so a key that changed wakes its readers alone. a value is
  // held in a box, since the same object may have to be told again. when a key comes or goes the data is a new object
  createViewData(initialValue) {
    const { dataChanged } = this.config;
    // an app's own dataChanged has the last word
    const isUnchanged = dataChanged === Router.defaults.dataChanged
      ? isEqualData
      : (before, value) => !dataChanged(before, value);
    const cells = new Map();
    const data = this.createSignal({}, { equals: Object.is });
    const write = (values, loadedRoutes = []) => {
      each(values, (value, key) => {
        const cell = cells.get(key);
        const isLoadedAgain = loadedRoutes.some((activeRoute) => Object.hasOwn(activeRoute.data, key));
        if (!cell) {
          cells.set(key, this.createSignal({ value }, { equals: Object.is }));
        }
        else if (!isUnchanged(cell.peek().value, value, isLoadedAgain)) {
          cell.set({ value });
        }
      });
      if (!isEqual(Object.keys(values).sort(), Object.keys(data.peek()).sort())) {
        const live = {};
        each(values, (_, key) => {
          Object.defineProperty(live, key, {
            get: () => cells.get(key).get().value,
            enumerable: true,
            configurable: true,
          });
        });
        data.set(live);
      }
    };
    write(initialValue);
    return { get: data.get, write };
  }

  // the view's context made live, for an integration to render with. params, query, user and page
  // are the router's own cells, so a kept layout's reads stay current without the route being told.
  // the active routes and the data are the view's own, so one that leaves keeps what it had, and
  // update writes them, for an integration to hang where its rendered view is told. what it hands
  // the view, props or anything else, is its own word
  liveContext(context) {
    const router = this;
    // a loading view is rendered over the standing page, which the router's cells still hold, so
    // it reads its own page as a snapshot, the user live
    if (context.page !== this.page) {
      return {
        context: {
          ...context,
          get user() {
            return router.user;
          },
        },
        update: noop,
      };
    }
    const activeRoutes = this.createSignal(context.activeRoutes, { equals: this.constructor.equality.activeRoutes });
    // one status view can stand for one route after another
    const route = this.createSignal(context.route, { equals: Object.is });
    // another one when two routes share the view
    const signal = this.createSignal(context.signal, { equals: Object.is });
    const data = this.createViewData(context.data);
    const live = {
      get route() {
        return route.get();
      },
      router,
      get signal() {
        return signal.get();
      },
      params: this.params,
      query: this.query,
      get user() {
        return router.user;
      },
      get page() {
        return router.page;
      },
      get activeRoutes() {
        return activeRoutes.get();
      },
      get data() {
        return data.get();
      },
    };
    const update = (next) => {
      const loadedRoutes = next.activeRoutes.filter((activeRoute) => !inArray(activeRoute, activeRoutes.peek()));
      activeRoutes.set(next.activeRoutes);
      signal.set(next.signal);
      route.set(next.route);
      data.write(next.data, loadedRoutes);
    };
    return { context: live, update };
  }

  // the data of the routes given, merged behind per-key getters, so reading data.team tracks team's
  // cell alone: what a hook is given, where a page holds the plain merge as it was written. a
  // getter exists for the keys an active route holds, so a key a run returns only sometimes is read
  // plain on the runs it is absent: a data() returns every key every run, undefined when it has none
  getLiveData(activeRoutes) {
    const data = {};
    each(activeRoutes, (activeRoute) => {
      each(activeRoute.data, (_, key) => {
        Object.defineProperty(data, key, {
          get: () => (activeRoute.store ? activeRoute.store.get(key) : activeRoute.data[key]),
          enumerable: true,
          configurable: true,
        });
      });
    });
    return data;
  }

  /*******************************
           Active Routes
  *******************************/

  createActiveRoute(route, data) {
    const activeRoute = super.createActiveRoute(route, data);
    activeRoute.store = this.createStore(data);
    // so a title below that reads it follows it
    this.defineCell('title', Object.is, activeRoute);
    return activeRoute;
  }

  // every key is written through its cell. the plain mirror is written first so a synchronous
  // reaction reads the new value through either door
  setRouteData(activeRoute, data) {
    const previous = activeRoute.data;
    let changed = false;
    activeRoute.data = data;
    this.batch(() => {
      each({ ...previous, ...data }, (_, key) => {
        changed ||= this.config.dataChanged(previous[key], data[key]);
        activeRoute.store.set(key, data[key]);
      });
    });
    if (changed) {
      this.wakeBelow(activeRoute.route);
    }
    return changed;
  }

  // a data() below that called parent() runs again, on the page, on its way there or kept by a cache
  wakeBelow(route) {
    const routes = new Set([...this.loads.keys(), ...this.untrack(() => this.matchedRoutes(this.page))]);
    const runs = [...routes].flatMap(({ runs }) => [...(runs ?? [])]);
    each([...runs, ...this.pendingRuns], (run) => {
      if (run.usesParentData && run.route !== route && inArray(route, run.route.ancestors)) {
        run.wake();
      }
    });
  }

  // a run kept by a cache ends with what it loaded
  forget(route) {
    super.forget(route);
    if (!this.onPage(route)) {
      this.stopRuns(route);
    }
  }

  /*******************************
               Hooks
  *******************************/

  // runs fn inside the provider's reaction and hands each later run's value to changed. the signal
  // the hook was given is the life its run belongs to: the navigation's while one is in flight, the
  // route's own when the standing page runs it. what the function reads of the active routes above it is
  // its own dependency, through the data the provider makes readable
  evaluateHook(route, fn, context, { kind, changed }) {
    if (!isFunction(fn)) {
      return fn;
    }
    const { signal, activeRoutes, parent } = context;
    let first;
    // what the hook sees of the user is live, a getter on its own context, so a guard that read it
    // runs again when the user changes and a hook that did not read it is left alone
    const createHookContext = (extra) => {
      const hookContext = { ...context, ...extra };
      if (parent) {
        hookContext.parent = getParentData;
      }
      else {
        hookContext.data = this.getLiveData(activeRoutes);
      }
      Object.defineProperty(hookContext, 'user', { get: () => this.user, enumerable: true });
      // titles above are live too. the title's own route is last in activeRoutes, so it is left out
      if (context.titles) {
        const above = activeRoutes.slice(0, -1);
        const readTitles = () => this.getTitles(above);
        Object.defineProperty(hookContext, 'titles', { get: readTitles, enumerable: true });
      }
      return hookContext;
    };
    // a run under the route's own signal is the route's from the start; one under a navigation's
    // is the navigation's until it is attached to the route at settle
    const run = { kind, route, changed, latest: null, attached: signal === route.abortSignal };
    // what data() gets as parent(): the data of the routes above, from the page once the run is attached. a run that
    // called it is woken when that data changes, also when the call came after an await
    const getParentData = () => {
      run.usesParentData = true;
      if (!run.attached) {
        return parent();
      }
      const above = this.untrack(() => this.page).activeRoutes
        .filter((activeRoute) => activeRoute.route !== route && inArray(activeRoute.route, route.ancestors));
      return Promise.resolve(this.getData(above));
    };
    const calls = parent && this.createSignal(0, { equals: Object.is });
    run.isLoad = Boolean(parent);
    run.wake = () => calls.set(calls.peek() + 1);
    run.stop = this.createReaction((isFirst) => {
      calls?.get();
      if (isFirst) {
        first = fn(createHookContext({}));
        return;
      }
      // kept by a cache while its route is away, so the next visit asks
      if (run.attached && !this.onPage(route)) {
        super.forget(route);
        return;
      }
      // a run the navigation in flight made runs under that navigation's signal and lands nothing on
      // the standing page, whose route may be the same one: its latest value waits until it is
      // attached. a later run that throws is a rejected promise, applied as one
      let value;
      try {
        // on the standing page the address may have changed since the hook last ran, by a key it does not declare
        value = fn(createHookContext(
          run.attached
            ? { ...this.untrack(() => this.pageFor(this.page)), route, signal: this.getSignal(route) }
            : { signal },
        ));
      }
      catch (error) {
        value = Promise.reject(error);
      }
      if (isPromise(value)) {
        value.catch(noop);
      }
      if (!run.attached) {
        run.latest = { value };
        return;
      }
      this.applyHookResult(route, changed, value);
    });
    if (run.attached) {
      (route.runs ??= new Set()).add(run);
    }
    else {
      signal?.addEventListener('abort', () => {
        if (!run.attached) {
          run.stop();
          // its navigation is gone, so nothing of it waits to be attached
          this.pendingRuns = this.pendingRuns.filter((other) => other !== run);
        }
      }, { once: true });
      this.pendingRuns.push(run);
    }
    return first;
  }

  stopRuns(route, { kind = null, keepLoad = false } = {}) {
    each([...(route.runs ?? [])], (run) => {
      if ((kind === null || run.kind === kind) && !(keepLoad && run.isLoad)) {
        run.stop();
        route.runs.delete(run);
      }
    });
  }

  // the runs the settled navigation made for the route replace the ones it had, by kind: a kept
  // route keeps its data runs and attaches only its new guard runs, which ran this navigation. so does data a
  // cache gave back, whose data() did not run
  attachRuns(route, kind = null) {
    const routeRuns = this.pendingRuns.filter((run) => run.route === route && (kind === null || run.kind === kind));
    this.pendingRuns = this.pendingRuns.filter((run) => !inArray(run, routeRuns));
    this.stopRuns(route, { kind, keepLoad: route.active && !routeRuns.some((run) => run.isLoad) });
    each(routeRuns, (run) => {
      run.attached = true;
      (route.runs ??= new Set()).add(run);
      if (run.latest) {
        this.applyHookResult(route, run.changed, run.latest.value);
      }
    });
  }

  // a later value applied to the standing page through its consequence, untracked since a
  // consequence reads the page before its first await and the page is a cell. a run aborted at its
  // route's teardown and a route since gone say nothing; a failure goes to onError with the page kept,
  // since the entry the route had still stands
  applyHookResult(route, changed, value) {
    const handleError = (error) => {
      if (error?.name !== 'AbortError' && this.onPage(route)) {
        this.onError(error, this.untrack(() => route.viewContext(this.page)));
      }
    };
    try {
      Promise.resolve(this.untrack(() => changed(value))).catch(handleError);
    }
    catch (error) {
      handleError(error);
    }
  }

  // after settle nothing is left pending: a run no route attached belonged to a branch this navigation
  // abandoned, a precommit redirect's first routes among them
  settleRoutes(previous, page, { inPlace = false } = {}) {
    this.writeLive(this.params, this.paramCells, page.params ?? {});
    this.writeLive(this.query, this.queryCells, page.query ?? {});
    // in place, the standing page settled again with a refusal or a not-found landing on it: the
    // route it landed on is no longer active, and keeps its runs across the end of its life so the
    // one that watches for the refusal lifting still does
    const refused = page.unresolvedRoutes?.[0]?.route;
    const kept = inPlace && refused?.runs;
    if (kept) {
      refused.runs = null;
    }
    this.changedRoutes = new Set();
    super.settleRoutes(previous, page);
    if (kept) {
      refused.runs = kept;
    }
    if (!inPlace) {
      this.pageAbort?.abort();
      this.pageAbort = new AbortController();
      each(page.activeRoutes ?? [], ({ route }) => {
        if (!this.changedRoutes.has(route)) {
          this.attachRuns(route, 'guard');
        }
      });
      // an unresolved route's runs are the page's: they watch for it to resolve, and end with the page. below
      // the first one no route was entered, so their guards watch and their data does not
      each(page.unresolvedRoutes ?? [], ({ route }, index) => {
        this.stopRuns(route);
        this.attachRuns(route, index ? 'guard' : null);
      });
      each(this.pendingRuns, (run) => run.stop());
      this.pendingRuns = [];
    }
    else {
      each(page.unresolvedRoutes.slice(1), ({ route }) => this.stopRuns(route));
    }
    each(previous?.unresolvedRoutes ?? [], ({ route }) => {
      if (!inArray(route, this.matchedRoutes(page))) {
        this.stopRuns(route);
      }
    });
    this.changedRoutes = null;
  }

  // the signal a hook's later run is handed: its route's while it is active, and for an unresolved
  // route, which has no life of its own, one that lives as long as the page it waits on
  getSignal(route) {
    return route.active ? route.abortSignal : this.pageAbort?.signal;
  }

  // a hook's later value lands while its route is on the standing page, active or waiting
  // unresolved. untracked: the page is a cell, and a hook that depended on it would run again at
  // every page its own consequence wrote
  onPage(route) {
    return route.active
      || this.untrack(() => this.page?.unresolvedRoutes?.some((unresolved) => unresolved.route === route));
  }

  onRouteCreated(route, context) {
    // data a cache may give back stays live while its route is away
    route.abortSignal.addEventListener(
      'abort',
      () => this.stopRuns(route, { keepLoad: Boolean(this.getCache(route)) }),
      { once: true },
    );
    this.changedRoutes?.add(route);
    this.attachRuns(route);
    return super.onRouteCreated(route, context);
  }

  onRouteUpdated(route, context) {
    this.changedRoutes?.add(route);
    this.attachRuns(route);
    return super.onRouteUpdated(route, context);
  }
}
