import type { AnyRoutes, Args, LinkTo, RegisteredRouter, Route, RouterOptions, RoutesOf } from 'nav-router';
import { ComponentView, Router } from 'nav-router';
import type { ComponentChildren, ComponentClass, JSX, VNode } from 'preact';

export * from 'nav-router';

declare module 'nav-router' {
  interface ViewKinds<Context> {
    /**
     * A Preact component is a view. It is rendered with the view's context as its props.
     *
     * @see {@link https://navrouter.dev/api/preact/#preactview PreactView}
     */
    preact: ((props: Context) => ComponentChildren) | ComponentClass<Context>;
  }

  interface ViewProps {
    /**
     * What goes inside a layout. A layout is plain Preact: the routes below it arrive as
     * `children`, and a named slot that a route fills arrives as a prop of that name.
     * `LayoutContext` takes any name.
     *
     * @example
     * ```tsx
     * // a route below says `slots: { sidebar: TeamMenu }`
     * function TeamLayout({ data, children, sidebar }: LayoutContext<'team'>) {
     *   return <div><aside>{sidebar}</aside><main>{children}</main></div>;
     * }
     * ```
     *
     * @see {@link https://navrouter.dev/api/preact/#preactview PreactView}
     */
    children?: ComponentChildren;
  }
}

/**
 * The view that renders Preact components. A view that throws is handed to `onError`, and the
 * layouts around it stay mounted.
 *
 * @see {@link https://navrouter.dev/api/preact/#preactview PreactView}
 */
export class PreactView extends ComponentView {}

/**
 * The router for a Preact app. It renders every queued component update as it commits a page,
 * so that what is on screen stays in step with the URL and scroll.
 *
 * @see {@link https://navrouter.dev/api/preact/#preactrouter PreactRouter}
 */
export class PreactRouter<Routes = AnyRoutes> extends Router<Routes> {
  /**
   * Runs `fn`, and renders every component update it queued before it returns. The router
   * calls it around each page it commits.
   *
   * @param fn - The work whose updates are rendered at once
   *
   * @see {@link https://navrouter.dev/api/preact/#preactrouter PreactRouter}
   */
  static flush<Result>(fn: () => Result): Result;
}

/**
 * Creates a router whose views are Preact components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `preactRouter` are the same function.
 *
 * @param options - The settings, and the root route's options beside them
 *
 * @example
 * ```tsx
 * const app = router({
 *   mount: '#app',
 *   layout: AppLayout,
 *   routes: {
 *     member: { path: '/teams/:org/members/:id', params: { id: Number }, view: MemberPage },
 *   },
 * });
 *
 * await app.start();
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#router router}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): PreactRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as preactRouter };

/**
 * Shows a router's pages inside an app that has its own Preact root, in place of `mount`. It
 * starts the router when it mounts and stops it when it is removed, so the app never calls
 * `start()`.
 *
 * @param props - The `router` to show, made once and outside your components
 *
 * @example
 * ```tsx
 * render(
 *   <ThemeProvider>
 *     <RouterView router={app} />
 *   </ThemeProvider>,
 *   element,
 * );
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#routerview RouterView}
 */
export function RouterView(props: { router: Router<any> }): VNode | null;

/**
 * Reads the router's state in a component and keeps it current. The component renders again
 * only when what `read` returns has changed.
 *
 * @param read - Reads what the component needs from the router
 *
 * @example
 * ```tsx
 * const loading = useRouter((router) => router.pending?.loading ?? false);
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#userouter useRouter}
 */
export function useRouter<Selected>(read: (router: RegisteredRouter) => Selected): Selected;

/**
 * What a `NavLink` takes: the route's name and its args, checked together, and any attribute of an `<a>`.
 * A `NavLink` takes a `Route` as `to` as well, with that route's args.
 *
 * @see {@link https://navrouter.dev/api/preact/#navlink NavLink}
 */
export type NavLinkProps = LinkTo & AnchorProps;

type AnchorProps = Omit<JSX.IntrinsicElements['a'], 'href'>;

// the same for a link that is given the route itself
type RouteLink<To extends Route<any>> = { to: To } & ({} extends Args<To> ? { args?: Args<To> } : { args: Args<To> });

/**
 * A link to a route that says when somebody is there, for a menu. On that page it has
 * `aria-current="page"`, and on a page inside that section `aria-current="true"`, so `a[aria-current]`
 * styles both. Any other link is an `<a>` with `href()`.
 *
 * @param props - `to` and `args`, and any attribute of an `<a>`
 *
 * @example
 * ```tsx
 * <NavLink to='team' args={{ org: 'acme' }} class='tab'>Team</NavLink>
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#navlink NavLink}
 */
export function NavLink<To extends Route<any> = never>(props: NavLinkProps | (RouteLink<To> & AnchorProps)): VNode;
