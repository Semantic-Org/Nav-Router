import type { ServerPage } from 'nav-router/server';
import type { App } from 'vue';
import type { VueRouter } from './index.js';

export * from 'nav-router/server';

/**
 * Options for `renderPage()`.
 *
 * @see {@link https://navrouter.dev/api/vue/#renderpage renderPage}
 */
export interface RenderPageOptions<AppRouter extends VueRouter<any> = VueRouter<any>> {
  /**
   * Makes the Vue app around the page, with a `RouterView` in it, where the app is yours. Called with
   * the router of this request, and again when a page throws and its error view is rendered. Left out,
   * the page is the whole app, as with `mount`.
   */
  shell?: (router: AppRouter) => App | Promise<App>;
}

/**
 * Renders the page at `url` to HTML on a server, with its layouts, its slots and its data. The router
 * is made for this request alone and stopped once the page is rendered, and the helpers called while
 * it renders read that router.
 *
 * @param url - The address that was asked for: a path or a whole URL
 * @param createRouter - Makes the router. It has to be a new one each time
 * @param options - `shell`, for a page inside a Vue app of your own
 *
 * @example
 * ```ts
 * const { status, location, title, html, data } = await renderPage(request.url, () => createAppRouter(user));
 * ```
 *
 * @see {@link https://navrouter.dev/api/vue/#renderpage renderPage}
 */
export function renderPage<AppRouter extends VueRouter<any>>(
  url: string | URL,
  createRouter: () => AppRouter | Promise<AppRouter>,
  options?: RenderPageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;
