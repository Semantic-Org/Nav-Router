import { IS_NAVIGATOR } from './internal-helpers/identity.js';
import type { NavigationResult, Router } from './router.js';

/**
 * The router's connection to the browser: `window.navigation` as plain fields and verbs, with
 * each of its moments handed to the router by name. Every router has its own, as
 * `router.navigator`, and an app calls the router's methods and not these.
 *
 * @see {@link https://navrouter.dev/api/navigator/ Navigator Documentation}
 */
export class Navigator {
  /** @internal */
  readonly [IS_NAVIGATOR]: true;

  /**
   * Creates the navigator for a router. The router makes its own.
   *
   * @param router - The router it hands each navigation to
   *
   * @see {@link https://navrouter.dev/api/navigator/#createnavigator createNavigator}
   */
  constructor(router: Router<any>);

  /** The router it belongs to. */
  router: Router<any>;
  /** `true` while it is listening to `window.navigation`. */
  attached: boolean;
  /** The browser's current history entry. */
  entry: unknown;
  /** Every history entry of this session. */
  entries: unknown[];
  /** How the document was opened. */
  activation: unknown;
  /** The navigation being intercepted, or `null` when there is none. */
  transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;
  /** Whether the previous history entry is in this document and matches a route of the router. */
  readonly canGoBack: boolean;
  /** Whether there is a history entry to go forward to. */
  readonly canGoForward: boolean;

  /**
   * Starts listening to `window.navigation`. `router.start()` calls it. It is an extension point:
   * a plugin that listens for events on links wraps it, and `detach()` with it.
   *
   * @see {@link https://navrouter.dev/api/navigator/#attach attach}
   */
  attach(): void;
  /**
   * Stops listening. `router.stop()` calls it.
   *
   * @see {@link https://navrouter.dev/api/navigator/#detach detach}
   */
  detach(): void;
  /**
   * Navigates to a URL that is already built, as `router.href()` builds one.
   *
   * @param url - The URL or path to go to
   * @param options - History, state, and whether scroll and focus are reset
   *
   * @see {@link https://navrouter.dev/api/navigator/#navigate navigate}
   */
  navigate(url: string, options?: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace'; resetScroll?: boolean; resetFocus?: boolean }): NavigationResult;
  /**
   * Reloads the current URL in the same document, keeping scroll and focus.
   *
   * @param options - State to keep on the history entry, and a value for `NavigateEvent.info`
   *
   * @see {@link https://navrouter.dev/api/navigator/#reload reload}
   */
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  /**
   * Goes back one history entry when `canGoBack` is `true`, and navigates to `fallbackUrl` when it is not.
   *
   * @param fallbackUrl - The URL to go to in place of going back. The base path when left out
   *
   * @see {@link https://navrouter.dev/api/navigator/#back back}
   */
  back(fallbackUrl?: string): NavigationResult;
  /**
   * Goes forward one history entry, when `canGoForward` is `true`.
   *
   * @see {@link https://navrouter.dev/api/navigator/#forward forward}
   */
  forward(): NavigationResult;
  /**
   * Goes to a history entry of this session by its key.
   *
   * @param key - The `key` of an entry in `entries`
   * @param options - A value for `NavigateEvent.info`
   *
   * @see {@link https://navrouter.dev/api/navigator/#traverseto traverseTo}
   */
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}

/**
 * Creates the navigator for a router. Every router makes its own, as `router.navigator`.
 *
 * @param router - The router it hands each navigation to
 *
 * @see {@link https://navrouter.dev/api/navigator/#createnavigator createNavigator}
 */
export function createNavigator(router: Router<any>): Navigator;
