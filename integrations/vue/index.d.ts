import type { AnyRoutes, RouterOptions, RoutesOf } from 'nav-router';
import { View } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';
import type { App, ComponentOptions, ComponentPublicInstance, VNodeChild } from 'vue';

export * from 'nav-router';

declare module 'nav-router' {
  /**
   * A Vue component is a view. It is handed the props it declares, live by key, so it names the
   * ones it reads:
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
   * A function that lists no props is handed the whole context.
   */
  interface ViewKinds<Context> {
    vue: ComponentOptions<any> | (new(...args: any[]) => ComponentPublicInstance) | ((context: Context) => VNodeChild);
  }

  interface RouterSettings {
    /**
     * Called with a Vue app before it mounts, for what every view shares: plugins, global
     * components, `provide`. There is one app, and another for each slot of a layout that is plain DOM.
     */
    setupApp?: ((app: App) => void) | null;
  }
}

/** A view that renders a Vue component. */
export class VueView extends View {}

/**
 * The router for a Vue app. Its state is live: `router.page`, or one key of `router.params`,
 * read in a template, a `computed` or a `watch`, is tracked as a ref would be.
 *
 * @see {@link https://navrouter.dev/api/vue/ Vue Documentation}
 */
export class VueRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {
  /** The Vue app at the mount, from the first page until the router stops. */
  app: App | null;
}

/**
 * Creates a router whose views are Vue components. The routes are read as they are written,
 * so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/vue/ Vue Documentation}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): VueRouter<RoutesOf<Tree, Written>>;

export { router as vueRouter };
