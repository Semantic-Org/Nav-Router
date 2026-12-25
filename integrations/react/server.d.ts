import type { ServerPage } from 'nav-router/server';
import type { ReactNode } from 'react';
import type { ReactRouter } from './index.js';

export { withRouter } from 'nav-router/server';
export type { ServerPage };

/**
 * Options for `renderPage()`.
 *
 * @see {@link https://navrouter.dev/api/react/#renderpage renderPage}
 */
export interface RenderPageOptions<AppRouter extends ReactRouter<any> = ReactRouter<any>> {
  /**
   * The whole app around a `RouterView`, for an app that has its own React root. It is given the
   * request's router. Leave it out for an app that renders into `mount`.
   *
   * @example
   * ```tsx
   * await renderPage(request.url, createApp, { shell: (app) => <Shell app={app} /> });
   * ```
   */
  shell?: (router: AppRouter) => ReactNode;
  /** React's prefix for the ids of `useId`. Give `hydrate()` the same one. */
  identifierPrefix?: string;
}

/**
 * Renders the page at a URL to HTML on a server, with a router of its own for each request. The
 * browser takes the page over with `hydrate(app, { data })`.
 *
 * @param url - The request's URL, or its path
 * @param createApp - Makes the router for this request. It may be async
 * @param options - `shell`, for an app with a `RouterView`, and React's `identifierPrefix`
 *
 * @example
 * ```tsx
 * const page = await renderPage(request.url, () => createApp({ user }));
 * // { status: 200, location: null, title: 'Ada', html: '<main>...</main>', data: { member: { ... } } }
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#renderpage renderPage}
 */
export function renderPage<AppRouter extends ReactRouter<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: RenderPageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;
