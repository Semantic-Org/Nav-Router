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
import type { Component, Snippet } from 'svelte';
import type { HTMLAnchorAttributes } from 'svelte/elements';

export * from 'nav-router';

declare module 'nav-router' {
  interface ViewKinds<Context> {
    /**
     * A Svelte 5 component is a view. It is mounted with the view's context as its props, reactive by key.
     *
     * @see {@link https://navrouter.dev/api/svelte/#svelteview SvelteView}
     */
    svelte: Component<any, any, any>;
  }

  interface ViewProps {
    /**
     * What goes inside a layout. A layout is plain Svelte 5: the routes below it arrive as the
     * `children` snippet, and a named slot as a snippet prop of that name.
     *
     * @see {@link https://navrouter.dev/api/svelte/#svelteview SvelteView}
     */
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
 *
 * @see {@link https://navrouter.dev/api/svelte/#svelteview SvelteView}
 */
export interface ViewContext<Name extends RouteName = any> extends CoreViewContext<Name> {}

/**
 * The props of a route's layout, by the route's name: the view's context, `children`, and an
 * optional `Snippet` prop for each named slot that a route fills. Type `$props()` with `as`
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
 *
 * @see {@link https://navrouter.dev/api/svelte/#svelteview SvelteView}
 */
export type LayoutContext<Name extends RouteName = any> = CoreLayoutContext<Name>;

/**
 * The view that mounts Svelte 5 components. What a layout sets with `setContext()` reaches the
 * view and the slots inside it.
 *
 * @see {@link https://navrouter.dev/api/svelte/#svelteview SvelteView}
 */
export class SvelteView extends ComponentView {}

/**
 * The router for a Svelte 5 app. Its state is reactive: reading it in a template, a `$derived`
 * or an `$effect` tracks it, as `$state` would be. `data`, `permission` and `title` re-run when
 * state they read changes.
 *
 * @see {@link https://navrouter.dev/api/svelte/#svelterouter SvelteRouter}
 */
export class SvelteRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * What a `NavLink` takes: the route's name and its args, checked together, `children`, optional
 * `bind:ref` for the `<a>` element, and any attribute of an `<a>`.
 *
 * @see {@link https://navrouter.dev/api/svelte/#navlink NavLink}
 */
export type NavLinkProps =
  & LinkTo
  & Omit<HTMLAnchorAttributes, 'href' | 'children'>
  & {
    children?: Snippet;
    ref?: HTMLAnchorElement | null;
  };

/**
 * A link to a route that says when somebody is there, for a menu. On that page it has
 * `aria-current="page"`, and on a page inside that section `aria-current="true"`, so `a[aria-current]`
 * styles both. Any other link is an `<a>` with `href()`.
 *
 * @example
 * ```svelte
 * <NavLink to="team" args={{ org: 'acme' }} class="tab">Team</NavLink>
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#navlink NavLink}
 */
export const NavLink: Component<NavLinkProps, {}, 'ref'>;

/**
 * Renders the router's pages inside an existing Svelte 5 app tree instead of calling `start()`
 * against a `mount` element. Starts the router on mount and stops it on unmount, so `setContext()`
 * from the surrounding app reaches every layout, slot and page.
 *
 * @example
 * ```svelte
 * <script lang="ts">
 *   import { RouterView } from '@nav-router/svelte';
 *   import { app } from './router';
 * </script>
 *
 * <RouterView router={app} />
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#routerview RouterView}
 */
export const RouterView: Component<{ router: SvelteRouter<any> }>;

/**
 * Creates a router whose views are Svelte 5 components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `svelteRouter` are the same function.
 *
 * @param options - The settings, and the root route's options beside them
 *
 * @example
 * ```ts
 * import MemberPage from './MemberPage.svelte';
 *
 * const app = router({
 *   mount: '#app',
 *   routes: {
 *     member: { path: '/teams/:org/members/:id', params: { id: Number }, view: MemberPage },
 *   },
 * });
 *
 * await app.start();
 * ```
 *
 * @see {@link https://navrouter.dev/api/svelte/#router router}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SvelteRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as svelteRouter };
