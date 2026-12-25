import type { Args, Route, RouteName, UrlTarget } from 'nav-router';

/**
 * Loads a route's lazy views ahead of a navigation to it.
 *
 * @param target - A route name, a `Route`, or a URL written out
 * @param args - The route's params. Required when the route has a param with no default
 *
 * @example
 * ```ts
 * import { preload } from '@nav-router/plugins/preload-intent';
 *
 * row.addEventListener('pointerenter', () => preload('member', { org: 'acme', id: 42 }));
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/preload-intent/#preload preload}
 */
export function preload<const To extends RouteName | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends Args<To> ? [args?: Args<To>] : [args: Args<To>]
): Promise<void>;
