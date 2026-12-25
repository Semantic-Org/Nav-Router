import type { ServerPage } from 'nav-router/server';
import type { AssetManifest, AssetResolver, AssetResolverFn, JSX } from '@solidjs/web';
import type { SolidRouter } from './index.js';

export { withRouter } from 'nav-router/server';
export type { ServerPage };

/**
 * What `renderPage()` answers with: the page, and what belongs in the document's `<head>`.
 *
 * @see {@link https://navrouter.dev/api/solid/#renderpage renderPage}
 */
export interface SolidServerPage<AppRouter extends SolidRouter<any> = SolidRouter<any>> extends ServerPage<AppRouter> {
  /**
   * Solid's hydration script, and the tags the page wrote with `useHead()`. It goes in the document's
   * `<head>`, before the page. `''` on a redirect.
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
  /**
   * Solid's asset manifest, for a page with a `lazy()` of Solid's own in it. In a Vite build it is
   * `import manifest from 'virtual:solid-manifest'`. The router's `lazy()` needs none.
   */
  manifest?: AssetManifest | AssetResolver | AssetResolverFn;
}

/**
 * Renders the page at a URL to HTML on a server, with a router of its own for each request. It waits
 * for what a `<Loading>` on the page waits for. The browser takes the page over with `hydrate(app, { data })`.
 *
 * @param url - The request's URL, or its path
 * @param createApp - Makes the router for this request. It may be async
 * @param options - `shell`, for an app with a `RouterView`
 *
 * @example
 * ```ts
 * import { renderPage } from '@nav-router/solid/server';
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
