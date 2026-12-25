import { IS_ROUTE } from './internal-helpers/identity.js';
import type { AnyReads, Reads, ReadsOf, RouteNode, RouteOptions } from './route-options.js';
import type { Router } from './router.js';

declare const READS: unique symbol;

/**
 * A node in the route tree: a page, or a section that groups pages under a layout, a guard or data.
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

  static defaults: { params: {}; query: {}; slots: {} };

  constructor(options?: RouteOptions, parent?: Route | null, router?: Router<any> | null);

  /** The name `navigate('name')` and `href('name')` find the route by. */
  name?: string;
  /** `name`, or `path` when the route has no name. */
  id: string;
  /** The full path, starting with `'/'`. */
  path: string;
  router: Router<any> | null;
  parent: Route | null;
  children: Route[];
  indexRoute: Route | null;
  /** From the root down to this route. */
  ancestors: Route[];
  /** Whether the route is on the rendered page. */
  active: boolean;
  /** Aborts when the route is left. */
  abortSignal?: AbortSignal;
  abortController?: AbortController;
  isLeaf?: boolean;
  isSection?: boolean;
  isIndex?: boolean;

  /**
   * Defines the page shown at this route's own path.
   *
   * @see {@link https://navrouter.dev/api/route/#index index}
   */
  index<const Options, Returned = never>(
    options?: RouteNode<Options, Read, Returned>,
  ): Route<ReadsOf<Options, Read, unknown, Returned>>;

  /**
   * Adds a section below this route. Its hooks read this route's data with its type.
   *
   * @see {@link https://navrouter.dev/api/route/#section section}
   */
  section<const Options, Returned = never>(
    options?: RouteNode<Options, Read, Returned>,
  ): Route<ReadsOf<Options, Read, unknown, Returned>>;

  /**
   * Adds a page below this route. Its hooks read this route's data with its type.
   *
   * @see {@link https://navrouter.dev/api/route/#route route}
   */
  route<const Options, Returned = never>(
    options?: RouteNode<Options, Read, Returned>,
  ): Route<ReadsOf<Options, Read, unknown, Returned>>;

  /** `setTimeout`, cleared if the route is left first. */
  timeout(fn: () => void, ms: number): ReturnType<typeof setTimeout>;
  /** `setInterval`, cleared when the route is left. */
  interval(fn: () => void, ms: number): ReturnType<typeof setInterval>;
}

/**
 * Creates a route that belongs to no router yet. Most apps declare routes through `router()`.
 *
 * @see {@link https://navrouter.dev/api/route/#route route}
 */
export function route(options?: RouteOptions, parent?: Route | null): Route;
