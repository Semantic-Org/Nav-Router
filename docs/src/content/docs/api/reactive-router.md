---
title: ReactiveRouter
kind: class
lede: Extends Router with signal-backed state and live route hooks for fine-grained reactive frameworks.
import: import { ReactiveRouter } from 'nav-router/reactive'
updated: 2026-12-25
---

:::entry
### `ReactiveRouter` :kind[class]

```js signature
class CustomRouter extends ReactiveRouter {
  static View = CustomView;
  createSignal(initialValue, { equals }) { /* ... */ }
  createReaction(fn) { /* ... */ }
}
```

Base [`Router`](/api/router/) subclass for fine-grained signal frameworks. Wire its signal primitives to your reactivity runtime and pair it with a view adapter using [`liveContext()`](#livecontext).

Every setting and navigation method from [`Router`](/api/router/) works unchanged.
:::

## Reactive state and hooks

Makes router state and route hooks reactive without manual subscriptions:

- **Router properties** — Reading state fields such as `page` or `pending` inside an effect or template tracks updates automatically.
- **Per-key parameters** — `router.params` and `router.query` track individual keys so readers wake only when their accessed key changes.
- **Live route hooks** — Guards, `data`, `title`, and plugin hooks run inside `createReaction()` and re-evaluate in place whenever a tracked signal changes:
  - **`data`** updates changed keys per property, or shows the not-found view when it returns `notFound()`.
  - **`permission`** enters a previously forbidden route when access is granted, or redirects and shows the forbidden view when revoked.
  - **`redirect`** replaces the current URL when it resolves to a target.
  - **`title`** updates the active page title and `document.title`.

## View context

:::entry
### `liveContext()` :kind[method]

```js signature
const { context, update } = router.liveContext(initialContext)
```

Wraps a view render context in per-key reactive getters for route parameters, query values, loaded data, and page state. Call it inside [`View.create()`](/api/view/#create) and forward subsequent updates to the returned `update` callback:

```js
class SignalView extends View {
  create({ view, context, target, anchor }) {
    const { context: props, update } = this.router.liveContext(context);
    this.tell = update;
    this.dispose = mountComponent(view, props, target, anchor);
  }

  update(context) {
    this.tell(context);
  }

  destroy() {
    this.dispose?.();
    super.destroy();
  }
}
```
:::

## Signal primitives

Implement these methods on a `ReactiveRouter` subclass to wire your framework's signal runtime:

:::entry
### `createSignal()` :kind[method]

```js signature
createSignal(initialValue, { equals }?)
```

**Required.** Creates a reactive cell initialized to `initialValue`, using the supplied equality check to skip unchanged writes. Return `{ get, set, peek }` to read with tracking, write a new value, and read without tracking.
:::

:::entry
### `createReaction()` :kind[method]

```js signature
createReaction(fn)
```

**Required.** Runs `fn(true)` synchronously on creation, tracks signals read during execution, and re-runs `fn(false)` whenever a tracked signal changes. Return a cleanup function that stops future runs.
:::

:::entry
### `untrack()` :kind[method]

```js signature
untrack(fn)
```

Runs `fn()` without recording signal dependencies and returns its result. Defaults to calling the function directly until overridden by your signal runtime.
:::

:::entry
### `batch()` :kind[method]

```js signature
batch(fn)
```

Coalesces multiple signal writes inside `fn()` into a single update flush and returns the result. Defaults to calling the function directly until overridden by your signal runtime.
:::
