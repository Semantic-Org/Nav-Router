import type { RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { TargetArgs } from '../router.js';

/**
 * Whether a route is anywhere in the committed URL's routes: the page itself, or a section around it.
 * `args` is a subset to compare with the page's params and query, and a key left out is not compared.
 *
 * The keys are those `href()` takes for the same name: the route's own, and for a section its
 * index route's. A param of some other page under the section is compared when the app runs, and
 * is not in the types.
 *
 * @param target - A route name or a `Route`
 * @param args - Params and query values the committed URL has to have. A key left out is not compared
 *
 * @example
 * ```ts
 * // at '/teams/acme/members'
 * isActive('team', { org: 'acme' }); // true: the section is around the page
 * isCurrent('team', { org: 'acme' }); // false: the page is 'members'
 * ```
 *
 * @see {@link https://navrouter.dev/api/is-active/#isactive isActive}
 */
export function isActive<const To extends (keyof RegisteredRoutes & string) | Route<any>>(
  target: To,
  args?: Partial<TargetArgs<RegisteredRoutes, To>> | null,
): boolean;
