import type { ServerPage } from 'nav-router/server';
import type { Component } from 'svelte';

import type { SvelteRouter } from './index.js';

export { withRouter } from 'nav-router/server';

/**
 * The server-rendered result of resolving and rendering a Svelte 5 router page, including any
 * `<svelte:head>` markup alongside `html` and `data`.
 *
 * @see {@link https://navrouter.dev/api/svelte/#renderpage renderPage}
 */
export interface SvelteServerPage<AppRouter extends SvelteRouter<any> = SvelteRouter<any>>
  extends ServerPage<AppRouter> {
  /** Markup rendered inside `<svelte:head>` blocks, or `''` on redirect or when unused. */
  head: string;
}

/**
 * Options for server-rendering a Svelte 5 app around `<RouterView {router} />`.
 *
 * @see {@link https://navrouter.dev/api/svelte/#renderpage renderPage}
 */
export interface SvelteRenderOptions<AppRouter extends SvelteRouter<any> = SvelteRouter<any>> {
  /**
   * Optional outer Svelte component containing `<RouterView {router} />` (for providers or shared
   * headers). Receives `{ router, ...props }` as its props.
   */
  shell?: Component<any, any, any>;
  /** Extra props for `shell`, or a function receiving the per-request router and returning its props. */
  props?: Record<string, any> | ((router: AppRouter) => Record<string, any>);
}

/**
 * Resolves `url` against a per-request `SvelteRouter` inside an `AsyncLocalStorage` scope and
 * renders the active page with `svelte/server`, returning `{ status, location, title, html, head, data, router }`.
 *
 * Always pass a factory that creates a fresh router per request so concurrent requests never share
 * state. Escape `</script>` (for example `.replace(/</g, '\\u003c')`) before embedding `data` as JSON in HTML.
 *
 * @param url - Request URL or path to render
 * @param createApp - Per-request factory returning a fresh `SvelteRouter`
 * @param options - Optional `shell` component containing `<RouterView {router} />` and its `props`
 *
 * @example
 * ```ts
 * import { renderPage } from '@nav-router/svelte/server';
 * import { createApp } from './router';
 *
 * const { status, location, title, html, head, data } = await renderPage(
 *   request.url,
 *   () => createApp(requestUser),
 * );
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#renderpage renderPage}
 */
export function renderPage<AppRouter extends SvelteRouter<any> = SvelteRouter<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: SvelteRenderOptions<AppRouter>,
): Promise<SvelteServerPage<AppRouter>>;
