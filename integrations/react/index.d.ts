import type { AnyRoutes, RegisteredRouter, RouterOptions, RoutesOf } from 'nav-router';
import { Router, View } from 'nav-router';
import type { Component, ReactElement, ReactNode } from 'react';

export * from 'nav-router';

declare module 'nav-router' {
  /** A React component is a view. It is rendered with the view's context as its props. */
  interface ViewKinds<Context> {
    // written out, since the propTypes and second argument in React 18's ComponentType stop
    // TypeScript from working out the props of a component written inside the routes
    react: (new(props: Context) => Component<any, any>) | ((props: Context) => ReactNode | Promise<ReactNode>);
  }

  /**
   * A layout is plain React: what goes inside it arrives as `children`. A named slot arrives as
   * a prop of that name, and `LayoutContext` has one for each slot the route lists:
   *
   * @example
   * ```tsx
   * // the route says `slots: { sidebar: null }`
   * function TeamLayout({ data, children, sidebar }: LayoutContext<'team'>) {
   *   return <div><aside>{sidebar}</aside><main>{children}</main></div>;
   * }
   * ```
   */
  interface ViewProps {
    children?: ReactNode;
  }
}

/** A view that renders a React component. */
export class ReactView extends View {}

/**
 * The router for a React app. It commits a page once, however many views the page told.
 *
 * @see {@link https://navrouter.dev/api/react/ React Documentation}
 */
export class ReactRouter<Routes = AnyRoutes> extends Router<Routes> {}

/**
 * Creates a router whose views are React components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/react/ React Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): ReactRouter<RoutesOf<Tree, Written>>;

export { router as reactRouter };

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
 * @example
 * ```tsx
 * const loading = useRouter((router) => router.pending?.loading ?? false);
 * ```
 *
 * @see {@link https://navrouter.dev/api/react/#userouter useRouter}
 */
export function useRouter<Selected>(read: (router: RegisteredRouter) => Selected): Selected;
