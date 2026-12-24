import type { AnyRoutes, RegisteredRouter, RouterOptions, RoutesOf } from 'nav-router';
import { Router, View } from 'nav-router';
import type { ComponentChildren, ComponentClass } from 'preact';

export * from 'nav-router';

declare module 'nav-router' {
  /** A Preact component is a view. It is rendered with the view's context as its props. */
  interface ViewKinds<Context> {
    preact: ((props: Context) => ComponentChildren) | ComponentClass<Context>;
  }

  /**
   * A layout is plain Preact: what goes inside it arrives as `children`. A named slot arrives as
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
    children?: ComponentChildren;
  }
}

/** A view that renders a Preact component. */
export class PreactView extends View {}

/**
 * The router for a Preact app. It flushes every queued component update synchronously inside the
 * router's moment.
 *
 * @see {@link https://navrouter.dev/api/preact/ Preact Documentation}
 */
export class PreactRouter<Routes = AnyRoutes> extends Router<Routes> {
  static flush<Result>(fn: () => Result): Result;
}

/**
 * Creates a router whose views are Preact components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/preact/ Preact Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): PreactRouter<RoutesOf<Tree, Written>>;

export { router as preactRouter };

/**
 * Reads the router's state in a component and keeps it current. The component renders again
 * only when what `read` returns has changed.
 *
 * @example
 * ```tsx
 * const loading = useRouter((router) => router.pending?.loading ?? false);
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#userouter useRouter}
 */
export function useRouter<Selected>(read: (router: RegisteredRouter) => Selected): Selected;
