import type { AnyRoutes, LinkTo, RouterOptions, RoutesOf } from 'nav-router';
import { ComponentView } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import type {
  AnchorHTMLAttributes,
  App,
  ComponentOptions,
  ComponentPublicInstance,
  DefineComponent,
  FunctionalComponent,
  VNodeChild,
  VNodeProps,
} from 'vue';

export * from 'nav-router';

declare module 'nav-router' {
  interface ViewKinds<Context> {
    /**
     * A Vue component is a view. It is handed the props it declares, reactive by key, so it names
     * the ones it reads. A function that lists no props is handed the whole context.
     *
     * @example
     * ```vue
     * <script setup lang="ts">
     * import type { Data, Params } from '@nav-router/vue';
     *
     * defineProps<{ params: Params<'member'>; data: Data<'member'> }>();
     * </script>
     * ```
     *
     * @see {@link https://navrouter.dev/api/vue/#vueview VueView}
     */
    vue: ComponentOptions<any> | (new(...args: any[]) => ComponentPublicInstance) | ((context: Context) => VNodeChild);
  }

  interface RouterSettings {
    /**
     * Called with a Vue app before it mounts, for what every view shares: plugins, global
     * components, `provide`. There is one app, and another for each slot of a layout that is plain DOM.
     * With a `RouterView` the app is yours, and this is called only for those slots.
     *
     * @example
     * ```ts
     * router({
     *   mount: '#app',
     *   setupApp: (app) => app.use(pinia),
     *   routes,
     * });
     * ```
     *
     * @see {@link https://navrouter.dev/api/vue/#vuerouter VueRouter}
     */
    setupApp?: ((app: App) => void) | null;
  }
}

/**
 * The view that renders Vue components. A layout places the routes below it with `<slot />`, and
 * what it provides reaches the view and the slots inside it.
 *
 * @see {@link https://navrouter.dev/api/vue/#vueview VueView}
 */
export class VueView extends ComponentView {}

/**
 * The router for a Vue app. Its state is reactive: `router.page`, or one key of `router.params`,
 * read in a template, a `computed` or a `watch`, is tracked as a ref would be. `data`,
 * `permission` and `title` re-run when a ref they read changes.
 *
 * @see {@link https://navrouter.dev/api/vue/#vuerouter VueRouter}
 */
export class VueRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {
  /**
   * The Vue app at the mount, from the first page until the router stops: the one the router made, or
   * the `shell` given to `hydrate()`. It stays `null` where you mount an app with a `RouterView` yourself.
   */
  app: App | null;
}

/**
 * Shows a router's pages inside a Vue app of your own, in place of `mount`. It starts the router
 * when it mounts and stops it when it is removed, so the app never calls `start()`.
 *
 * @param props - The `router` to show, made once and outside your components
 *
 * @example
 * ```vue
 * <script setup>
 * import { RouterView } from '@nav-router/vue';
 * import { app } from './app.js';
 * </script>
 *
 * <template>
 *   <RouterView :router="app" />
 * </template>
 * ```
 *
 * @see {@link https://navrouter.dev/api/vue/#routerview RouterView}
 */
export const RouterView: DefineComponent<{ router: VueRouter<any> }>;

/**
 * What a `NavLink` takes: the route's name and its args, checked together, and any attribute of an `<a>`.
 *
 * @see {@link https://navrouter.dev/api/vue/#navlink NavLink}
 */
export type NavLinkProps =
  & LinkTo
  & Omit<AnchorHTMLAttributes, 'href'>
  & VNodeProps
  // a strict template reads data-id as dataId
  & { [key: `data-${string}` | `data${Capitalize<string>}`]: unknown };

/**
 * A link to a route that says when somebody is there, for a menu. On that page it has
 * `aria-current="page"`, and on a page inside that section `aria-current="true"`, so `a[aria-current]`
 * styles both. Any other link is an `<a>` with `href()`. A template ref on it is the `<a>` itself.
 *
 * @param props - `to` and `args`, and any attribute of an `<a>`
 *
 * @example
 * ```vue
 * <NavLink to="team" :args="{ org: 'acme' }" class="tab">Team</NavLink>
 * ```
 *
 * @see {@link https://navrouter.dev/api/vue/#navlink NavLink}
 */
export const NavLink: FunctionalComponent<NavLinkProps>;

/**
 * Creates a router whose views are Vue components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `vueRouter` are the same function.
 *
 * @param options - The settings, and the root route's options beside them
 *
 * @example
 * ```ts
 * import MemberPage from './MemberPage.vue';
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
 * @see {@link https://navrouter.dev/api/vue/#router router}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): VueRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as vueRouter };
