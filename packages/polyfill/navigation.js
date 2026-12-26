// Navigation API polyfill over the History API for browsers without globalThis.navigation
// and for jsdom, happy-dom, and Node unit tests. Zero runtime dependencies.

const DEFAULT_ORIGIN = 'http://localhost';
const HISTORY_KEY = '__nav_router_polyfill__';
const SESSION_ENTRY_PREFIX = 'nav-router:entry:';
const SESSION_LIST_PREFIX = 'nav-router:session:';
const SESSION_SCROLL_PREFIX = 'nav-router:scroll:';
const SESSION_UNLOAD_KEY = 'nav-router:last-unload';
const MAX_PERSISTED_ENTRIES = 50;

let fallbackSequence = 0;
const createToken = () =>
  typeof globalThis.crypto?.randomUUID === 'function'
    ? globalThis.crypto.randomUUID()
    : `nr-${Date.now().toString(36)}-${(++fallbackSequence).toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const cloneState = (value) => {
  if (value === undefined) {
    return undefined;
  }
  if (typeof globalThis.structuredClone === 'function') {
    return globalThis.structuredClone(value);
  }
  if (value === null || typeof value !== 'object') {
    if (typeof value === 'function' || typeof value === 'symbol') {
      throw new DOMException('Value could not be cloned', 'DataCloneError');
    }
    return value;
  }
  return JSON.parse(JSON.stringify(value));
};

const abortError = (message = 'Navigation was aborted') => new DOMException(message, 'AbortError');

const invalidStateError = (message) => new DOMException(message, 'InvalidStateError');

const securityError = (message) => new DOMException(message, 'SecurityError');

const syntaxError = (message) => new DOMException(message, 'SyntaxError');

const isJsdomEnvironment = () =>
  typeof globalThis.navigator !== 'undefined' && /jsdom/i.test(globalThis.navigator.userAgent ?? '');

const reportListenerError = (error) => {
  if (typeof globalThis.reportError === 'function') {
    globalThis.reportError(error);
  }
  else {
    setTimeout(() => {
      throw error;
    }, 0);
  }
};

const rejectedPair = (error) => {
  const committed = Promise.reject(error);
  const finished = Promise.reject(error);
  committed.catch(() => {});
  finished.catch(() => {});
  return { committed, finished };
};

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
};

const createEvent = (type, init, extras) => {
  const EventCtor = globalThis.Event ?? Event;
  return Object.assign(new EventCtor(type, init), extras);
};

// realm-safe EventTarget so dispatching jsdom/happy-dom Events works even when imported before DOM setup
class PolyfillEventTarget {
  #listeners = new Map();

  addEventListener(type, listener, options) {
    if (!listener) {
      return;
    }
    const once = typeof options === 'object' && options !== null ? Boolean(options.once) : false;
    const signal = typeof options === 'object' && options !== null ? options.signal : null;
    if (signal?.aborted) {
      return;
    }
    let set = this.#listeners.get(type);
    if (!set) {
      set = new Map();
      this.#listeners.set(type, set);
    }
    if (!set.has(listener)) {
      set.set(listener, { once });
      signal?.addEventListener('abort', () => this.removeEventListener(type, listener), { once: true });
    }
  }

  removeEventListener(type, listener) {
    const set = this.#listeners.get(type);
    if (set) {
      set.delete(listener);
      if (set.size === 0) {
        this.#listeners.delete(type);
      }
    }
  }

  dispatchEvent(event) {
    const handler = this[`on${event.type}`];
    if (typeof handler === 'function') {
      try {
        handler.call(this, event);
      }
      catch (error) {
        reportListenerError(error);
      }
    }
    const set = this.#listeners.get(event.type);
    if (set) {
      for (const [listener, { once }] of [...set]) {
        if (once) {
          this.removeEventListener(event.type, listener);
        }
        try {
          if (typeof listener === 'function') {
            listener.call(this, event);
          }
          else if (typeof listener?.handleEvent === 'function') {
            listener.handleEvent(event);
          }
        }
        catch (error) {
          reportListenerError(error);
        }
      }
    }
    return !event.defaultPrevented;
  }
}

const isHistoryRecord = (value) =>
  typeof value === 'object' && value !== null && typeof value[HISTORY_KEY] === 'object' && value[HISTORY_KEY] !== null;

const readSessionJson = (storageKey) => {
  try {
    const raw = globalThis.sessionStorage?.getItem(storageKey);
    return raw ? JSON.parse(raw) : undefined;
  }
  catch {
    return undefined;
  }
};

const writeSessionJson = (storageKey, value) => {
  try {
    if (!globalThis.sessionStorage) {
      return;
    }
    if (value === undefined) {
      globalThis.sessionStorage.removeItem(storageKey);
    }
    else {
      globalThis.sessionStorage.setItem(storageKey, JSON.stringify(value));
    }
  }
  catch {
    // safari private mode, sandboxed iframes, and non-JSON structured clones fall back to history.state and memory
  }
};

const removeSessionKey = (storageKey) => {
  try {
    globalThis.sessionStorage?.removeItem(storageKey);
  }
  catch {
    // ignore storage restrictions
  }
};

const readSessionState = (key) => readSessionJson(`${SESSION_ENTRY_PREFIX}${key}`);
const writeSessionState = (key, state) => writeSessionJson(`${SESSION_ENTRY_PREFIX}${key}`, state);
const readSessionScroll = (key) => readSessionJson(`${SESSION_SCROLL_PREFIX}${key}`);
const writeSessionScroll = (key, pos) => writeSessionJson(`${SESSION_SCROLL_PREFIX}${key}`, pos);

// locate an anchor or form even when clicked inside an open ShadowRoot
const findInComposedPath = (event, selector) => {
  if (typeof event.composedPath === 'function') {
    for (const node of event.composedPath()) {
      if (node?.nodeType === 1 && typeof node.matches === 'function' && node.matches(selector)) {
        return node;
      }
    }
  }
  return event.target?.closest?.(selector) ?? null;
};

const getBaseTarget = () => globalThis.document?.querySelector?.('base[target]')?.getAttribute('target') ?? '';

const resolveBaseUrl = (fallback) => {
  const baseUri = globalThis.document?.baseURI;
  return baseUri && baseUri !== 'about:blank' ? baseUri : fallback;
};

const getLinkHref = (link) => {
  if (typeof link.href === 'string') {
    return link.href;
  }
  if (link.href && typeof link.href.baseVal === 'string') {
    return link.href.baseVal;
  }
  return link.getAttribute('href');
};

const findHashTarget = (url) => {
  const doc = globalThis.document;
  if (!doc) {
    return null;
  }
  let rawHash;
  try {
    rawHash = new URL(url).hash.slice(1);
  }
  catch {
    return null;
  }
  if (!rawHash) {
    return null;
  }
  let decoded = rawHash;
  try {
    decoded = decodeURIComponent(rawHash);
  }
  catch {
    // keep raw fragment when percent-encoding is malformed
  }
  const byId = doc.getElementById?.(decoded);
  if (byId) {
    return byId;
  }
  if (typeof doc.querySelector === 'function') {
    const escaped = typeof globalThis.CSS?.escape === 'function'
      ? globalThis.CSS.escape(decoded)
      : decoded.replace(/["\\]/g, '\\$&');
    return doc.querySelector(`[name="${escaped}"]`);
  }
  return null;
};

export class PolyfillHistoryEntry extends PolyfillEventTarget {
  #state;
  #appState;
  #index;

  constructor({ id, key, url, index, state, appState = null, sameDocument = true }) {
    super();
    this.id = id;
    this.key = key;
    this.url = url;
    this.sameDocument = sameDocument;
    this.ondispose = null;
    this.#index = index;
    this.#state = cloneState(state);
    this.#appState = appState === undefined ? null : cloneState(appState);
  }

  get index() {
    return this.#index;
  }

  getState() {
    return cloneState(this.#state);
  }

  _getAppState() {
    return cloneState(this.#appState);
  }

  _setAppState(appState) {
    this.#appState = appState === undefined ? null : cloneState(appState);
  }

  _setIndex(index) {
    this.#index = index;
  }

  _setState(state) {
    this.#state = cloneState(state);
  }

  _dispose() {
    this.#index = -1;
    removeSessionKey(`${SESSION_ENTRY_PREFIX}${this.key}`);
    removeSessionKey(`${SESSION_SCROLL_PREFIX}${this.key}`);
    this.dispatchEvent(createEvent('dispose'));
  }
}

export class PolyfillNavigation extends PolyfillEventTarget {
  static defaults = {
    origin: DEFAULT_ORIGIN,
    install: true,
    interceptClicks: true,
    useHistory: true,
    limit: MAX_PERSISTED_ENTRIES,
  };

  #origin;
  #sessionId = createToken();
  #entries = [];
  #index = 0;
  #active = null;
  #dispatchingNav = null;
  #navigationSeq = 0;
  #installed = false;
  #interceptClicks;
  #useHistory;
  #limit;
  #previousDescriptor = null;
  #previousWindowDescriptor = null;
  #previousHref = null;
  #previousScrollRestoration = null;
  #previousScrollRestorationDescriptor = null;
  #rawScrollRestorationSetter = null;
  #appScrollRestoration = 'auto';
  #restoredFromRecord = false;
  #previousStopDescriptor = null;
  #wrappedStop = null;
  #previousHistoryStateDescriptor = null;
  #rawHistoryStateGetter = null;
  #previousPushStateDescriptor = null;
  #previousReplaceStateDescriptor = null;
  #originalPushState = null;
  #originalReplaceState = null;
  #wrappedPushState = null;
  #wrappedReplaceState = null;
  #inPopstateDispatch = false;
  #pendingRestore = null;
  #handleClickCapture = null;
  #handleKeyDownCapture = null;
  #handleSubmitCapture = null;
  #handlePopState = null;
  #handleHashChange = null;
  #handleScroll = null;
  #handlePageHide = null;
  #handlePageShow = null;
  #attachedShadowRoots = new WeakSet();
  #pendingPopstates = [];
  #pendingNativeHash = null;
  #scrollPositions = new WeakMap();

  constructor(options = {}) {
    super();
    const resolved = typeof options === 'string' || options instanceof URL
      ? { url: options }
      : options;

    this.#interceptClicks = resolved.interceptClicks ?? PolyfillNavigation.defaults.interceptClicks;
    this.#useHistory = resolved.useHistory ?? PolyfillNavigation.defaults.useHistory;
    this.#limit = resolved.limit ?? PolyfillNavigation.defaults.limit;

    const locationOrigin = globalThis.location?.origin;
    const baseOrigin = resolved.origin
      ?? (locationOrigin && locationOrigin !== 'null' ? locationOrigin : PolyfillNavigation.defaults.origin);
    this.#origin = new URL(baseOrigin).origin;

    const locationHref = globalThis.location?.href;
    const rawUrl = resolved.url
      ?? (locationHref && locationHref !== 'about:blank' ? locationHref : `${this.#origin}/`);
    const initialUrl = new URL(String(rawUrl), this.#origin).href;
    this.#origin = new URL(initialUrl).origin;

    this.#initializeEntries(initialUrl, resolved.state, resolved.url !== undefined);

    this.activation = this.#buildInitialActivation();
    this.transition = null;
    this.documentLoads = [];
    this.onnavigate = null;
    this.oncurrententrychange = null;
    this.onnavigatesuccess = null;
    this.onnavigateerror = null;

    if (resolved.install ?? PolyfillNavigation.defaults.install) {
      this.install();
    }
  }

  #readRawHistoryState() {
    if (!this.#canUseHistory()) {
      return null;
    }
    const history = globalThis.window.history;
    if (this.#rawHistoryStateGetter) {
      return this.#rawHistoryStateGetter.call(history);
    }
    return history.state;
  }

  #buildInitialActivation() {
    const perf = globalThis.window?.performance ?? globalThis.performance;
    const navTiming = perf?.getEntriesByType?.('navigation')?.[0];
    const perfType = navTiming?.type;
    let navigationType = 'push';
    let from = null;

    if (perfType === 'reload') {
      navigationType = 'reload';
      from = this.currentEntry;
    }
    else if (perfType === 'back_forward') {
      navigationType = 'traverse';
      const lastUnload = readSessionJson(SESSION_UNLOAD_KEY);
      if (lastUnload?.url && lastUnload.url !== this.currentEntry?.url) {
        try {
          if (new URL(lastUnload.url).origin === this.#origin) {
            from = new PolyfillHistoryEntry({
              id: lastUnload.id || createToken(),
              key: lastUnload.key || createToken(),
              url: lastUnload.url,
              index: -1,
              state: undefined,
              sameDocument: false,
            });
          }
        }
        catch {
          // ignore invalid stored url
        }
      }
    }
    else {
      if (globalThis.window?.opener && (globalThis.window?.history?.length ?? 0) <= 1) {
        navigationType = 'replace';
      }
      const referrer = globalThis.document?.referrer;
      if (referrer) {
        try {
          if (new URL(referrer).origin === this.#origin) {
            from = new PolyfillHistoryEntry({
              id: createToken(),
              key: createToken(),
              url: referrer,
              index: -1,
              state: undefined,
              sameDocument: false,
            });
          }
        }
        catch {
          // ignore invalid referrer
        }
      }
    }
    return { entry: this.currentEntry, from, navigationType };
  }

  #initializeEntries(initialUrl, explicitState, hasExplicitUrl) {
    const rawHistoryState = this.#canUseHistory() && !hasExplicitUrl ? this.#readRawHistoryState() : null;

    if (isHistoryRecord(rawHistoryState)) {
      const record = rawHistoryState[HISTORY_KEY];
      this.#restoredFromRecord = true;
      if (record.scrollRestoration === 'manual' || record.scrollRestoration === 'auto') {
        this.#appScrollRestoration = record.scrollRestoration;
      }
      if (record.sessionId) {
        this.#sessionId = record.sessionId;
      }
      const sessionList = record.sessionId ? readSessionJson(`${SESSION_LIST_PREFIX}${record.sessionId}`) : undefined;
      const savedEntries = Array.isArray(sessionList) && sessionList.some((item) => item.key === record.key)
        ? sessionList
        : (Array.isArray(record.entries) ? record.entries : []);

      if (savedEntries.length > 0) {
        this.#entries = savedEntries.map((item, index) => {
          const isCurrent = item.key === record.key;
          const restoredState = isCurrent
            ? (explicitState !== undefined ? explicitState : record.state)
            : readSessionState(item.key);
          const restoredAppState = isCurrent ? record.appState : null;
          return new PolyfillHistoryEntry({
            id: isCurrent ? (record.id || item.id || createToken()) : (item.id || createToken()),
            key: item.key || createToken(),
            url: isCurrent ? initialUrl : item.url,
            index,
            state: restoredState,
            appState: restoredAppState,
          });
        });
        const matchedIndex = this.#entries.findIndex((entry) => entry.key === record.key);
        this.#index = matchedIndex !== -1 ? matchedIndex : Math.min(record.index ?? 0, this.#entries.length - 1);
        this.#scrollPositions.set(this.currentEntry, { x: 0, y: 0 });
        return;
      }
    }

    const existingAppState = !isHistoryRecord(rawHistoryState) && rawHistoryState !== undefined
      ? rawHistoryState
      : null;
    const initial = this.#createEntry({
      url: initialUrl,
      index: 0,
      state: explicitState,
      appState: existingAppState,
    });
    this.#entries = [initial];
    this.#index = 0;
    this.#scrollPositions.set(initial, { x: 0, y: 0 });
  }

  /*******************************
               Reads
  *******************************/

  get currentEntry() {
    return this.#entries[this.#index] ?? null;
  }

  get canGoBack() {
    return this.#index > 0;
  }

  get canGoForward() {
    return this.#index < this.#entries.length - 1;
  }

  entries() {
    return [...this.#entries];
  }

  /*******************************
             Navigation
  *******************************/

  navigate(url, options = {}) {
    const { state, info, history = 'auto' } = options ?? {};
    if (history !== 'auto' && history !== 'push' && history !== 'replace') {
      throw new TypeError(
        `Failed to execute 'navigate' on 'Navigation': The provided value '${history}' is not a valid enum value of type NavigationHistoryBehavior.`,
      );
    }

    let targetUrl;
    try {
      targetUrl = new URL(String(url), resolveBaseUrl(this.currentEntry.url)).href;
    }
    catch (error) {
      return rejectedPair(syntaxError(error?.message ?? 'Invalid URL'));
    }

    const navigationType = history === 'replace' || (history === 'auto' && targetUrl === this.currentEntry.url)
      ? 'replace'
      : 'push';
    return this.#runNavigation({
      navigationType,
      url: targetUrl,
      state,
      info,
      userInitiated: false,
      cancelable: true,
      sourceElement: null,
      downloadRequest: null,
      formData: null,
    });
  }

  reload({ state, info } = {}) {
    return this.#runNavigation({
      navigationType: 'reload',
      url: this.currentEntry.url,
      state: state === undefined ? this.currentEntry.getState() : state,
      info,
      userInitiated: false,
      cancelable: true,
      sourceElement: null,
      downloadRequest: null,
      formData: null,
    });
  }

  back({ info, cancelable = true } = {}) {
    if (!this.canGoBack) {
      return rejectedPair(invalidStateError('Cannot go back from the first history entry'));
    }
    return this.#traverseToIndex(this.#index - 1, { info, cancelable, userInitiated: false });
  }

  forward({ info, cancelable = true } = {}) {
    if (!this.canGoForward) {
      return rejectedPair(invalidStateError('Cannot go forward from the last history entry'));
    }
    return this.#traverseToIndex(this.#index + 1, { info, cancelable, userInitiated: false });
  }

  traverseTo(key, { info, cancelable = true } = {}) {
    const targetIndex = this.#entries.findIndex((entry) => entry.key === key);
    if (targetIndex === -1) {
      return rejectedPair(invalidStateError(`No history entry found for key '${key}'`));
    }
    if (targetIndex === this.#index) {
      const entry = this.currentEntry;
      return { committed: Promise.resolve(entry), finished: Promise.resolve(entry) };
    }
    return this.#traverseToIndex(targetIndex, { info, cancelable, userInitiated: false });
  }

  updateCurrentEntry(options) {
    if (!options || typeof options !== 'object' || !('state' in options)) {
      throw new TypeError(
        "Failed to execute 'updateCurrentEntry' on 'Navigation': required member state is undefined.",
      );
    }
    const { state } = options;
    const current = this.currentEntry;
    current._setState(state);
    writeSessionState(current.key, current.getState());
    // during a browser popstate before commit, window.history already sits on the target entry;
    // calling replaceState with current.url would overwrite the target URL in the address bar
    const historyAheadOnPopstate = this.#inPopstateDispatch
      || Boolean(this.#active?.fromPopstate && !this.#active.didCommit);
    if (!historyAheadOnPopstate) {
      this.#writeHistoryState('replace', current);
    }
    this.dispatchEvent(createEvent('currententrychange', undefined, {
      navigationType: null,
      from: current,
    }));
  }

  /*******************************
             Lifecycle
  *******************************/

  install() {
    if (this.#installed) {
      return this;
    }
    this.#previousDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigation') ?? null;
    this.#previousHref = globalThis.location?.href ?? null;
    Object.defineProperty(globalThis, 'navigation', {
      value: this,
      configurable: true,
      writable: true,
    });
    if (globalThis.window && globalThis.window !== globalThis) {
      this.#previousWindowDescriptor = Object.getOwnPropertyDescriptor(globalThis.window, 'navigation') ?? null;
      Object.defineProperty(globalThis.window, 'navigation', {
        value: this,
        configurable: true,
        writable: true,
      });
    }

    if (this.#canUseHistory()) {
      const history = globalThis.window.history;
      if ('scrollRestoration' in history) {
        try {
          const protoScrollDesc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(history), 'scrollRestoration');
          const ownScrollDesc = Object.getOwnPropertyDescriptor(history, 'scrollRestoration');
          const rawGetter = ownScrollDesc?.get ?? protoScrollDesc?.get ?? null;
          const rawSetter = ownScrollDesc?.set ?? protoScrollDesc?.set ?? null;
          const nativeValue = rawGetter ? rawGetter.call(history) : history.scrollRestoration;
          this.#previousScrollRestoration = nativeValue;
          this.#previousScrollRestorationDescriptor = ownScrollDesc ?? null;
          this.#rawScrollRestorationSetter = rawSetter;
          if (!this.#restoredFromRecord && nativeValue === 'manual') {
            this.#appScrollRestoration = 'manual';
          }
          if (rawGetter && rawSetter) {
            rawSetter.call(history, 'manual');
          }
          else {
            history.scrollRestoration = 'manual';
          }
          if (ownScrollDesc?.configurable !== false) {
            Object.defineProperty(history, 'scrollRestoration', {
              configurable: true,
              get: () => this.#appScrollRestoration,
              set: (value) => {
                if (value === 'auto' || value === 'manual') {
                  this.#appScrollRestoration = value;
                  if (this.currentEntry) {
                    this.#writeHistoryState('replace', this.currentEntry);
                  }
                }
              },
            });
          }
        }
        catch {
          // read-only in some environments
        }
      }

      // capture raw history.state getter and pushState/replaceState (preserving any prior wrapper)
      const protoStateDesc = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(history), 'state');
      const ownStateDesc = Object.getOwnPropertyDescriptor(history, 'state');
      this.#rawHistoryStateGetter = ownStateDesc?.get ?? protoStateDesc?.get ?? null;
      this.#previousHistoryStateDescriptor = ownStateDesc ?? null;

      this.#previousPushStateDescriptor = Object.getOwnPropertyDescriptor(history, 'pushState') ?? null;
      this.#previousReplaceStateDescriptor = Object.getOwnPropertyDescriptor(history, 'replaceState') ?? null;
      this.#originalPushState = history.pushState;
      this.#originalReplaceState = history.replaceState;

      if (this.#rawHistoryStateGetter) {
        try {
          Object.defineProperty(history, 'state', {
            configurable: true,
            get: () => {
              const raw = this.#rawHistoryStateGetter.call(history);
              return isHistoryRecord(raw) ? raw[HISTORY_KEY].appState : raw;
            },
          });
        }
        catch {
          this.#previousHistoryStateDescriptor = null;
        }
      }

      this.#wrappedPushState = (data, unused, url) => this.#onExternalHistoryWrite('push', data, unused, url);
      this.#wrappedReplaceState = (data, unused, url) => this.#onExternalHistoryWrite('replace', data, unused, url);
      try {
        Object.defineProperty(history, 'pushState', {
          value: this.#wrappedPushState,
          configurable: true,
          writable: true,
        });
        Object.defineProperty(history, 'replaceState', {
          value: this.#wrappedReplaceState,
          configurable: true,
          writable: true,
        });
      }
      catch {
        this.#wrappedPushState = null;
        this.#wrappedReplaceState = null;
      }

      this.#writeHistoryState('replace', this.currentEntry);
      writeSessionState(this.currentEntry.key, this.currentEntry.getState());
      this.#persistSessionEntries();

      this.#handlePopState = (event) => this.#onPopState(event);
      this.#handleHashChange = () => this.#onHashChange();
      this.#handleScroll = () => this.#onScroll();
      this.#handlePageHide = () => this.#onPageHide();
      this.#handlePageShow = (event) => this.#onPageShow(event);
      globalThis.window.addEventListener('popstate', this.#handlePopState);
      globalThis.window.addEventListener('hashchange', this.#handleHashChange);
      globalThis.window.addEventListener('scroll', this.#handleScroll, { passive: true });
      globalThis.window.addEventListener('pagehide', this.#handlePageHide);
      globalThis.window.addEventListener('pageshow', this.#handlePageShow);

      // restore scroll position on reload since underlying history.scrollRestoration is held at 'manual'
      if (this.activation?.navigationType === 'reload' && this.#appScrollRestoration !== 'manual') {
        const savedScroll = readSessionScroll(this.currentEntry.key);
        if (savedScroll) {
          this.#scrollPositions.set(this.currentEntry, savedScroll);
          this.#restoreReloadScroll(savedScroll);
        }
      }
    }

    if (globalThis.window && typeof globalThis.window.stop === 'function') {
      const originalStop = globalThis.window.stop;
      this.#previousStopDescriptor = Object.getOwnPropertyDescriptor(globalThis.window, 'stop') ?? null;
      this.#wrappedStop = () => {
        this.#abortActive();
        return originalStop.call(globalThis.window);
      };
      try {
        Object.defineProperty(globalThis.window, 'stop', {
          value: this.#wrappedStop,
          configurable: true,
          writable: true,
        });
      }
      catch {
        this.#previousStopDescriptor = null;
        this.#wrappedStop = null;
      }
    }

    const eventRoot = globalThis.window ?? globalThis.document;
    if (this.#interceptClicks && eventRoot) {
      this.#handleClickCapture = (event) => this.#onDocumentClickCapture(event);
      this.#handleKeyDownCapture = (event) => this.#onDocumentKeyDownCapture(event);
      this.#handleSubmitCapture = (event) => this.#onRootSubmitCapture(event, eventRoot);
      eventRoot.addEventListener('click', this.#handleClickCapture, true);
      eventRoot.addEventListener('keydown', this.#handleKeyDownCapture, true);
      eventRoot.addEventListener('submit', this.#handleSubmitCapture, true);
    }
    this.#installed = true;
    return this;
  }

  dispose() {
    if (this.#active) {
      this.#abortActive({ restorePopstate: false });
    }
    for (const waiter of this.#pendingPopstates.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.resolve();
    }
    this.#pendingRestore = null;
    if (!this.#installed) {
      return;
    }
    const eventRoot = globalThis.window ?? globalThis.document;
    if (eventRoot) {
      if (this.#handleClickCapture) {
        eventRoot.removeEventListener('click', this.#handleClickCapture, true);
      }
      if (this.#handleKeyDownCapture) {
        eventRoot.removeEventListener('keydown', this.#handleKeyDownCapture, true);
      }
      if (this.#handleSubmitCapture) {
        eventRoot.removeEventListener('submit', this.#handleSubmitCapture, true);
      }
    }
    if (globalThis.window) {
      if (this.#handlePopState) {
        globalThis.window.removeEventListener('popstate', this.#handlePopState);
      }
      if (this.#handleHashChange) {
        globalThis.window.removeEventListener('hashchange', this.#handleHashChange);
      }
      if (this.#handleScroll) {
        globalThis.window.removeEventListener('scroll', this.#handleScroll);
      }
      if (this.#handlePageHide) {
        globalThis.window.removeEventListener('pagehide', this.#handlePageHide);
      }
      if (this.#handlePageShow) {
        globalThis.window.removeEventListener('pageshow', this.#handlePageShow);
      }
      if (globalThis.window.history) {
        const history = globalThis.window.history;
        try {
          if (this.#previousScrollRestorationDescriptor) {
            Object.defineProperty(history, 'scrollRestoration', this.#previousScrollRestorationDescriptor);
          }
          else if (this.#rawScrollRestorationSetter) {
            delete history.scrollRestoration;
          }
          if (this.#rawScrollRestorationSetter && this.#previousScrollRestoration) {
            this.#rawScrollRestorationSetter.call(history, this.#previousScrollRestoration);
          }
          else if (this.#previousScrollRestoration) {
            history.scrollRestoration = this.#previousScrollRestoration;
          }
        }
        catch {
          // ignore read-only scrollRestoration
        }
      }
      if (this.#wrappedStop && globalThis.window.stop === this.#wrappedStop) {
        try {
          if (this.#previousStopDescriptor) {
            Object.defineProperty(globalThis.window, 'stop', this.#previousStopDescriptor);
          }
          else {
            delete globalThis.window.stop;
          }
        }
        catch {
          // ignore read-only stop
        }
      }
      if (globalThis.window.history) {
        const history = globalThis.window.history;
        try {
          if (this.#wrappedPushState && history.pushState === this.#wrappedPushState) {
            if (this.#previousPushStateDescriptor) {
              Object.defineProperty(history, 'pushState', this.#previousPushStateDescriptor);
            }
            else {
              delete history.pushState;
            }
          }
          if (this.#wrappedReplaceState && history.replaceState === this.#wrappedReplaceState) {
            if (this.#previousReplaceStateDescriptor) {
              Object.defineProperty(history, 'replaceState', this.#previousReplaceStateDescriptor);
            }
            else {
              delete history.replaceState;
            }
          }
          if (this.#rawHistoryStateGetter) {
            if (this.#previousHistoryStateDescriptor) {
              Object.defineProperty(history, 'state', this.#previousHistoryStateDescriptor);
            }
            else {
              delete history.state;
            }
          }
        }
        catch {
          // ignore non-configurable history properties
        }
      }
    }

    if (this.#previousHref && this.#previousHref !== 'about:blank' && this.#canUseHistory()) {
      try {
        const restoreReplace = this.#originalReplaceState ?? globalThis.window.history.replaceState;
        restoreReplace.call(globalThis.window.history, null, '', this.#previousHref);
      }
      catch {
        // ignore SecurityError when origin changed
      }
    }

    this.#handleClickCapture = null;
    this.#handleKeyDownCapture = null;
    this.#handleSubmitCapture = null;
    this.#handlePopState = null;
    this.#handleHashChange = null;
    this.#handleScroll = null;
    this.#handlePageHide = null;
    this.#handlePageShow = null;
    this.#previousScrollRestoration = null;
    this.#previousScrollRestorationDescriptor = null;
    this.#rawScrollRestorationSetter = null;
    this.#previousStopDescriptor = null;
    this.#wrappedStop = null;
    this.#previousHistoryStateDescriptor = null;
    this.#rawHistoryStateGetter = null;
    this.#previousPushStateDescriptor = null;
    this.#previousReplaceStateDescriptor = null;
    this.#originalPushState = null;
    this.#originalReplaceState = null;
    this.#wrappedPushState = null;
    this.#wrappedReplaceState = null;

    if (this.#previousDescriptor) {
      Object.defineProperty(globalThis, 'navigation', this.#previousDescriptor);
    }
    else {
      delete globalThis.navigation;
    }
    if (globalThis.window && globalThis.window !== globalThis) {
      if (this.#previousWindowDescriptor) {
        Object.defineProperty(globalThis.window, 'navigation', this.#previousWindowDescriptor);
      }
      else {
        delete globalThis.window.navigation;
      }
    }
    this.#previousDescriptor = null;
    this.#previousWindowDescriptor = null;
    this.#previousHref = null;
    this.#pendingNativeHash = null;
    this.#installed = false;
  }

  [Symbol.dispose]() {
    this.dispose();
  }

  /*******************************
            Internals
  *******************************/

  #canUseHistory() {
    return Boolean(
      this.#useHistory && globalThis.window?.history?.replaceState && globalThis.window?.history?.pushState,
    );
  }

  #createEntry({ url, index, key, id, state, appState = null }) {
    return new PolyfillHistoryEntry({
      id: id ?? createToken(),
      key: key ?? createToken(),
      url,
      index,
      state,
      appState,
    });
  }

  #persistSessionEntries() {
    const serialized = this.#entries.slice(-this.#limit).map(({ key, id, url }) => ({ key, id, url }));
    writeSessionJson(`${SESSION_LIST_PREFIX}${this.#sessionId}`, serialized);
  }

  #serializeHistoryState(entry) {
    const serializedEntries = this.#entries.slice(-this.#limit).map(({ key, id, url }) => ({ key, id, url }));
    const appState = entry._getAppState();
    const record = {
      sessionId: this.#sessionId,
      key: entry.key,
      id: entry.id,
      index: entry.index,
      state: entry.getState(),
      appState,
      scrollRestoration: this.#appScrollRestoration,
      entries: serializedEntries,
    };
    // when appState is a plain object, expose its keys beside our record so popstate listeners see them too
    if (appState && typeof appState === 'object' && Object.getPrototypeOf(appState) === Object.prototype) {
      return { ...appState, [HISTORY_KEY]: record };
    }
    return { [HISTORY_KEY]: record };
  }

  #writeHistoryState(mode, entry) {
    if (!this.#canUseHistory()) {
      return;
    }
    try {
      const payload = this.#serializeHistoryState(entry);
      const history = globalThis.window.history;
      if (mode === 'push') {
        const push = this.#originalPushState ?? history.pushState;
        push.call(history, payload, '', entry.url);
      }
      else {
        const replace = this.#originalReplaceState ?? history.replaceState;
        replace.call(history, payload, '', entry.url);
      }
    }
    catch {
      // jsdom at about:blank or cross-origin throws SecurityError; currentEntry remains authoritative
    }
  }

  #startHistoryRestore(delta, entry) {
    const restore = this.#goHistory(delta, entry.key, entry);
    this.#pendingRestore = restore;
    restore.finally(() => {
      if (this.#pendingRestore === restore) {
        this.#pendingRestore = null;
      }
    });
    return restore;
  }

  // issue history.go(delta) and wait for its paired popstate so window.location is updated before commit settles
  #goHistory(delta, expectedKey, replaceAfter = null) {
    if (!this.#canUseHistory() || delta === 0 || typeof globalThis.window.history.go !== 'function') {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const waiter = {
        key: expectedKey,
        replaceAfter,
        resolve,
        timer: null,
      };
      // fallback if an environment has a no-op history.go() that never fires popstate
      waiter.timer = setTimeout(() => {
        const idx = this.#pendingPopstates.indexOf(waiter);
        if (idx !== -1) {
          this.#pendingPopstates.splice(idx, 1);
          if (waiter.replaceAfter) {
            this.#writeHistoryState('replace', waiter.replaceAfter);
          }
          resolve();
        }
      }, 60);
      this.#pendingPopstates.push(waiter);
      try {
        globalThis.window.history.go(delta);
      }
      catch {
        clearTimeout(waiter.timer);
        const idx = this.#pendingPopstates.indexOf(waiter);
        if (idx !== -1) {
          this.#pendingPopstates.splice(idx, 1);
        }
        resolve();
      }
    });
  }

  #saveViewportScroll(entry, persist = false) {
    if (entry && globalThis.window && typeof globalThis.window.scrollX === 'number') {
      const pos = { x: globalThis.window.scrollX, y: globalThis.window.scrollY };
      this.#scrollPositions.set(entry, pos);
      if (persist) {
        writeSessionScroll(entry.key, pos);
      }
    }
  }

  #restoreReloadScroll(saved) {
    const win = globalThis.window;
    const doc = globalThis.document;
    if (!win || !doc || typeof win.scrollTo !== 'function') {
      return;
    }
    const apply = () => {
      if (isJsdomEnvironment() && String(win.scrollTo).includes('notImplemented')) {
        return;
      }
      win.scrollTo(saved.x, saved.y);
    };
    apply();
    if (doc.readyState !== 'complete') {
      win.addEventListener('DOMContentLoaded', apply, { once: true });
      win.addEventListener('load', apply, { once: true });
    }
    else if (typeof win.requestAnimationFrame === 'function') {
      win.requestAnimationFrame(apply);
    }
  }

  #performScroll(url, navigationType, entry) {
    const win = globalThis.window;
    if (!win) {
      return;
    }
    const scrollTo = (x, y) => {
      if (typeof win.scrollTo !== 'function') {
        return;
      }
      if (isJsdomEnvironment() && String(win.scrollTo).includes('notImplemented')) {
        return;
      }
      win.scrollTo(x, y);
    };
    if (navigationType === 'traverse') {
      if (this.#appScrollRestoration === 'manual') {
        return;
      }
      const saved = this.#scrollPositions.get(entry) ?? readSessionScroll(entry?.key);
      if (saved) {
        scrollTo(saved.x, saved.y);
      }
      else {
        const target = findHashTarget(url);
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView();
        }
        else {
          scrollTo(0, 0);
        }
      }
      return;
    }
    const target = findHashTarget(url);
    if (target && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView();
    }
    else {
      scrollTo(0, 0);
    }
    this.#saveViewportScroll(entry, false);
  }

  #deepActiveElement() {
    let el = globalThis.document?.activeElement ?? null;
    while (el?.shadowRoot?.activeElement) {
      el = el.shadowRoot.activeElement;
    }
    return el;
  }

  #resetFocus(activeBefore) {
    const doc = globalThis.document;
    if (!doc || !activeBefore) {
      return;
    }
    // only blur if the transition's handler did not move focus elsewhere (walk open shadow roots for Firefox)
    const activeNow = this.#deepActiveElement();
    if (activeNow === activeBefore && activeBefore !== doc.body && typeof activeBefore.blur === 'function') {
      activeBefore.blur();
    }
  }

  #traverseToIndex(targetIndex, { info, cancelable, userInitiated, fromPopstate = false }) {
    const target = this.#entries[targetIndex];
    const delta = targetIndex - this.#index;
    return this.#runNavigation({
      navigationType: 'traverse',
      url: target.url,
      targetEntry: target,
      state: target.getState(),
      info,
      userInitiated,
      cancelable,
      sourceElement: null,
      downloadRequest: null,
      formData: null,
      fromPopstate,
      popstateDelta: delta,
    });
  }

  #abortActive({ restorePopstate = true } = {}) {
    if (this.#dispatchingNav && !this.#dispatchingNav.aborted) {
      const pending = this.#dispatchingNav;
      pending.aborted = true;
      const error = abortError();
      pending.controller.abort(error);
      this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
    }

    const active = this.#active;
    if (!active || active.settled) {
      return;
    }
    active.settled = true;
    this.#active = null;
    if (restorePopstate && active.fromPopstate && !active.didCommit && active.popstateDelta !== 0) {
      this.#startHistoryRestore(-active.popstateDelta, active.from);
    }
    const error = abortError();
    active.controller.abort(error);
    this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
    if (this.transition === active.transition) {
      this.transition = null;
    }
    if (!active.didCommit) {
      active.committed.reject(error);
    }
    active.finished.reject(error);
  }

  #onExternalHistoryWrite(mode, data, unused, url) {
    const history = globalThis.window.history;
    const rawWrite = mode === 'push' ? this.#originalPushState : this.#originalReplaceState;
    const base = resolveBaseUrl(this.currentEntry.url);
    const hasUrl = url !== undefined && url !== null && url !== '';
    let targetUrl = this.currentEntry.url;
    if (hasUrl) {
      let parsed;
      try {
        parsed = new URL(String(url), base);
      }
      catch {
        return rawWrite.call(history, data, unused, url);
      }
      if (parsed.origin !== this.#origin) {
        return rawWrite.call(history, data, unused, url);
      }
      targetUrl = parsed.href;
    }

    const appState = data === undefined ? null : cloneState(data);
    this.#abortActive();

    const from = this.currentEntry;
    const fromParsed = new URL(from.url);
    const toParsed = new URL(targetUrl);
    const hashChange = fromParsed.pathname === toParsed.pathname
      && fromParsed.search === toParsed.search
      && fromParsed.hash !== toParsed.hash;
    this.#saveViewportScroll(from, true);

    const controller = new AbortController();
    const handlers = [];
    let intercepted = false;
    let dispatching = true;
    let scrollMode = 'after-transition';
    let focusMode = 'after-transition';
    let didScroll = false;

    const destination = {
      url: targetUrl,
      key: '',
      id: '',
      index: -1,
      sameDocument: true,
      getState: () => undefined,
    };

    const event = createEvent('navigate', { cancelable: true }, {
      navigationType: mode,
      canIntercept: true,
      userInitiated: false,
      hashChange,
      destination,
      signal: controller.signal,
      formData: null,
      downloadRequest: null,
      info: undefined,
      sourceElement: null,
      scroll: () => {
        if (!intercepted || didScroll) {
          return;
        }
        didScroll = true;
        this.#performScroll(targetUrl, mode, this.currentEntry);
      },
      intercept: (options = {}) => {
        if (!dispatching) {
          throw invalidStateError('Cannot call intercept() after the navigate event has finished dispatching');
        }
        intercepted = true;
        if (options.scroll === 'manual' || options.scroll === 'after-transition') {
          scrollMode = options.scroll;
        }
        if (options.focusReset === 'manual' || options.focusReset === 'after-transition') {
          focusMode = options.focusReset;
        }
        if (typeof options.handler === 'function') {
          handlers.push(options.handler);
        }
      },
    });

    const dispatchState = { controller, aborted: false };
    const previousDispatch = this.#dispatchingNav;
    this.#dispatchingNav = dispatchState;
    try {
      this.dispatchEvent(event);
    }
    finally {
      dispatching = false;
      if (this.#dispatchingNav === dispatchState) {
        this.#dispatchingNav = previousDispatch;
      }
    }

    if (dispatchState.aborted) {
      return;
    }

    if (event.defaultPrevented) {
      const error = abortError();
      controller.abort(error);
      this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
      return;
    }

    const { entry, disposed } = this.#applyEntryMutation({
      navigationType: mode,
      url: targetUrl,
      state: undefined,
      appState,
      targetEntry: null,
      from,
    });
    const payload = this.#serializeHistoryState(entry);
    if (hasUrl) {
      rawWrite.call(history, payload, unused, targetUrl);
    }
    else {
      rawWrite.call(history, payload, unused);
    }
    this.dispatchEvent(createEvent('currententrychange', undefined, { navigationType: mode, from }));
    for (const removed of disposed) {
      removed._dispose();
    }

    if (!intercepted) {
      this.dispatchEvent(createEvent('navigatesuccess'));
      return;
    }

    const committed = deferred();
    const finished = deferred();
    committed.promise.catch(() => {});
    finished.promise.catch(() => {});
    committed.resolve(entry);

    const transition = { navigationType: mode, from, finished: finished.promise };
    const active = {
      controller,
      transition,
      committed,
      finished,
      from,
      fromPopstate: false,
      popstateDelta: 0,
      targetUrl,
      didCommit: true,
      settled: false,
    };
    this.#active = active;
    this.transition = transition;

    (async () => {
      try {
        const activeBefore = this.#deepActiveElement();
        for (const handler of handlers) {
          await handler();
          if (active.settled || controller.signal.aborted) {
            return;
          }
        }
        if (!didScroll && scrollMode !== 'manual') {
          didScroll = true;
          this.#performScroll(targetUrl, mode, entry);
        }
        if (focusMode !== 'manual') {
          this.#resetFocus(activeBefore);
        }
        active.settled = true;
        if (this.#active === active) {
          this.#active = null;
        }
        this.dispatchEvent(createEvent('navigatesuccess'));
        if (this.transition === transition) {
          this.transition = null;
        }
        finished.resolve(entry);
      }
      catch (error) {
        if (active.settled) {
          return;
        }
        active.settled = true;
        if (this.#active === active) {
          this.#active = null;
        }
        this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
        if (this.transition === transition) {
          this.transition = null;
        }
        finished.reject(error);
      }
    })();
  }

  #runNavigation({
    navigationType,
    url,
    targetEntry = null,
    state,
    info,
    userInitiated,
    cancelable,
    sourceElement,
    downloadRequest,
    formData,
    domEvent = null,
    fromPopstate = false,
    popstateDelta = 0,
  }) {
    const seq = ++this.#navigationSeq;

    // abort any earlier in-flight navigation before dispatching the new navigate event,
    // matching browser order so the router's pending state for this navigation is untouched
    this.#abortActive({ restorePopstate: !fromPopstate });

    const from = this.currentEntry;
    const fromIndex = this.#index;
    const fromParsed = new URL(from.url);
    const toParsed = new URL(url);
    const sameOrigin = toParsed.origin === fromParsed.origin;
    const hashChange = sameOrigin
      && fromParsed.pathname === toParsed.pathname
      && fromParsed.search === toParsed.search
      && fromParsed.hash !== toParsed.hash;
    const sameDocument = navigationType === 'traverse' || hashChange;

    if (!fromPopstate) {
      this.#saveViewportScroll(from, true);
    }

    let clonedState;
    try {
      const effectiveState = hashChange && state === undefined ? from.getState() : state;
      clonedState = cloneState(effectiveState);
    }
    catch (error) {
      return rejectedPair(error);
    }

    const controller = new AbortController();
    const precommitHandlers = [];
    const handlers = [];
    let intercepted = false;
    let dispatching = true;
    let scrollMode = 'after-transition';
    let focusMode = 'after-transition';
    let didScroll = false;

    let finalUrl = url;
    let finalType = navigationType;
    let finalState = clonedState;

    const destination = {
      get url() {
        return finalUrl;
      },
      key: navigationType === 'traverse' ? targetEntry.key : '',
      id: navigationType === 'traverse' ? targetEntry.id : '',
      index: navigationType === 'traverse' ? targetEntry.index : -1,
      sameDocument,
      getState: () => cloneState(finalState),
    };

    let activeRef = null;
    let committedEntry = null;
    let committedType = navigationType;
    let committedUrl = url;

    const event = createEvent('navigate', { cancelable }, {
      navigationType,
      canIntercept: sameOrigin,
      userInitiated,
      hashChange,
      destination,
      signal: controller.signal,
      formData,
      downloadRequest,
      info,
      sourceElement,
      scroll: () => {
        if (!intercepted || !activeRef?.didCommit || activeRef.settled || didScroll) {
          return;
        }
        didScroll = true;
        this.#performScroll(committedUrl, committedType, committedEntry);
      },
      intercept: (options = {}) => {
        if (!dispatching) {
          throw invalidStateError('Cannot call intercept() after the navigate event has finished dispatching');
        }
        if (!sameOrigin) {
          throw securityError('Cannot intercept a cross-origin navigation');
        }
        intercepted = true;
        if (options.scroll === 'manual' || options.scroll === 'after-transition') {
          scrollMode = options.scroll;
        }
        if (options.focusReset === 'manual' || options.focusReset === 'after-transition') {
          focusMode = options.focusReset;
        }
        if (typeof options.precommitHandler === 'function') {
          precommitHandlers.push(options.precommitHandler);
        }
        if (typeof options.handler === 'function') {
          handlers.push(options.handler);
        }
      },
    });

    const dispatchState = { controller, aborted: false };
    const previousDispatch = this.#dispatchingNav;
    this.#dispatchingNav = dispatchState;
    if (fromPopstate) {
      this.#inPopstateDispatch = true;
    }
    try {
      this.dispatchEvent(event);
    }
    finally {
      dispatching = false;
      if (this.#dispatchingNav === dispatchState) {
        this.#dispatchingNav = previousDispatch;
      }
      if (fromPopstate) {
        this.#inPopstateDispatch = false;
      }
    }

    // a nested navigation started synchronously inside a navigate listener overtakes this outer navigation
    if (dispatchState.aborted || this.#navigationSeq !== seq) {
      if (domEvent) {
        domEvent.preventDefault();
      }
      return rejectedPair(abortError());
    }

    if (event.defaultPrevented) {
      if (domEvent) {
        domEvent.preventDefault();
      }
      if (fromPopstate && popstateDelta !== 0) {
        this.#startHistoryRestore(-popstateDelta, from);
      }
      const error = abortError();
      controller.abort(error);
      this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
      return rejectedPair(error);
    }

    if (!intercepted) {
      if (domEvent) {
        // leave unintercepted links/forms to the browser natively; only prevent default in jsdom
        // where native document navigation is unimplemented
        if (isJsdomEnvironment()) {
          domEvent.preventDefault();
          if (hashChange) {
            const entry = this.#commitSync({
              navigationType,
              url,
              state: finalState,
              targetEntry,
              from,
              fromPopstate,
            });
            this.#performScroll(entry.url, navigationType, entry);
            this.dispatchEvent(createEvent('navigatesuccess'));
            return { committed: Promise.resolve(entry), finished: Promise.resolve(entry) };
          }
          this.documentLoads.push({ url, navigationType, downloadRequest, sourceElement, formData });
        }
        else if (hashChange) {
          // browsers fire popstate + hashchange for native fragment jumps; sync entries without firing a second navigate
          this.#pendingNativeHash = url;
        }
        else {
          this.documentLoads.push({ url, navigationType, downloadRequest, sourceElement, formData });
        }
        return { committed: new Promise(() => {}), finished: new Promise(() => {}) };
      }

      if (fromPopstate) {
        const entry = this.#commitSync({
          navigationType,
          url,
          state: finalState,
          targetEntry,
          from,
          fromPopstate: true,
        });
        this.#performScroll(entry.url, navigationType, entry);
        this.dispatchEvent(createEvent('navigatesuccess'));
        return { committed: Promise.resolve(entry), finished: Promise.resolve(entry) };
      }

      if (hashChange || navigationType === 'traverse') {
        const committed = deferred();
        const finished = deferred();
        committed.promise.catch(() => {});
        finished.promise.catch(() => {});
        (async () => {
          const entry = await this.#commit({
            navigationType,
            url,
            state: finalState,
            targetEntry,
            from,
            fromIndex,
            fromPopstate: false,
          });
          this.#performScroll(entry.url, navigationType, entry);
          this.dispatchEvent(createEvent('navigatesuccess'));
          committed.resolve(entry);
          finished.resolve(entry);
        })();
        return { committed: committed.promise, finished: finished.promise };
      }

      this.documentLoads.push({ url, navigationType, downloadRequest, sourceElement, formData });
      if (!isJsdomEnvironment() && globalThis.location) {
        if (navigationType === 'reload') {
          globalThis.location.reload?.();
        }
        else if (navigationType === 'replace') {
          globalThis.location.replace?.(url);
        }
        else {
          globalThis.location.assign?.(url);
        }
      }
      return { committed: new Promise(() => {}), finished: new Promise(() => {}) };
    }

    // intercepted: prevent native link/form navigation and run the transition pipeline
    if (domEvent) {
      domEvent.preventDefault();
    }

    const committed = deferred();
    const finished = deferred();
    committed.promise.catch(() => {});
    finished.promise.catch(() => {});

    const transition = { navigationType, from, finished: finished.promise };
    const active = {
      controller,
      transition,
      committed,
      finished,
      from,
      fromPopstate,
      popstateDelta,
      targetUrl: url,
      didCommit: false,
      settled: false,
    };
    activeRef = active;
    this.#active = active;
    this.transition = transition;

    const precommitController = {
      redirect: (nextUrl, options = {}) => {
        if (active.didCommit) {
          throw invalidStateError('Cannot redirect after the navigation has committed');
        }
        if (finalType === 'traverse' || finalType === 'reload') {
          throw invalidStateError('Cannot redirect a traverse or reload navigation before commit');
        }
        const resolved = new URL(String(nextUrl), finalUrl).href;
        if (new URL(resolved).origin !== this.#origin) {
          throw securityError('Cannot redirect to a different origin');
        }
        finalUrl = resolved;
        if (options.history === 'replace' || options.history === 'push') {
          finalType = options.history;
        }
        if (options.state !== undefined) {
          finalState = cloneState(options.state);
        }
      },
    };

    const run = async () => {
      try {
        for (const handler of precommitHandlers) {
          await handler(precommitController);
          if (active.settled || controller.signal.aborted) {
            return;
          }
        }
        if (!fromPopstate && this.#pendingRestore) {
          await this.#pendingRestore;
          if (active.settled || controller.signal.aborted) {
            return;
          }
        }
        const entry = await this.#commit({
          navigationType: finalType,
          url: finalUrl,
          state: finalState,
          targetEntry,
          from,
          fromIndex,
          fromPopstate,
          onBeforeEvent: (nextEntry) => {
            committedEntry = nextEntry;
            committedType = finalType;
            committedUrl = finalUrl;
            active.didCommit = true;
          },
        });
        if (active.settled || controller.signal.aborted) {
          return;
        }
        committed.resolve(entry);

        const activeBefore = this.#deepActiveElement();
        for (const handler of handlers) {
          await handler();
          if (active.settled || controller.signal.aborted) {
            return;
          }
        }

        if (!didScroll && scrollMode !== 'manual') {
          didScroll = true;
          this.#performScroll(finalUrl, finalType, entry);
        }
        if (focusMode !== 'manual') {
          this.#resetFocus(activeBefore);
        }

        active.settled = true;
        if (this.#active === active) {
          this.#active = null;
        }
        this.dispatchEvent(createEvent('navigatesuccess'));
        if (this.transition === transition) {
          this.transition = null;
        }
        finished.resolve(entry);
      }
      catch (error) {
        if (active.settled) {
          return;
        }
        active.settled = true;
        if (this.#active === active) {
          this.#active = null;
        }
        // a hardware Back/Forward rejected in precommitHandler (e.g. confirm-leave) snaps the URL bar back
        if (!active.didCommit && fromPopstate && popstateDelta !== 0) {
          this.#startHistoryRestore(-popstateDelta, from);
        }
        this.dispatchEvent(createEvent('navigateerror', undefined, { error }));
        if (this.transition === transition) {
          this.transition = null;
        }
        if (!active.didCommit) {
          committed.reject(error);
        }
        finished.reject(error);
      }
    };

    run();
    return { committed: committed.promise, finished: finished.promise };
  }

  #applyEntryMutation({ navigationType, url, state, appState = null, targetEntry, from }) {
    let entry;
    const disposed = [];

    if (navigationType === 'traverse') {
      const nextIndex = this.#entries.indexOf(targetEntry);
      if (nextIndex !== -1) {
        this.#index = nextIndex;
        entry = targetEntry;
        if (entry.url !== url) {
          entry = this.#createEntry({
            url,
            index: nextIndex,
            key: targetEntry.key,
            state,
            appState: targetEntry._getAppState(),
          });
          this.#entries[nextIndex] = entry;
          disposed.push(targetEntry);
        }
      }
      else {
        entry = this.#createEntry({ url, index: this.#index, key: from.key, state, appState });
        this.#entries[this.#index] = entry;
      }
    }
    else if (navigationType === 'replace' || navigationType === 'reload') {
      const targetIndex = targetEntry ? this.#entries.indexOf(targetEntry) : this.#index;
      const resolvedIndex = targetIndex !== -1 ? targetIndex : this.#index;
      this.#index = resolvedIndex;
      const old = this.#entries[resolvedIndex];
      entry = this.#createEntry({ url, index: resolvedIndex, key: old?.key ?? from.key, state, appState });
      this.#entries[resolvedIndex] = entry;
      if (old && old !== entry) {
        disposed.push(old);
      }
    }
    else {
      if (targetEntry) {
        const targetIndex = this.#entries.indexOf(targetEntry);
        if (targetIndex !== -1) {
          this.#index = targetIndex;
        }
      }
      disposed.push(...this.#entries.splice(this.#index + 1));
      entry = this.#createEntry({ url, index: this.#entries.length, state, appState });
      this.#entries.push(entry);
      this.#index = this.#entries.length - 1;
    }

    this.#entries.forEach((item, index) => item._setIndex(index));
    writeSessionState(entry.key, entry.getState());
    this.#persistSessionEntries();
    return { entry, disposed };
  }

  #commitSync({ navigationType, url, state, targetEntry, from, fromPopstate }) {
    const { entry, disposed } = this.#applyEntryMutation({ navigationType, url, state, targetEntry, from });
    if (!fromPopstate) {
      this.#writeHistoryState(navigationType === 'push' ? 'push' : 'replace', entry);
    }
    else if (targetEntry && entry.url !== targetEntry.url) {
      this.#writeHistoryState('replace', entry);
    }
    this.dispatchEvent(createEvent('currententrychange', undefined, { navigationType, from }));
    for (const removed of disposed) {
      removed._dispose();
    }
    return entry;
  }

  async #commit({ navigationType, url, state, targetEntry, from, fromIndex, fromPopstate, onBeforeEvent }) {
    const { entry, disposed } = this.#applyEntryMutation({ navigationType, url, state, targetEntry, from });

    if (fromPopstate) {
      if (navigationType === 'push') {
        this.#writeHistoryState('push', entry);
      }
      else if (
        navigationType === 'replace'
        || (targetEntry && entry.url !== targetEntry.url)
        || (globalThis.location && globalThis.location.href !== entry.url)
      ) {
        this.#writeHistoryState('replace', entry);
      }
    }
    else if (navigationType === 'traverse' || (targetEntry && navigationType === 'replace')) {
      const delta = this.#index - fromIndex;
      if (delta !== 0) {
        const needsReplace = entry.url !== targetEntry?.url || navigationType === 'replace';
        await this.#goHistory(delta, entry.key, needsReplace ? entry : null);
      }
      else {
        this.#writeHistoryState('replace', entry);
      }
    }
    else if (navigationType === 'push') {
      this.#writeHistoryState('push', entry);
    }
    else {
      this.#writeHistoryState('replace', entry);
    }

    onBeforeEvent?.(entry);
    this.dispatchEvent(createEvent('currententrychange', undefined, { navigationType, from }));
    for (const removed of disposed) {
      removed._dispose();
    }
    return entry;
  }

  #onScroll() {
    if (globalThis.navigation !== this || this.#active) {
      return;
    }
    if (globalThis.location?.href === this.currentEntry?.url) {
      this.#saveViewportScroll(this.currentEntry, false);
    }
  }

  #onPageHide() {
    if (globalThis.navigation !== this || !this.currentEntry) {
      return;
    }
    this.#saveViewportScroll(this.currentEntry, true);
    this.#persistSessionEntries();
    writeSessionJson(SESSION_UNLOAD_KEY, {
      url: this.currentEntry.url,
      key: this.currentEntry.key,
      id: this.currentEntry.id,
    });
  }

  #onPageShow(event) {
    if (globalThis.navigation !== this || !event?.persisted) {
      return;
    }
    this.activation = { entry: this.currentEntry, from: null, navigationType: 'traverse' };
  }

  #onPopState(event) {
    if (globalThis.navigation !== this) {
      return;
    }
    const rawState = event.state;
    const record = isHistoryRecord(rawState) ? rawState[HISTORY_KEY] : null;

    if (this.#pendingPopstates.length > 0) {
      const waiterIndex = record?.key
        ? this.#pendingPopstates.findIndex((item) => item.key === record.key)
        : 0;
      const waiter = this.#pendingPopstates.splice(waiterIndex !== -1 ? waiterIndex : 0, 1)[0];
      clearTimeout(waiter.timer);
      if (waiter.replaceAfter) {
        this.#writeHistoryState('replace', waiter.replaceAfter);
      }
      waiter.resolve();
      return;
    }

    const currentUrl = globalThis.location?.href ?? this.currentEntry.url;
    if (this.#pendingNativeHash && currentUrl === this.#pendingNativeHash) {
      this.#pendingNativeHash = null;
      const from = this.currentEntry;
      const entry = this.#commitSync({
        navigationType: 'push',
        url: currentUrl,
        state: from.getState(),
        targetEntry: null,
        from,
        fromPopstate: true,
      });
      this.#writeHistoryState('replace', entry);
      this.dispatchEvent(createEvent('navigatesuccess'));
      return;
    }

    let targetIndex = -1;
    if (record?.key) {
      targetIndex = this.#entries.findIndex((entry) => entry.key === record.key);
    }
    if (targetIndex === -1 && record?.index !== undefined && this.#entries[record.index]?.url === currentUrl) {
      targetIndex = record.index;
    }
    if (targetIndex === -1) {
      // unknown popstate (e.g. native hash jump or external history.pushState): match by url or append an entry
      targetIndex = this.#entries.findIndex((entry, idx) => idx !== this.#index && entry.url === currentUrl);
    }

    if (targetIndex === -1) {
      // a native same-hash click can fire popstate with state: null at the current url; do not duplicate the entry
      if (!record && currentUrl === this.currentEntry?.url) {
        this.#writeHistoryState('replace', this.currentEntry);
        return;
      }
      const entry = this.#createEntry({
        url: currentUrl,
        index: this.#entries.length,
        key: record?.key,
        id: record?.id,
        state: record ? record.state : undefined,
        appState: record ? record.appState : (rawState ?? null),
      });
      this.#entries.push(entry);
      targetIndex = this.#entries.length - 1;
      this.#writeHistoryState('replace', entry);
    }
    else if (targetIndex === this.#index) {
      // Forward (or Back) returned to the currently committed entry while a held popstate was pending
      if (this.#active?.fromPopstate && !this.#active.didCommit) {
        this.#abortActive({ restorePopstate: false });
      }
      return;
    }

    this.#traverseToIndex(targetIndex, {
      info: undefined,
      cancelable: true,
      userInitiated: true,
      fromPopstate: true,
    });
  }

  #onHashChange() {
    if (globalThis.navigation !== this || !globalThis.location) {
      return;
    }
    const currentUrl = globalThis.location.href;
    if (this.#pendingNativeHash === currentUrl) {
      this.#pendingNativeHash = null;
    }
    if (
      currentUrl === this.currentEntry?.url
      || this.#pendingPopstates.length > 0
      || this.#pendingRestore
      || (this.#active?.fromPopstate && this.#active.targetUrl === currentUrl)
    ) {
      return;
    }
    // native browser fragment link or location.hash jump without intercept(); sync entries and stamp history.state
    const from = this.currentEntry;
    const entry = this.#commitSync({
      navigationType: 'push',
      url: currentUrl,
      state: from.getState(),
      targetEntry: null,
      from,
      fromPopstate: true,
    });
    this.#writeHistoryState('replace', entry);
    this.dispatchEvent(createEvent('navigatesuccess'));
  }

  #attachShadowSubmitListeners(event) {
    if (typeof event.composedPath !== 'function') {
      return;
    }
    const ShadowRootCtor = globalThis.ShadowRoot;
    for (const node of event.composedPath()) {
      if (
        node
        && !this.#attachedShadowRoots.has(node)
        && ((ShadowRootCtor && node instanceof ShadowRootCtor) || (node.nodeType === 11 && node.host))
      ) {
        this.#attachedShadowRoots.add(node);
        node.addEventListener('submit', (submitEvent) => this.#onRootSubmitCapture(submitEvent, node), true);
      }
    }
  }

  #onDocumentKeyDownCapture(event) {
    if (globalThis.navigation !== this) {
      return;
    }
    if (event.key === 'Enter') {
      this.#attachShadowSubmitListeners(event);
    }
  }

  #scheduleAfterBubble(event, root, type, onFinalize) {
    let finalized = false;
    let stoppedAt = null;
    const cleanups = [];
    const cleanup = () => {
      for (const remove of cleanups.splice(0)) {
        remove();
      }
    };
    const finalize = () => {
      if (finalized) {
        return;
      }
      finalized = true;
      cleanup();
      if (globalThis.navigation !== this || event.defaultPrevented) {
        return;
      }
      onFinalize();
    };

    const rawPath = typeof event.composedPath === 'function' ? event.composedPath() : [];
    const nodes = rawPath.length > 0 ? rawPath : (root ? [root] : []);
    if (root && !nodes.includes(root)) {
      nodes.push(root);
    }

    for (const node of nodes) {
      if (!node || typeof node.addEventListener !== 'function') {
        continue;
      }
      const isRoot = node === root;
      const listener = () => {
        if (isRoot || stoppedAt === node) {
          finalize();
        }
      };
      node.addEventListener(type, listener, { once: true });
      cleanups.push(() => node.removeEventListener(type, listener));
    }

    const origStopProp = event.stopPropagation;
    const origStopImm = event.stopImmediatePropagation;
    event.stopPropagation = function() {
      stoppedAt = this.currentTarget;
      return origStopProp.call(this);
    };
    event.stopImmediatePropagation = function() {
      const result = origStopImm.call(this);
      finalize();
      return result;
    };

    // detach unreached sentinels in the next macrotask — microtasks run between listeners on trusted clicks
    setTimeout(cleanup, 0);
  }

  #onDocumentClickCapture(event) {
    if (globalThis.navigation !== this) {
      return;
    }
    this.#attachShadowSubmitListeners(event);
    if (
      event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey
      || event.altKey
    ) {
      return;
    }
    const link = findInComposedPath(event, 'a[href], area[href]');
    if (!link || link.isContentEditable) {
      return;
    }
    const target = link.getAttribute('target') || getBaseTarget();
    if (target && target !== '_self' && target !== globalThis.window?.name) {
      return;
    }
    const rawHref = getLinkHref(link);
    if (rawHref === null || rawHref === undefined) {
      return;
    }
    let parsed;
    try {
      parsed = new URL(rawHref, resolveBaseUrl(this.currentEntry.url));
    }
    catch {
      return;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:' && parsed.protocol !== 'file:') {
      return;
    }
    const resolved = parsed.href;

    const eventRoot = globalThis.window ?? globalThis.document;
    this.#scheduleAfterBubble(event, eventRoot, 'click', () => {
      const navigationType = resolved === this.currentEntry.url ? 'replace' : 'push';
      this.#runNavigation({
        navigationType,
        url: resolved,
        state: undefined,
        info: undefined,
        userInitiated: Boolean(event.isTrusted),
        cancelable: true,
        sourceElement: link,
        downloadRequest: link.hasAttribute('download') ? (link.getAttribute('download') ?? '') : null,
        formData: null,
        domEvent: event,
      });
    });
  }

  #onRootSubmitCapture(event, root) {
    if (globalThis.navigation !== this || event.defaultPrevented) {
      return;
    }
    const form = findInComposedPath(event, 'form');
    if (!form) {
      return;
    }

    this.#scheduleAfterBubble(event, root, 'submit', () => {
      const submitter = event.submitter ?? null;
      const method = (
        submitter?.getAttribute?.('formmethod') || form.getAttribute('method') || 'get'
      ).toLowerCase();
      if (method !== 'get' && method !== 'post') {
        return;
      }
      const target = submitter?.getAttribute?.('formtarget') || form.getAttribute('target') || getBaseTarget();
      if (target && target !== '_self' && target !== globalThis.window?.name) {
        return;
      }
      const action = submitter?.getAttribute?.('formaction') || form.getAttribute('action') || this.currentEntry.url;
      let destination;
      try {
        destination = new URL(action, resolveBaseUrl(this.currentEntry.url));
      }
      catch {
        return;
      }
      if (destination.protocol !== 'http:' && destination.protocol !== 'https:' && destination.protocol !== 'file:') {
        return;
      }

      let formData = null;
      const FormDataCtor = globalThis.FormData;
      if (FormDataCtor) {
        const data = submitter ? new FormDataCtor(form, submitter) : new FormDataCtor(form);
        if (method === 'get') {
          const params = new URLSearchParams();
          for (const [key, value] of data) {
            if (typeof value === 'string') {
              params.append(key, value);
            }
            else if (value && typeof value.name === 'string') {
              params.append(key, value.name);
            }
          }
          destination.search = params.toString();
        }
        else {
          formData = data;
        }
      }

      const url = destination.href;
      this.#runNavigation({
        navigationType: method === 'get' && url === this.currentEntry.url ? 'replace' : 'push',
        url,
        state: undefined,
        info: undefined,
        userInitiated: Boolean(event.isTrusted),
        cancelable: true,
        sourceElement: submitter ?? form,
        downloadRequest: null,
        formData,
        domEvent: event,
      });
    });
  }
}

export const createNavigationPolyfill = (options) => new PolyfillNavigation(options);

export const installNavigationPolyfill = (options = {}) => {
  if (globalThis.navigation && !options.force) {
    return globalThis.navigation;
  }
  return new PolyfillNavigation({ ...options, install: true });
};
