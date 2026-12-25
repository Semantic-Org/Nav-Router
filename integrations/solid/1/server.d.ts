import type { ServerPage } from 'nav-router/server';
import type { JSX } from 'solid-js';
import type { SolidRouter } from '../1.js';

export { withRouter } from 'nav-router/server';
export type { ServerPage };

/**
 * What `renderPage()` answers with: the page, and what belongs in the document's `<head>`.
 *
 * @see {@link https://navrouter.dev/api/solid/#renderpage renderPage}
 */
export interface SolidServerPage<AppRouter extends SolidRouter<any> = SolidRouter<any>> extends ServerPage<AppRouter> {
  /**
   * Solid's hydration script. It goes in the document's `<head>`, before the page. `''` on a redirect.
   */
  head: string;
}

/**
 * Options for `renderPage()`.
 *
 * @see {@link https://navrouter.dev/api/solid/#renderpage renderPage}
 */
export interface RenderPageOptions<AppRouter extends SolidRouter<any> = SolidRouter<any>> {
  /**
   * The whole app around a `RouterView`, for an app that has its own Solid root. It is given the
   * request's router. Leave it out for an app that renders into `mount`.
   *
   * @example
   * ```tsx
   * await renderPage(request.url, createApp, { shell: (app) => <Shell app={app} /> });
   * ```
   */
  shell?: (router: AppRouter) => JSX.Element;
}

/**
 * Renders the page at a URL to HTML on a server, with a router of its own for each request. It needs
 * `solid-js` 1.9.16 or later, and throws on an older one. It waits
 * for what a `<Suspense>` on the page waits for. The browser takes the page over with `hydrate(app, { data })`.
 *
 * @param url - The request's URL, or its path
 * @param createApp - Makes the router for this request. It may be async
 * @param options - `shell`, for an app with a `RouterView`
 *
 * @example
 * ```ts
 * import { renderPage } from '@nav-router/solid/1/server';
 *
 * const { status, location, title, head, html, data } = await renderPage(request.url, () => createApp({ user }));
 * ```
 *
 * @see {@link https://navrouter.dev/api/solid/#renderpage renderPage}
 */
export function renderPage<AppRouter extends SolidRouter<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: RenderPageOptions<AppRouter>,
): Promise<SolidServerPage<AppRouter>>;
