import type {
  AnyRoutes,
  LayoutContext as CoreLayoutContext,
  LinkTo,
  RouteName,
  RouterOptions,
  RoutesOf,
  ViewContext as CoreViewContext,
} from 'nav-router';
import { ComponentView } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import type { JSX } from 'solid-js';

export * from 'nav-router';

declare module 'nav-router' {
  interface ViewKinds<Context> {
    /**
     * A Solid 1 component is a view. Its props are the view's context, and they are reactive.
     *
     * @see {@link https://navrouter.dev/api/solid/#solidview SolidView}
     */
    solid: (props: Context) => JSX.Element;
  }

  interface ViewProps {
    /**
     * What goes inside a layout. A layout is plain Solid: the routes below it are
     * `props.children`, and a named slot is a prop of that name.
     *
     * @see {@link https://navrouter.dev/guides/solid/views/#layouts-and-named-slots Layouts and named slots}
     */
    children?: JSX.Element;
  }
}

/**
 * The props of a route's view, by the route's name. `ViewContext` with no name is any route's.
 * They are reactive, so read each one where it is used. Taken apart in the parameter list, `data`,
 * `user` and `page` stay as they first were.
 *
 * @example
 * ```tsx
 * export function MemberPage(props: ViewContext<'member'>) {
 *   return <h1>{props.data.member.name}</h1>;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/solid/views/#avoid-destructuring-props Avoid destructuring props}
 */
export interface ViewContext<Name extends RouteName = any> extends CoreViewContext<Name> {}

/**
 * The props of a route's layout, by the route's name: a view's props, `children`, and one for each
 * named slot that a route fills. Read `props.children` where the page goes. Taken apart in the
 * parameter list it is read before there is a page to show, and the layout stays empty.
 *
 * @example
 * ```tsx
 * // a route below says `slots: { sidebar: TeamMenu }`, and the nearest layout is handed it as `sidebar`
 * export function TeamLayout(props: LayoutContext<'team'>) {
 *   return <div><aside>{props.sidebar}</aside><main>{props.children}</main></div>;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/solid/views/#layouts-and-named-slots Layouts and named slots}
 */
export type LayoutContext<Name extends RouteName = any> = CoreLayoutContext<Name>;

/**
 * The view that renders Solid 1 components. It mounts each component once, and updates its props
 * key by key.
 *
 * @see {@link https://navrouter.dev/api/solid/#solidview SolidView}
 */
export class SolidView extends ComponentView {}

/**
 * The router for a Solid 1 app. Its state is reactive, so what a component, a memo or an effect
 * reads of it stays current. `data`, the guards and `title` re-run when a signal they read changes.
 *
 * @see {@link https://navrouter.dev/api/solid/#solidrouter SolidRouter}
 */
export class SolidRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * Creates a router whose views are Solid 1 components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `solidRouter` are the same function. A Solid 2 app imports the same names from `@nav-router/solid`.
 *
 * @param options - The settings, and the root route's options beside them
 *
 * @example
 * ```tsx
 * import { router } from '@nav-router/solid/1';
 *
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
 * @see {@link https://navrouter.dev/api/solid/#router router}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SolidRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as solidRouter };

/**
 * Shows a router's pages inside an app that has its own Solid root, in place of `mount`. It starts
 * the router as it mounts and stops it when it is removed, so the app never calls `start()`.
 *
 * @param props - The `router` to show, made once and outside your components
 *
 * @example
 * ```tsx
 * render(
 *   () => (
 *     <Theme.Provider value='dark'>
 *       <RouterView router={app} />
 *     </Theme.Provider>
 *   ),
 *   document.getElementById('app'),
 * );
 * ```
 *
 * @see {@link https://navrouter.dev/api/solid/#routerview RouterView}
 */
export function RouterView(props: { router: SolidRouter<any> }): JSX.Element;

/**
 * What a `NavLink` takes: the route's name and its args, checked together, and any attribute of an `<a>`.
 *
 * @see {@link https://navrouter.dev/api/solid/#navlink NavLink}
 */
export type NavLinkProps = LinkTo & Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>;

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
 * @see {@link https://navrouter.dev/api/solid/#navlink NavLink}
 */
export function NavLink(props: NavLinkProps): JSX.Element;
