import type { Router } from './router.js';

/**
 * Options for `hydrate()`.
 *
 * @see {@link https://navrouter.dev/api/router/#start start}
 */
export interface HydrateOptions {
  /** Server-resolved route data keyed by `route.id`, used in place of re-running `data()` on the initial page. */
  data?: Record<string, any>;
  /** Optional initial URL override. */
  url?: string | URL;
  /** Pass `false` when a framework `<RouterView>` renders the hydrated tree instead of `mount`. */
  mount?: false;
}

/**
 * Adopts server-rendered HTML and preloaded route `data` without re-running `data()` or showing
 * a loading view on the initial page, then begins intercepting client navigation.
 *
 * @param router - The router instance to hydrate and start
 * @param options - Preloaded `data` keyed by `route.id`, optional `url`, and `mount: false` for `RouterView`
 *
 * @see {@link https://navrouter.dev/api/router/#start start}
 */
export function hydrate<AppRouter extends Router<any>>(
  router: AppRouter,
  options?: HydrateOptions,
): Promise<AppRouter>;
