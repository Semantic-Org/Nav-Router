import type { AnyRoutes } from './route-map.js';
import type { ViewContextWith } from './route-options.js';
import { Router } from './router.js';

/**
 * A reactive value, in the three verbs the router needs of any framework's signal. It is what
 * `createSignal()` returns.
 *
 * @see {@link https://navrouter.dev/api/reactive-router/#createsignal createSignal}
 */
export interface Cell<Value> {
  /**
   * Reads the value, and tracks the read.
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#createsignal createSignal}
   */
  get(): Value;
  /**
   * Writes a new value.
   *
   * @param value - The value to hold now
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#createsignal createSignal}
   */
  set(value: Value): void;
  /**
   * Reads the value without tracking the read.
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#createsignal createSignal}
   */
  peek(): Value;
}

/**
 * A router whose state is reactive: reading `current`, `page`, `pending`, `error`, `user`, or one
 * key of `params` or `query` inside a framework's reactive scope tracks it, and the reader runs
 * again when that one thing changes.
 *
 * It is the class an integration for a signals framework extends. The integration supplies
 * `createSignal` and `createReaction` in its framework's terms, and an app uses the integration's
 * router and never this class.
 *
 * @example
 * ```js
 * class MyRouter extends ReactiveRouter {
 *   static View = MyView;
 *   createSignal(initialValue, { equals }) { ... }
 *   createReaction(fn) { ... }
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/reactive-router/ ReactiveRouter Documentation}
 */
export class ReactiveRouter<Routes = AnyRoutes> extends Router<Routes> {
  /** How each kind of state tells whether it has changed. */
  static equality: {
    snapshot(a: unknown, b: unknown): boolean;
    activeRoutes(a: readonly unknown[], b: readonly unknown[]): boolean;
  };

  /** The page's params, reactive by key: reading `params.org` tracks `org` alone. */
  params: Record<string, any>;
  /** The page's query, reactive by key. */
  query: Record<string, any>;

  /**
   * An extension point, supplied by the integration: a reactive value in its framework's terms.
   *
   * @param initialValue - The value it starts with
   * @param options - `equals` says whether a write changes nothing, and is then skipped
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#createsignal createSignal}
   */
  createSignal<Value>(initialValue: Value, options?: { equals?: (a: Value, b: Value) => boolean }): Cell<Value>;
  /**
   * An extension point, supplied by the integration: runs `fn` now, and again whenever what it
   * read changes. Returns a function that stops it.
   *
   * @param fn - The function to run. `isFirst` is `true` for the first run alone
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#createreaction createReaction}
   */
  createReaction(fn: (isFirst: boolean) => void): () => void;
  /**
   * An extension point: runs `fn` with nothing it reads tracked. It calls `fn` and no more until
   * the integration supplies its framework's own.
   *
   * @param fn - The reads to run without tracking
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#untrack untrack}
   */
  untrack<Result>(fn: () => Result): Result;
  /**
   * An extension point: runs `fn` so that everything it writes is one update. It calls `fn` and
   * then `rendered()`, as `Router` does, until the integration supplies its framework's own.
   *
   * @param fn - The writes to run as one
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#batch batch}
   */
  batch<Result>(fn: () => Result): Result;
  /**
   * A view's context made reactive, for an integration's view to render with: reading one param,
   * one query key or one key of `data` tracks that alone. The view calls it in `create()`, renders
   * with `context`, and calls `update` with each context it is given afterwards.
   *
   * @param context - The context the view was created with
   *
   * @example
   * ```js
   * create({ view, context, target, anchor }) {
   *   const { context: props, update } = this.router.liveContext(context);
   *   this.tell = update;
   *   this.dispose = mountComponent(view, props, target, anchor);
   * }
   * ```
   *
   * @see {@link https://navrouter.dev/api/reactive-router/#livecontext liveContext}
   */
  liveContext(context: ViewContextWith): { context: ViewContextWith; update(context: ViewContextWith): void };
}
