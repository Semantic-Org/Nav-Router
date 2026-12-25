import type { RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { TargetArgs } from '../router.js';

/**
 * Whether a route is the page the committed URL shows. A name on a section with an index route
 * means that index route.
 *
 * @param target - A route name or a `Route`
 * @param args - Params and query values the committed URL has to have. A key left out is not compared
 *
 * @example
 * ```ts
 * link.ariaCurrent = isCurrent('members', { org: 'acme' }) ? 'page' : null;
 * ```
 *
 * @see {@link https://navrouter.dev/api/is-active/#iscurrent isCurrent}
 */
export function isCurrent<const To extends (keyof RegisteredRoutes & string) | Route<any>>(
  target: To,
  args?: Partial<TargetArgs<RegisteredRoutes, To>> | null,
): boolean;
