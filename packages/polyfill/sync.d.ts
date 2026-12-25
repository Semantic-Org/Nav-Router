/**
 * Synchronous Navigation API polyfill entry for jsdom, happy-dom, Node tests, and bundlers that
 * disallow top-level `await`. Importing this module installs `globalThis.navigation` immediately
 * when missing, and exports helpers for isolated per-test instances.
 *
 * @see {@link https://navrouter.dev/guides/installation/ Installation}
 */

/** Options for creating or installing a Navigation API polyfill instance. */
export interface NavigationPolyfillOptions {
  /** Initial absolute or relative URL for the first history entry. */
  url?: string | URL;
  /** Default origin when `globalThis.location` is absent or `about:blank`. */
  origin?: string;
  /** Initial entry state returned by `currentEntry.getState()`. */
  state?: unknown;
  /** Whether to install onto `globalThis.navigation` during construction. Defaults to `true`. */
  install?: boolean;
  /** Whether to intercept light and open Shadow DOM `<a>`, `<area>`, and `<form>` interactions. Defaults to `true`. */
  interceptClicks?: boolean;
  /** Whether to synchronize with `window.history` and listen to `popstate` / `hashchange`. Defaults to `true`. */
  useHistory?: boolean;
  /** Maximum number of entry descriptors persisted in `history.state`. Defaults to `50`. */
  limit?: number;
  /** Replace an existing `globalThis.navigation` when calling `installNavigationPolyfill()`. Defaults to `false`. */
  force?: boolean;
}

/** Record of an unintercepted navigation that would trigger a full document load. */
export interface DocumentLoadRecord {
  /** Resolved destination URL. */
  url: string;
  /** Navigation kind that initiated the load. */
  navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  /** Download filename attribute value when triggered by `<a download>`, or `null`. */
  downloadRequest: string | null;
  /** Anchor, area, form, or submitter element that triggered the navigation, or `null`. */
  sourceElement: Element | null;
  /** Submitted `FormData` for POST forms, or `null`. */
  formData: FormData | null;
}

/** Result promises returned by `navigate()`, `reload()`, `back()`, `forward()`, and `traverseTo()`. */
export interface PolyfillNavigationResult {
  /** Resolves with the destination history entry once precommit handlers finish and the URL commits. */
  committed: Promise<PolyfillHistoryEntry>;
  /** Resolves with the destination history entry once all intercept handlers finish. */
  finished: Promise<PolyfillHistoryEntry>;
}

/** Polyfilled `NavigationHistoryEntry` carrying an immutable `id`, stable `key`, `url`, `index`, and cloned state. */
export declare class PolyfillHistoryEntry {
  /** Unique identifier regenerated on each push, replace, or reload. */
  readonly id: string;
  /** Stable slot key preserved across `replace` and `reload`. */
  readonly key: string;
  /** Absolute URL of this history entry. */
  readonly url: string;
  /** Whether this entry belongs to the current document. */
  readonly sameDocument: boolean;
  /** Zero-based position in `navigation.entries()`, or `-1` once disposed. */
  readonly index: number;
  /** Optional handler invoked when this entry is discarded by a push or replace. */
  ondispose: ((event: Event) => void) | null;
  /** Returns a structured clone of this entry's state. */
  getState(): unknown;
  /** Registers an event listener on this history entry. */
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  /** Removes a previously registered event listener on this history entry. */
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void;
  /** Dispatches an event to listeners registered on this history entry. */
  dispatchEvent(event: Event): boolean;
}

/** History-backed Navigation API polyfill implementing the surface used by `nav-router`. */
export declare class PolyfillNavigation {
  /** Default configuration for new polyfill instances. */
  static defaults: {
    origin: string;
    install: boolean;
    interceptClicks: boolean;
    useHistory: boolean;
    limit: number;
  };
  /** Initial activation record for the document. */
  readonly activation: {
    entry: PolyfillHistoryEntry;
    from: PolyfillHistoryEntry | null;
    navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  };
  /** In-flight intercepted transition, or `null` when idle. */
  transition: {
    navigationType: 'push' | 'replace' | 'reload' | 'traverse';
    from: PolyfillHistoryEntry;
    finished: Promise<PolyfillHistoryEntry>;
  } | null;
  /** Unintercepted navigations recorded for assertions in tests. */
  readonly documentLoads: DocumentLoadRecord[];
  /** Currently active history entry. */
  readonly currentEntry: PolyfillHistoryEntry | null;
  /** Whether `back()` can traverse to an earlier entry. */
  readonly canGoBack: boolean;
  /** Whether `forward()` can traverse to a later entry. */
  readonly canGoForward: boolean;
  /** Event handler property for `navigate`. */
  onnavigate: ((event: Event) => void) | null;
  /** Event handler property for `currententrychange`. */
  oncurrententrychange: ((event: Event) => void) | null;
  /** Event handler property for `navigatesuccess`. */
  onnavigatesuccess: ((event: Event) => void) | null;
  /** Event handler property for `navigateerror`. */
  onnavigateerror: ((event: Event) => void) | null;

