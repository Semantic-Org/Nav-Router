import type { HydrateOptions as RouterHydrateOptions } from 'nav-router/hydrate';
import type { Component } from 'svelte';

import type { SvelteRouter } from './index.js';

/**
 * Options for hydrating a Svelte 5 router, optionally wrapped in an outer shell component
 * containing `<RouterView {router} />`.
 *
 * @see {@link https://navrouter.dev/api/svelte/#hydrate hydrate}
 */
export interface HydrateOptions<AppRouter extends SvelteRouter<any> = SvelteRouter<any>>
  extends Omit<RouterHydrateOptions, 'mount'>
{
  /**
   * Optional outer Svelte component containing `<RouterView {router} />` (the same `shell` passed
   * to `renderPage()`). Mounted at the router's `mount` element and unmounted when `router.stop()` runs.
   */
  shell?: Component<any, any, any>;
  /** Extra props for `shell`, or a function receiving the router and returning its props. */
  props?: Record<string, any> | ((router: AppRouter) => Record<string, any>);
}

/**
 * Adopts server-rendered HTML and preloaded route `data` without re-running `data()` or flashing a
 * loading view on the initial page, then begins intercepting client navigation.
 *
 * Uses Svelte's `hydrate()` when the mount holds the server page for the same routes, and clears
 * and mounts fresh with Svelte's `mount()` if the element is empty or the browser resolved a
 * different page. Pass `{ data, shell }` to hydrate an outer component containing `<RouterView {router} />`.
 *
 * @param router - The `SvelteRouter` instance to hydrate and start
 * @param options - Preloaded `data` keyed by `route.id`, optional `url`, and optional `shell` / `props`
 *
 * @example
 * ```ts
 * import { hydrate } from '@nav-router/svelte/hydrate';
 * import App from './App.svelte';
 * import { createApp } from './router';
 *
 * const app = createApp();
 * await hydrate(app, { data: window.__NAV_DATA__, shell: App });
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#hydrate hydrate}
 */
export function hydrate<AppRouter extends SvelteRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions<AppRouter>,
): Promise<AppRouter>;
