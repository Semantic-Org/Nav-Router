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

Base [Router](/api/router/) subclass for signal-based frameworks. Wire its signal primitives to your reactivity runtime and pair it with a view adapter using [liveContext()](#livecontext).

Inherits all [Router](/api/router/) settings and navigation methods.
:::

## Reactive state and hooks

Tracks router state and active route hooks through signals:

- **Router properties** — Reading fields such as `page` or `pending` inside an effect or template subscribes to updates.
- **Per-key parameters** — `router.params` and `router.query` track individual keys so readers wake only when their accessed key changes.
- **Live route hooks** — Guards, `data`, `title`, and plugin hooks run inside `createReaction()` and re-evaluate in place when a tracked signal changes:
  - **`data`** updates changed keys per property, or shows the not-found view when returning `notFound()`.
  - **`permission`** enters a previously forbidden route when granted, or redirects and shows the forbidden view when revoked.
  - **`redirect`** replaces the current URL when it resolves to a target.
  - **`title`** updates the active page title and `document.title`.

## View context

:::entry
### `liveContext()` :kind[method]

```js signature
const { context, update } = router.liveContext(initialContext)
```

Wraps a render context in per-key reactive getters for route parameters, query values, loaded data, and page state. Call it inside [View.create()](/api/view/#create) and forward subsequent updates to `update`:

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

Implement these methods on a subclass to connect your signal runtime:

:::entry
### `createSignal()` :kind[method]

```js signature
createSignal(initialValue, { equals }?)
```

**Required.** Creates a reactive cell initialized to the given value, using the supplied equality check to skip unchanged writes. Return `{ get, set, peek }` for tracked reads, writes, and untracked reads.
:::

:::entry
### `createReaction()` :kind[method]

```js signature
createReaction(fn)
```

**Required.** Runs `fn(true)` synchronously on creation, tracks signals read during execution, and re-runs `fn(false)` when any tracked signal changes. Return a cleanup function that stops future runs.
:::

:::entry
### `untrack()` :kind[method]

```js signature
untrack(fn)
```

Runs `fn()` without recording signal dependencies and returns its result. Calls the function directly unless overridden.
:::

:::entry
### `batch()` :kind[method]

```js signature
batch(fn)
```

Coalesces multiple signal writes inside `fn()` into a single flush and returns its result. Calls the function directly unless overridden.
:::
