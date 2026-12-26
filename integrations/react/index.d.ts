import type { AnyRoutes, Args, LinkTo, RegisteredRouter, Route, RouteName, RouterOptions, RoutesOf, ViewContext } from 'nav-router';
import { ComponentView, Router } from 'nav-router';
import type { AnchorHTMLAttributes, Component, ReactElement, ReactNode, RefAttributes } from 'react';

export * from 'nav-router';

declare module 'nav-router' {
  interface ViewKinds<Context> {
    // written out, since the propTypes and second argument in React 18's ComponentType stop
    // TypeScript from working out the props of a component written inside the routes
    /**
     * A React component is a view. It is rendered with the view's context as its props.
     *
     * @see {@link https://navrouter.dev/api/react/#reactview ReactView}
     */
    react: (new(props: Context) => Component<any, any>) | ((props: Context) => ReactNode | Promise<ReactNode>);
  }

  interface ViewProps {
    /**
     * What goes inside a layout. A layout is plain React: the routes below it arrive as `children`,
     * and a named slot that a route fills arrives as a prop of that name. `LayoutContext` takes
     * any name.
     *
     * @example
     * ```tsx
     * // a route below says `slots: { sidebar: TeamMenu }`
     * function TeamLayout({ data, children, sidebar }: LayoutContext<'team'>) {
     *   return <div><aside>{sidebar}</aside><main>{children}</main></div>;
     * }
     * ```
     *
     * @see {@link https://navrouter.dev/guides/react/components/#layouts-slots-and-react-context Layouts, slots, and React Context}
     */
    children?: ReactNode;
  }
}

/**
 * The view that renders React components. A view that throws is handed to `onError`, and the
 * layouts around it stay mounted.
 *
 * @see {@link https://navrouter.dev/api/react/#reactview ReactView}
 */
export class ReactView extends ComponentView {}

/**
 * The router for a React app. It renders a page in one commit, however many views changed, so
 * that what is on screen stays in step with the URL and scroll.
 *
 * @see {@link https://navrouter.dev/api/react/#reactrouter ReactRouter}
 */
export class ReactRouter<Routes = AnyRoutes> extends Router<Routes> {}

/**
 * Creates a router whose views are React components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `reactRouter` are the same function.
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
 * @see {@link https://navrouter.dev/api/react/#router router}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): ReactRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as reactRouter };

/**
 * Shows a router's pages inside an app that has its own React root, in place of `mount`. It
 * starts the router when it mounts and stops it when it is removed, so the app never calls
 * `start()`.
 *
 * @param props - The `router` to show, made once and outside your components
 *
 * @example
 * ```tsx
 * createRoot(element).render(
 *   <ThemeProvider>
 *     <RouterView router={app} />
 *   </ThemeProvider>,
 * );
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#routerview RouterView}
 */
export function RouterView(props: { router: ReactRouter<any> }): ReactElement | null;

/**
 * Reads the router's state in a component and keeps it current. The component renders again
 * only when what `read` returns has changed. In a page it reads that page's router.
 *
 * @param read - Reads what the component needs from the router. An object or a list with the same values as last time is no change
 *
 * @example
 * ```tsx
 * const loading = useRouter((router) => router.pending?.loading ?? false);
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#userouter useRouter}
 */
export function useRouter<Selected>(read: (router: RegisteredRouter) => Selected): Selected;

type ReadsOfRoute<Of> = Of extends Route<infer Read> ? Read : never;

// what a view is given, read off its route and not off a name. an interface, so that a page made with its
// route in one file can read that route: nothing in it is worked out until a member is used
interface RouteView<Of extends Route<any>> extends Omit<ViewContext, 'params' | 'query' | 'data'> {
  params: ReadsOfRoute<Of>['params'];
  query: ReadsOfRoute<Of>['query'];
  data: ReadsOfRoute<Of>['data'];
}

/**
 * The same for a route in a file of its own: it takes what `section()` or `route()` returned, in place of a name.
 *
 * @param route - The page's `Route`, or that of a section it is in
 *
 * @example
 * ```tsx
 * export const member = team.route({ path: '/teams/:org/members/:id', view: MemberPage });
 *
 * function MemberPage() {
 *   const { params } = useView(member);
 *   return <h1>{params.id}</h1>;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#useview useView}
 */
export function useView<Of extends Route<any>>(route: Of): RouteView<Of>;
/**
 * Gives a component what the view around it was given as its props: `params`, `query`, `data`, `user`,
 * `page`, `route` and `router`. While the next page loads, it goes on saying what this one is.
 *
 * It throws for a component that is in no view of that route, so a page never works with another
 * page's params.
 *
 * @param name - The page's route, or a section it is in
 *
 * @example
 * ```tsx
 * const RemoveButton = () => {
 *   const { params } = useView('member');
 *   return <button onClick={() => removeMember(params.id)}>Remove</button>;
 * };
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#useview useView}
 */
export function useView<Name extends RouteName>(name: Name): ViewContext<Name>;

/**
 * What a `NavLink` takes: the route's name and its args, checked together, and any attribute of an `<a>`.
 * A `NavLink` takes a `Route` as `to` as well, with that route's args.
 *
 * @see {@link https://navrouter.dev/api/react/#navlink NavLink}
 */
export type NavLinkProps = LinkTo & AnchorProps;

type AnchorProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & RefAttributes<HTMLAnchorElement>;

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
 * <NavLink to='team' args={{ org: 'acme' }} className='tab'>Team</NavLink>
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#navlink NavLink}
 */
export function NavLink<To extends Route<any> = never>(props: NavLinkProps | (RouteLink<To> & AnchorProps)): ReactElement;
