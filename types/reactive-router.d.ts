import type { AnyRoutes } from './route-map.js';
import type { ViewContextWith } from './route-options.js';
import { Router } from './router.js';

/** A value that can be read with tracking, written, and read without tracking. */
export interface Cell<Value> {
  get(): Value;
  set(value: Value): void;
  peek(): Value;
}

/**
 * A router whose state is live: reading `current`, `page`, `pending`, `error`, `user`, or one key
 * of `params` or `query` inside a framework's reactive scope tracks it, and the reader runs again
 * when that one thing moves.
 *
 * It is the scaffold an integration for a signals framework extends. The integration supplies
 * `createSignal` and `createReaction` in its framework's terms, and an app uses the integration's
 * router and never this class.
 *
 * @see {@link https://navrouter.dev/api/reactive-router/ ReactiveRouter Documentation}
 */
export class ReactiveRouter<Routes = AnyRoutes> extends Router<Routes> {
  /** How each kind of cell tells whether it moved. */
  static equality: {
    snapshot(a: unknown, b: unknown): boolean;
    activeRoutes(a: readonly unknown[], b: readonly unknown[]): boolean;
  };

  /** The page's params, live by key: reading `params.org` tracks `org` alone. */
  params: Record<string, any>;
  /** The page's query, live by key. */
  query: Record<string, any>;

  /** Supplied by the integration: a cell in its framework's terms. */
  createSignal<Value>(initialValue: Value, options?: { equals?: (a: Value, b: Value) => boolean }): Cell<Value>;
  /** Supplied by the integration: runs `fn` now and again whenever what it read moves. Returns the dispose. */
  createReaction(fn: (isFirst: boolean) => void): () => void;
  /** Runs `fn` with nothing it reads tracked. */
  untrack<Result>(fn: () => Result): Result;
  /** Runs `fn` with its writes told as one. */
  batch<Result>(fn: () => Result): Result;
  /**
   * A view's context made live, for an integration's view to render with: reading one param, one
   * query key or one key of `data` tracks that alone. The view calls it in `create()`, renders
   * with `context`, and calls `update` with each context it is told afterwards.
   */
  liveContext(context: ViewContextWith): { context: ViewContextWith; update(context: ViewContextWith): void };
}
