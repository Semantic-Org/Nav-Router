import type { HydrateOptions as RouterHydrateOptions } from 'nav-router/hydrate';
import type { ComponentChildren } from 'preact';

import type { SignalsRouter } from './signals.js';

/**
 * Options for `hydrate()`.
 *
 * @see {@link https://navrouter.dev/api/preact/#hydrate hydrate}
 */
export interface HydrateOptions<AppRouter extends SignalsRouter<any> = SignalsRouter<any>>
  extends Omit<RouterHydrateOptions, 'mount'>
{
  /**
   * Renders the Preact app around the page, with a `RouterView` in it: the function given to
   * `renderPage()`. The app is mounted at the router's `mount`, and unmounted when the router stops.
   */
  shell?: (router: AppRouter) => ComponentChildren;
}

/**
 * Starts a reactive Preact Signals router on a page the server rendered with `renderPage()`.
 * Preact takes the HTML over as it is, and the `data` functions that ran on the server do not run
 * again. Use it in place of `start()`.
 *
 * @param router - The app's router, made in the browser with the same routes
 * @param options - `data` from the server, and `shell` for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * await hydrate(createAppRouter(), { data });
 *
 * // an app that has its own Preact root
 * await hydrate(createAppRouter(), { data, shell: (app) => <Shell app={app} /> });
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#hydrate hydrate}
 */
export function hydrate<AppRouter extends SignalsRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions<AppRouter>,
): Promise<AppRouter>;
