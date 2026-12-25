import { IS_LAZY } from '../internal-helpers/identity.js';

/**
 * A lazy view: one whose code loads when its route is first needed. `lazy()` makes it.
 *
 * @see {@link https://navrouter.dev/api/lazy/#lazy lazy}
 */
export interface Lazy<Loaded = unknown> {
  /**
   * Loads the view, once. Every later call is given the same promise, and a load that failed is tried again.
   *
   * @see {@link https://navrouter.dev/api/lazy/#lazy lazy}
   */
  (): Promise<Loaded>;
  readonly [IS_LAZY]: true;
}

/**
 * Makes a lazy view: one whose code loads when its route is first needed, alongside the route's
 * `data`. The load runs once, shared by a preload and the navigation.
 *
 * @param load - Loads the view: a dynamic import, or a promise of the view itself. A module's `default` export is taken
 *
 * @example
 * ```ts
 * { path: '/analytics', view: lazy(() => import('./views/analytics-page.js')) }
 *
 * // a named export
 * { path: '/billing', view: lazy(() => import('./views/billing.js').then((module) => module.BillingView)) }
 * ```
 *
 * @see {@link https://navrouter.dev/api/lazy/#lazy lazy}
 */
export function lazy<Loaded>(load: () => Loaded | { default: Loaded } | Promise<Loaded | { default: Loaded }>): Lazy<Loaded>;

/**
 * Whether a value is a lazy view made by `lazy()`.
 *
 * @param value - Anything
 *
 * @see {@link https://navrouter.dev/api/lazy/#islazy isLazy}
 */
export function isLazy(value: unknown): value is Lazy;
