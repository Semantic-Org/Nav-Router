import type { HydrateOptions as RouterHydrateOptions } from 'nav-router/hydrate';
import type { App } from 'vue';
import type { VueRouter } from './index.js';

/**
 * Options for `hydrate()`.
 *
 * @see {@link https://navrouter.dev/api/vue/#hydrate hydrate}
 */
export interface HydrateOptions<AppRouter extends VueRouter<any> = VueRouter<any>>
  extends Omit<RouterHydrateOptions, 'mount'>
{
  /**
   * Makes the Vue app around the page, with a `RouterView` in it: the function given to `renderPage()`.
   * The app is mounted at the router's `mount`, and unmounted when the router stops.
   */
  shell?: (router: AppRouter) => App | Promise<App>;
}

/**
 * Starts the router on a page that `renderPage()` made, in place of `start()`. Vue takes over the HTML
 * that is there, and `data()` isn't called again for the routes in `data`.
 *
 * @param router - The router, made as on the server
 * @param options - `data` from the server, and `shell` for a page inside a Vue app of your own
 *
 * @example
 * ```ts
 * const shell = (router: typeof app) => createSSRApp(Shell, { router }).use(createPinia());
 * await hydrate(createAppRouter(), { data, shell });
 * ```
 *
 * @see {@link https://navrouter.dev/api/vue/#hydrate hydrate}
 */
export function hydrate<AppRouter extends VueRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions<AppRouter>,
): Promise<AppRouter>;
