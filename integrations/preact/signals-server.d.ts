import type { ServerPage } from 'nav-router/server';
import type { ComponentChildren } from 'preact';

import type { SignalsRouter } from './signals.js';

export { withRouter } from 'nav-router/server';
export type { ServerPage };

/**
 * Options for `renderPage()`.
 *
 * @see {@link https://navrouter.dev/api/preact/#renderpage renderPage}
 */
export interface RenderPageOptions<AppRouter extends SignalsRouter<any> = SignalsRouter<any>> {
  /**
   * The whole app around a `RouterView`, for an app that has its own Preact root. Called with the
   * router of this request, and again when a page throws and its error view is rendered. Leave it
   * out for an app that renders into `mount`.
   *
   * @example
   * ```tsx
   * await renderPage(request.url, createApp, { shell: (app) => <Shell app={app} /> });
   * ```
   */
  shell?: (router: AppRouter) => ComponentChildren;
}

/**
 * Renders the page at `url` to HTML on a server, with a router of its own for each request. The
 * router is stopped once the page is rendered, and the browser takes the page over with
 * `hydrate(app, { data })`.
 *
 * @param url - The request's URL, or its path
 * @param createApp - Makes the router for this request. It may be async
 * @param options - `shell`, for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * const { status, location, title, html, data } = await renderPage(request.url, () => createApp({ user }));
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#renderpage renderPage}
 */
export function renderPage<AppRouter extends SignalsRouter<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: RenderPageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;
