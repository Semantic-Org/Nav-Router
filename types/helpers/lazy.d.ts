import { IS_LAZY } from '../internal-helpers/identity.js';

/** A view loaded on first use, made by `lazy()`. */
export interface Lazy<Loaded = unknown> {
  (): Promise<Loaded>;
  readonly [IS_LAZY]: true;
}

/**
 * Marks a thunk as a view to load on first use. The load runs once, shared by a preload and the navigation.
 *
 * @example
 * ```ts
 * { path: '/analytics', view: lazy(() => import('./views/analytics-page.js')) }
 * ```
 *
 * @see {@link https://navrouter.dev/api/lazy/ lazy Documentation}
 */
export function lazy<Loaded>(load: () => Loaded | { default: Loaded } | Promise<Loaded | { default: Loaded }>): Lazy<Loaded>;

/** Whether a value is a thunk made by `lazy()`. */
export function isLazy(value: unknown): value is Lazy;
