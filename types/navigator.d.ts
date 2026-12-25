import { IS_NAVIGATOR } from './internal-helpers/identity.js';
import type { NavigationResult, Router } from './router.js';

/**
 * The platform seam: `window.navigation` as plain fields and verbs, with each of its moments
 * handed to the router by name.
 *
 * @see {@link https://navrouter.dev/api/navigator/ Navigator Documentation}
 */
export class Navigator {
  /** @internal */
  readonly [IS_NAVIGATOR]: true;

  constructor(router: Router<any>);

  router: Router<any>;
  attached: boolean;
  entry: unknown;
  entries: unknown[];
  activation: unknown;
  transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;

  attach(): void;
  detach(): void;
  navigate(url: string, options?: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace'; resetScroll?: boolean; resetFocus?: boolean }): NavigationResult;
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  back(fallbackUrl?: string): NavigationResult;
  forward(): NavigationResult;
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}

/** Creates the navigator for a router. */
export function createNavigator(router: Router<any>): Navigator;
