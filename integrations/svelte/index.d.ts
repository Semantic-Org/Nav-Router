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
import type { Component, Snippet } from 'svelte';

export * from 'nav-router';

declare module 'nav-router' {
  /** A Svelte 5 component is a view. It is mounted with the view's context as its props, live by key. */
  interface ViewKinds<Context> {
    svelte: Component<any, any, any>;
  }

  /** A layout is plain Svelte 5: what goes inside it arrives as the `children` snippet. */
  interface ViewProps {
    children?: Snippet;
  }
}

/**
 * The props of a route's view, by the route's name. Type `$props()` with `as` (not `: Type`)
 * so `svelte-check` does not hit a circular type between the component and `typeof app`:
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import type { ViewContext } from '@nav-router/svelte';
 *
 *   let { params, data, query } = $props() as ViewContext<'member'>;
 * </script>
 * ```
 */
export interface ViewContext<Name extends RouteName = any> extends CoreViewContext<Name> {}

/**
 * The props of a route's layout, by the route's name: the view's context, `children`, and an
 * optional `Snippet` prop for each named slot the route declares. Type `$props()` with `as`
 * (not `: Type`) so `svelte-check` does not hit a circular type between the component and
 * `typeof app`:
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import type { LayoutContext } from '@nav-router/svelte';
 *
 *   let { data, children, sidebar } = $props() as LayoutContext<'team'>;
 * </script>
 * ```
 */
export type LayoutContext<Name extends RouteName = any> = CoreLayoutContext<Name>;

/** A view that mounts a Svelte 5 component. */
export class SvelteView extends View {}

/**
 * The router for a Svelte 5 app. Its state is live: reading it in a template or an effect tracks it.
 *
 * @see {@link https://navrouter.dev/api/svelte/ Svelte Documentation}
 */
export class SvelteRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * Creates a router whose views are Svelte 5 components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/svelte/ Svelte Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SvelteRouter<RoutesOf<Tree, Written>>;

export { router as svelteRouter };
