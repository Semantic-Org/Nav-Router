import type { HydrateOptions, Router } from '../router.js';

/**
 * Adopts server-rendered HTML and preloaded route `data` without re-running `data()` or showing
 * a loading view on the initial page, then begins intercepting client navigation.
 *
 * Kept as a standalone helper rather than a `Router` method so client-only apps do not bundle
 * hydration code. Framework packages re-export their own `hydrate()` with the same signature.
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
