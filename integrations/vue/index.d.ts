import type { AnyRoutes, RouterOptions, RoutesOf } from 'nav-router';
import { View } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import type { App, ComponentOptions, ComponentPublicInstance, VNodeChild } from 'vue';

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
export class VueView extends View {}

/**
 * The router for a Vue app. Its state is reactive: `router.page`, or one key of `router.params`,
 * read in a template, a `computed` or a `watch`, is tracked as a ref would be. `data`,
 * `permission` and `title` re-run when a ref they read changes.
 *
 * @see {@link https://navrouter.dev/api/vue/#vuerouter VueRouter}
 */
export class VueRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {
  /** The Vue app at the mount, from the first page until the router stops. */
  app: App | null;
}

/**
 * Creates a router whose views are Vue components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 * Also exported as `createRouter` and `vueRouter`.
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