  /**
   * Creates a new Navigation API polyfill instance.
   * @param options - Initial URL string, `URL`, or options object.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  constructor(options?: string | URL | NavigationPolyfillOptions);

  /** Returns a shallow copy of the current session history entries. */
  entries(): PolyfillHistoryEntry[];
  /**
   * Navigates to a URL, firing a `navigate` event that listeners may intercept.
   * @param url - Absolute or relative destination URL.
   * @param options - State, transient `info`, and history mode (`'auto' | 'push' | 'replace'`).
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  navigate(
    url: string | URL,
    options?: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace' },
  ): PolyfillNavigationResult;
  /**
   * Reloads the current entry, firing a `reload` `navigate` event.
   * @param options - Optional replacement state and transient `info`.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  reload(options?: { state?: unknown; info?: unknown }): PolyfillNavigationResult;
  /**
   * Traverses one entry back, rejecting with `InvalidStateError` at index `0`.
   * @param options - Optional transient `info` and `cancelable` flag.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  back(options?: { info?: unknown; cancelable?: boolean }): PolyfillNavigationResult;
  /**
   * Traverses one entry forward, rejecting with `InvalidStateError` at the last entry.
   * @param options - Optional transient `info` and `cancelable` flag.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  forward(options?: { info?: unknown; cancelable?: boolean }): PolyfillNavigationResult;
  /**
   * Traverses to the history entry matching `key`, rejecting with `InvalidStateError` if absent.
   * @param key - Target `NavigationHistoryEntry.key`.
   * @param options - Optional transient `info` and `cancelable` flag.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  traverseTo(key: string, options?: { info?: unknown; cancelable?: boolean }): PolyfillNavigationResult;
  /**
   * Replaces the current entry's state without navigating and fires `currententrychange`.
   * @param options - Object holding the new structured-cloneable `state`.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  updateCurrentEntry(options?: { state?: unknown }): void;
  /**
   * Installs this instance onto `globalThis.navigation` and attaches DOM and History listeners.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  install(): this;
  /**
   * Restores the previous `globalThis.navigation` descriptor and removes all listeners.
   * @see {@link https://navrouter.dev/guides/installation/ Installation}
   */
  dispose(): void;
  /** Disposes the polyfill when used with an explicit `using` declaration. */
  [Symbol.dispose](): void;
  /** Registers an event listener on this navigation object. */
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject | null,
    options?: boolean | AddEventListenerOptions,
  ): void;
  /** Removes a previously registered event listener. */
  removeEventListener(type: string, listener: EventListenerOrEventListenerObject | null): void;
  /** Dispatches an event to registered listeners. */
  dispatchEvent(event: Event): boolean;
}

/**
 * Creates a Navigation API polyfill instance, installing onto `globalThis.navigation` by default.
 * Useful for per-test isolation in `jsdom`, `happy-dom`, and Node unit tests.
 * @param options - Initial URL string, `URL`, or polyfill options.
 * @see {@link https://navrouter.dev/guides/installation/ Installation}
 * @example
 * ```js
 * import { createNavigationPolyfill } from '@nav-router/polyfill/sync';
 *
 * const nav = createNavigationPolyfill('http://localhost/posts');
 * // ... run router tests ...
 * nav.dispose();
 * ```
 */
export declare function createNavigationPolyfill(
  options?: string | URL | NavigationPolyfillOptions,
): PolyfillNavigation;

/**
 * Installs a Navigation API polyfill onto `globalThis.navigation` if missing (or when `{ force: true }`).
 * Returns the existing native `globalThis.navigation` untouched when already present.
 * @param options - Optional polyfill configuration.
 * @see {@link https://navrouter.dev/guides/installation/ Installation}
 */
export declare function installNavigationPolyfill(
  options?: NavigationPolyfillOptions,
): PolyfillNavigation | typeof globalThis.navigation;
