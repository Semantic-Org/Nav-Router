import type { AnyRoutes, RegisteredRouter, RouterOptions, RoutesOf } from 'nav-router';
import { Router, View } from 'nav-router';
import type { Component, ReactElement, ReactNode } from 'react';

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
export class ReactView extends View {}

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
 * Also exported as `createRouter` and `reactRouter`.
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
 * only when what `read` returns has changed.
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
