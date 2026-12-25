import type { HydrateOptions as RouterHydrateOptions } from 'nav-router/hydrate';
import type { JSX } from '@solidjs/web';
import type { SolidRouter } from './index.js';

/**
 * Options for `hydrate()`.
 *
 * @see {@link https://navrouter.dev/api/solid/#hydrate hydrate}
 */
export interface HydrateOptions<AppRouter extends SolidRouter<any> = SolidRouter<any>>
  extends Omit<RouterHydrateOptions, 'mount'>
{
  /**
   * The whole app around a `RouterView`, the same function `renderPage()` was given. It goes in the
   * router's `mount`, and `stop()` takes it away. Leave it out for an app without a `RouterView`.
   *
   * @example
   * ```tsx
   * await hydrate(app, { data, shell: (app) => <Shell app={app} /> });
   * ```
   */
  shell?: (router: AppRouter) => JSX.Element;
}

/**
 * Starts a router on a page the server rendered with `renderPage()`. Solid takes the HTML over as it
 * is, and the `data` functions that ran on the server don't run again. Use it in place of `start()`.
 *
 * @param router - The app's router, made in the browser with the same routes
 * @param options - `data` from the server, and `shell` for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * import { hydrate } from '@nav-router/solid/hydrate';
 *
 * await hydrate(app, { data });
 *
 * // an app around a RouterView
 * await hydrate(app, { data, shell: (app) => <Shell app={app} /> });
 * ```
 *
 * @see {@link https://navrouter.dev/api/solid/#hydrate hydrate}
 */
export function hydrate<AppRouter extends SolidRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions<AppRouter>,
): Promise<AppRouter>;
