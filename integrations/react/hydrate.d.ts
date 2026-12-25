import type { HydrateOptions } from 'nav-router/hydrate';
import type { ReactRouter } from './index.js';

export type { HydrateOptions };

/**
 * Starts a router on a page the server rendered with `renderPage()`. React takes the HTML over as
 * it is, and the `data` functions that ran on the server don't run again. Use it in place of
 * `start()`.
 *
 * @param router - The app's router, made in the browser with the same routes
 * @param options - `data` from the server, and `mount: false` for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * await hydrate(app, { data });
 *
 * // an app that has its own React root
 * await hydrate(app, { data, mount: false });
 * hydrateRoot(element, <App router={app} />);
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#hydrate hydrate}
 */
export function hydrate<AppRouter extends ReactRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions,
): Promise<AppRouter>;
