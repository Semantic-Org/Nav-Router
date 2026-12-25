import type { RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { TargetArgs } from '../router.js';

/**
 * Whether a route is the page the committed URL shows. A name on a section with an index page
 * means that index page.
 *
 * @see {@link https://navrouter.dev/api/is-active/#iscurrent isCurrent}
 */
export function isCurrent<const To extends (keyof RegisteredRoutes & string) | Route<any>>(
  target: To,
  args?: Partial<TargetArgs<RegisteredRoutes, To>> | null,
): boolean;
