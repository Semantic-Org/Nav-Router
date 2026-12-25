import type { HydrateOptions as RouterHydrateOptions } from 'nav-router/hydrate';
import type { ReactNode } from 'react';
import type { HydrationOptions } from 'react-dom/client';
import type { ReactRouter } from './index.js';

/**
 * Options for `hydrate()`. Those of React's own `hydrateRoot`, such as `onRecoverableError` and
 * `identifierPrefix`, go to the root it makes.
 *
 * @see {@link https://navrouter.dev/api/react/#hydrate hydrate}
 */
export interface HydrateOptions<AppRouter extends ReactRouter<any> = ReactRouter<any>>
  extends Omit<RouterHydrateOptions, 'mount'>, HydrationOptions
{
  /**
   * The whole app around a `RouterView`: the function given to `renderPage()`. It is mounted at the
   * router's `mount`, and unmounted when the router stops.
   *
   * @example
   * ```tsx
   * await hydrate(app, { data, shell: (app) => <App router={app} /> });
   * ```
   */
  shell?: (router: AppRouter) => ReactNode;
}

/**
 * Starts a router on a page the server rendered with `renderPage()`. React takes the HTML over as
 * it is, and the `data` functions that ran on the server don't run again. Use it in place of
 * `start()`.
 *
 * @param router - The app's router, made in the browser with the same routes
 * @param options - `data` from the server, and `shell` for an app with a `RouterView`
 *
 * @example
 * ```tsx
 * await hydrate(app, { data });
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#hydrate hydrate}
 */
export function hydrate<AppRouter extends ReactRouter<any>>(
  router: AppRouter,
  options?: HydrateOptions<AppRouter>,
): Promise<AppRouter>;
