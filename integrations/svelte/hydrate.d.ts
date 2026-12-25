import type { HydrateOptions } from 'nav-router/hydrate';

import type { SvelteRouter } from './index.js';

export type { HydrateOptions } from 'nav-router/hydrate';

/**
 * Adopts server-rendered HTML and preloaded route `data` without re-running `data()` or flashing a
 * loading view on the initial page, then begins intercepting client navigation.
 *
 * When the router owns `mount`, mounts with Svelte's `hydrate()` (falling back to `mount()` if the
 * element is empty or the browser resolved a different route set). When using `<RouterView {router} />`,
 * pass `{ data, mount: false }` before calling Svelte's `hydrate(App, { target })`.
 *
 * @param router - The `SvelteRouter` instance to hydrate and start
 * @param options - Preloaded `data` keyed by `route.id`, optional `url`, and `mount: false` for `RouterView`
 *
 * @example
 * ```ts
 * import { hydrate } from '@nav-router/svelte/hydrate';
 * import { createApp } from './router';
 *
 * const app = createApp();
 * await hydrate(app, { data: window.__NAV_DATA__ });
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#hydrate hydrate}
 */
export function hydrate<AppRouter extends SvelteRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions,
): Promise<AppRouter>;
