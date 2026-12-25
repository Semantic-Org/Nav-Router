import type { Args, RegisteredRoutes, RouteName } from '../register.js';
import type { AnyArgs, NavigateOptions, NavigationResult } from '../router.js';

/**
 * Moves some of the current page's args, keeping scroll and focus: a filter typed into, a tab chosen.
 * A key set to `undefined` is removed.
 *
 * The current route is only known when the code runs, so `args` takes any key some route declares.
 * Name the route to check them against it alone: `update<'issues'>({ page: 2 })`.
 *
 * @see {@link https://navrouter.dev/api/update/ update Documentation}
 */
export function update<Name extends RouteName = never>(
  args?: [Name] extends [never] ? AnyArgs<RegisteredRoutes> : { [Key in keyof Args<Name>]?: Args<Name>[Key] | undefined },
  options?: Pick<NavigateOptions, 'state' | 'info' | 'hash' | 'absolute'>,
): NavigationResult;
