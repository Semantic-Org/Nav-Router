import type { AnyRoutes, RouterOptions, RoutesOf } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';

import { PreactView } from './index.js';

export * from './index.js';

/**
 * The view that renders Preact components with reactive props: each one is backed by a signal,
 * so a component that reads `params.org` updates when that one value changes.
 *
 * @see {@link https://navrouter.dev/api/preact/#signals Signals}
 */
export class SignalsView extends PreactView {}

/**
 * The router for a Preact app that uses `@preact/signals`. Its state and each view's props are
 * reactive, so a component, a `computed` or an `effect` that reads them updates in place without
 * `useRouter()`. `data`, `permission` and `title` re-run when a signal they read changes.
 *
 * @see {@link https://navrouter.dev/api/preact/#signalsrouter SignalsRouter}
 */
export class SignalsRouter<Routes = AnyRoutes> extends ReactiveRouter<Routes> {}

/**
 * Creates a reactive router whose views are Preact components. The routes are read as they are
 * written, so `href()` and `navigate()` take only names that exist, with the right args.
 * `router`, `createRouter` and `signalsRouter` are the same function.
 *
 * @param options - The settings, and the root route's options beside them
 *
 * @example
 * ```tsx
 * import { signal } from '@preact/signals';
 * import { router } from '@nav-router/preact/signals';
 *
 * const user = signal<User | null>(null);
 *
 * const app = router({
 *   mount: '#app',
 *   routes: {
 *     billing: { path: '/billing', permission: () => user.value?.role === 'admin', view: BillingPage },
 *   },
 * });
 * ```
 *
 * @see {@link https://navrouter.dev/api/preact/#signals Signals}
 */
export function router<const Tree, const Written>(
  options?: RouterOptions<Tree, Written>,
): SignalsRouter<RoutesOf<Tree, Written>>;

export { router as createRouter, router as signalsRouter };
