import type { Args, RegisteredRoutes, RouteName } from '../register.js';
import type { AnyArgs, NavigateOptions, NavigationResult } from '../router.js';

/**
 * Changes some of the current page's params and query, keeping scroll and focus: a filter typed
 * into, a tab chosen. It replaces the current history entry.
 *
 * The current route is only known when the code runs, so `args` takes any key some route declares.
 * Name the route to check them against it alone: `update<'issues'>({ page: 2 })`.
 *
 * @param args - The keys to change. A key set to `undefined` is removed, or goes back to its default
 * @param options - State, a fragment, or the origin in front
 *
 * @example
 * ```ts
 * search.addEventListener('input', () => update({ q: search.value, page: undefined }));
 * ```
 *
 * @see {@link https://navrouter.dev/api/update/#update update}
 */
export function update<Name extends RouteName = never>(
  args?: [Name] extends [never] ? AnyArgs<RegisteredRoutes> : { [Key in keyof Args<Name>]?: Args<Name>[Key] | undefined },
  options?: Pick<NavigateOptions, 'state' | 'info' | 'hash' | 'absolute'>,
): NavigationResult;
