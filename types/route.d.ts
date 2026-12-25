import { IS_ROUTE } from './internal-helpers/identity.js';
import type { Added } from './names.js';
import type { AnyReads, Reads, RouteNode, RouteOptions } from './route-options.js';
import type { Router } from './router.js';

declare const READS: unique symbol;

/**
 * One entry in the route tree: a page, or a section that groups pages under a layout, a guard or data.
 *
 * A route made by `router.route()`, `router.section()` or `route.route()` remembers its path and
 * specs, so it can be passed to `href()` and `navigate()` in place of a name, with its args checked.
 *
 * @example
 * ```ts
 * const team = app.section({ path: '/teams/:org', layout: TeamLayout });
 * const member = team.route({ path: '/teams/:org/members/:id', view: MemberProfile });
 *
 * href(member, { org: 'acme', id: 42 }); // '/teams/acme/members/42'
 * ```
 *
 * @see {@link https://navrouter.dev/api/route/ Route Documentation}
 */
export class Route<Read extends Reads = AnyReads> {
  /** @internal */
  readonly [IS_ROUTE]: true;
  /** @internal types only: what the route reads, so that `href()` can check the args it is given */
  readonly [READS]?: Read;

  /** What a route has for `params`, `query` and `slots` when it declares none. */
  static defaults: { params: {}; query: {}; slots: {} };

  /**
   * Creates a route. Prefer `router.route()` and `router.section()`, which add it to the router
   * and read its path and specs.
   *
   * @param options - The route options
   * @param parent - The route above, or `null`
   * @param router - The router it belongs to. Its parent's when left out
   *
   * @see {@link https://navrouter.dev/api/route/#route route}
   */
  constructor(options?: RouteOptions, parent?: Route | null, router?: Router<any> | null);

  /** The name `navigate('name')` and `href('name')` find the route by. */
  name?: string;
  /** `name`, or `path` when the route has no name. */
  id: string;
  /** The full path, starting with `'/'`. */
  path: string;
  /** The router the route belongs to, or `null` until it is added to one. */
  router: Router<any> | null;
  /** The route above, or `null` on the root route. */
  parent: Route | null;
  /** The routes directly below, in the order they were added. */
  children: Route[];
  /** The index route: the page shown at this route's own path. `null` when there is none. */
  indexRoute: Route | null;
  /** From the root down to this route. */
  ancestors: Route[];
  /** Whether the route is on the rendered page. */
  active: boolean;
  /** Aborts when the route leaves the page. A new one is made each time the route enters it. */
  abortSignal?: AbortSignal;
  /** The controller behind `abortSignal`. */
  abortController?: AbortController;
  /** `true` on a leaf route: one with a view, where a URL can end. */
  isLeaf?: boolean;
  /** `true` on a section: a route that groups the routes below it. */
  isSection?: boolean;
  /** `true` on an index route. */
  isIndex?: boolean;

  /**
   * Defines the index route: the page shown at this route's own path.
   *
   * @param options - The route options of the index route
   *
   * @example
   * ```ts
   * const team = app.section({ path: '/teams/:org', layout: TeamLayout });
   * team.index({ view: TeamOverview }); // shown at '/teams/acme'
   * ```
   *
   * @see {@link https://navrouter.dev/api/route/#index index}
   */
  index<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, Read, Returned, Keys>,
  ): Route<Added<Options, Read, Returned>['reads']>;

  /**
   * Adds a section below this route. Its guards, `data` function and views read this route's data
   * with its type.
   *
   * @param options - The route options of the section. Its `path` starts with this route's
   *
   * @see {@link https://navrouter.dev/api/route/#section section}
   */
  section<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, Read, Returned, Keys>,
  ): Route<Added<Options, Read, Returned>['reads']>;

  /**
   * Adds a route below this one. Its guards, `data` function and views read this route's data
   * with its type.
   *
   * @param options - The route options. Its `path` starts with this route's
   *
   * @example
   * ```ts
   * const member = team.route({ name: 'member', path: '/teams/:org/members/:id', view: MemberProfile });
   * ```
   *
   * @see {@link https://navrouter.dev/api/route/#route-1 route}
   */
  route<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, Read, Returned, Keys>,
  ): Route<Added<Options, Read, Returned>['reads']>;

  /**
   * `setTimeout`, cleared if the route leaves the page first.
   *
   * @param fn - The function to call
   * @param ms - How long to wait, in milliseconds
   *
   * @see {@link https://navrouter.dev/api/route/#timeout timeout}
   */
  timeout(fn: () => void, ms: number): ReturnType<typeof setTimeout>;
  /**
   * `setInterval`, cleared when the route leaves the page.
   *
   * @param fn - The function to call
   * @param ms - How long between calls, in milliseconds
   *
   * @see {@link https://navrouter.dev/api/route/#interval interval}
   */
  interval(fn: () => void, ms: number): ReturnType<typeof setInterval>;
}

/**
 * Creates a route that belongs to no router yet. Most apps declare routes through `router()`.
 *
 * @param options - The route options
 * @param parent - The route above, or `null`
 *
 * @see {@link https://navrouter.dev/api/route/#route route}
 */
export function route(options?: RouteOptions, parent?: Route | null): Route;
