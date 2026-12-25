import type { RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { TargetArgs } from '../router.js';

/**
 * Whether the current user may enter a route: every `permission` guard from the root down to it,
 * without navigating. A promise when any of those guards is async.
 *
 * @param target - A route name or a `Route`
 * @param args - The params and query values the guards are called with
 *
 * @example
 * ```ts
 * billingLink.hidden = !(await canAccess('billing', { org: 'acme' }));
 * ```
 *
 * @see {@link https://navrouter.dev/api/can-access/#canaccess canAccess}
 */
export function canAccess<const To extends (keyof RegisteredRoutes & string) | Route<any>>(
  target: To,
  args?: Partial<TargetArgs<RegisteredRoutes, To>>,
): boolean | Promise<boolean>;
