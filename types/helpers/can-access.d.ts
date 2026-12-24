import type { RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { TargetArgs } from '../router.js';

/**
 * Whether the current user may enter a route: every `permission` from the root down to it.
 * A promise when any of those guards is async.
 *
 * @see {@link https://navrouter.dev/api/can-access/ canAccess Documentation}
 */
export function canAccess<const To extends (keyof RegisteredRoutes & string) | Route<any>>(
  target: To,
  args?: Partial<TargetArgs<RegisteredRoutes, To>>,
): boolean | Promise<boolean>;
