import type { JSX } from '@solidjs/web';
import type {
  AnyRoutes,
  LayoutContext as CoreLayoutContext,
  RouteName,
  RouterOptions,
  RoutesOf,
  ViewContext as CoreViewContext,
} from 'nav-router';
import { View } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';

export * from 'nav-router';

declare module 'nav-router' {
  /** A Solid component is a view. Its props are the view's context, and they are live. */
  interface ViewKinds<Context> {
    solid: (props: Context) => JSX.Element;
  }

  /** A layout is plain Solid: what goes inside it is `props.children`. */
  interface ViewProps {
    children?: JSX.Element;
  }
}

/**
 * The props of a route's view, by the route's name. `ViewContext` with no name is any route's.
 * They are live, so read each one where it is used. Taken apart in the parameter list, `data`,
 * `user` and `page` stay as they first were.
 *
 * @example
 * ```tsx
 * export function MemberPage(props: ViewContext<'member'>) {
 *   return <h1>{props.data.member.name}</h1>;
 * }
 * ```
 */
export interface ViewContext<Name extends RouteName = any> extends CoreViewContext<Name> {}

/**
 * The props of a route's layout, by the route's name: a view's props, `children`, and one for each
 * named slot the route declares. Read `props.children` where the page goes. Taken apart in the
 * parameter list it is read too early: the page misses what the layout provides, and never changes.
 *
 * @example
 * ```tsx
 * // the route says `slots: { sidebar: null }`, so its layout is handed a `sidebar`
 * export function TeamLayout(props: LayoutContext<'team'>) {
 *   return <div><aside>{props.sidebar}</aside><main>{props.children}</main></div>;
 * }
 * ```
 */
export type LayoutContext<Name extends RouteName = any> = CoreLayoutContext<Name>;

/** A view that renders a Solid component. */
export class SolidView extends View {}

/**
 * The router for a Solid app. Its state is live, so what a component, a memo or an effect reads of
 * it stays current.
 *
 * @see {@link https://navrouter.dev/api/solid/ Solid Documentation}
 */
export class SolidRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * Creates a router whose views are Solid components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/solid/ Solid Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SolidRouter<RoutesOf<Tree, Written>>;

export { router as solidRouter };
