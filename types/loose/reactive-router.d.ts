// the reactive entry for TypeScript older than 6.0. see loose/index.d.ts for why these read nothing
import { Router } from './index.js';
import type { ViewContext } from './index.js';

export interface Cell<Value> {
  get(): Value;
  set(value: Value): void;
  peek(): Value;
}

export class ReactiveRouter<Routes = any> extends Router<Routes> {
  static equality: {
    snapshot(a: unknown, b: unknown): boolean;
    activeRoutes(a: readonly unknown[], b: readonly unknown[]): boolean;
  };
  params: Record<string, any>;
  query: Record<string, any>;
  createSignal<Value>(initialValue: Value, options?: { equals?: (a: Value, b: Value) => boolean }): Cell<Value>;
  createReaction(fn: (isFirst: boolean) => void): () => void;
  untrack<Result>(fn: () => Result): Result;
  batch<Result>(fn: () => Result): Result;
  liveContext(context: ViewContext): { context: ViewContext; update(context: ViewContext): void };
}
