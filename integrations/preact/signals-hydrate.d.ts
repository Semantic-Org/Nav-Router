import type { HydrateOptions } from 'nav-router/hydrate';

import type { SignalsRouter } from './signals.js';

export type { HydrateOptions };

/**
 * Starts a reactive Preact Signals router on a page the server rendered with `renderPage()`.
 * Preact takes the HTML over as it is, and the `data` functions that ran on the server do not run
 * again. Use it in place of `start()`.
 *
 * @param router - The app's router, made in the browser with the same routes
 * @param options - `data` from the server, and `mount: false` for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * await hydrate(app, { data });
 *
 * // an app that has its own Preact root
 * await hydrate(app, { data, mount: false });
 * preactHydrate(<App router={app} />, element);
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#hydrate hydrate}
 */
export function hydrate<AppRouter extends SignalsRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions,
): Promise<AppRouter>;
