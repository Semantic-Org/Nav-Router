---
title: Writing an integration
lede: This guide covers how framework packages connect component rendering and signal reactivity to the router.
updated: 2026-12-25
---

## The extension seam

A framework integration connects your UI runtime to the router through two classes:

- **A [`View`](/api/view/) subclass** that mounts, updates, and disposes framework components inside their target slots
- **A [`Router`](/api/router/) or [`ReactiveRouter`](/api/reactive-router/) subclass** that assigns `static View` and coordinates batching or signal tracking

:::note[Official integrations]
Official packages already ship for React, Preact, Solid, Vue, and Svelte. Write a custom integration when targeting another UI runtime or an internal component layer.
:::

## Subclassing View

Extend [`View`](/api/view/) and set `static place` to match how your framework mounts into the DOM:

- **`'anchor'`** — the default mode used by `DomView`, inserting empty boundary text nodes inside the mount or `<slot>` element and passing `target` and `anchor` to `create()`
- **`'element'`** — hands the container `element` directly to `create()` without text anchors, fitting component runtimes that mount a root onto a container element

Add the view lifecycle methods on your subclass:

- **`create(options)`** — receives `view`, `context`, `target`, `anchor`, and `element`, and mounts the component
- **`update(context)`** — delivers updated route context to the mounted component, or returns a replacement `View` instance
- **`destroy()`** — disposes framework state and calls `super.destroy()` last so `View` removes DOM anchors and restores `<slot>` fallback nodes
- **`findSlot()`** — optional hook for frameworks whose nested layouts pass child views as component props rather than DOM `<slot>` elements

For example, `@nav-router/react` returns the parent layout view when finding a child slot, keeping the entire page under one React root so context flows across nested layouts.

## Choosing Router vs. ReactiveRouter

Pick the router base class that matches how your framework updates rendered components.

### Snapshot and virtual-DOM frameworks

Extend [`Router`](/api/router/) when components re-render from immutable props or external store subscriptions:

```js title="custom-router.js"
import { Router, View } from 'nav-router';

export class CustomView extends View {
  static place = 'element';

  create({ view, context, element }) {
    this.mountRoot = mountFrameworkRoot(element, view, context);
  }

  update(context) {
    this.mountRoot.render(context);
  }

  destroy() {
    this.mountRoot.unmount();
    super.destroy();
  }
}

export class CustomRouter extends Router {
  static View = CustomView;

  batch(fn) {
    return flushFrameworkUpdates(fn);
  }
}
```

Override `batch(fn)` when multi-view updates should flush together, and subscribe to router updates with `router.subscribe()` to power selector hooks.

### Signal-based frameworks

Extend [`ReactiveRouter`](/api/reactive-router/) from `nav-router/reactive` when your framework tracks fine-grained signals. Add the four reactivity primitives on your router subclass:

- **`createSignal(value, { equals })`** — returns `{ get, set, peek }` using the provided `equals` comparator
- **`createReaction(fn)`** — runs `fn(isFirst)` immediately and re-runs whenever tracked reads change, returning a cleanup function
- **`untrack(fn)`** — executes `fn()` without recording signal dependencies
- **`batch(fn)`** — coalesces multiple signal writes inside `fn()`

Inside your view's `create()` method, call `this.router.liveContext(context)` to wrap route values in per-key reactive getters so reading a single data property never re-renders kept parent layouts:

```js title="signal-router.js"
import { View } from 'nav-router';
import { ReactiveRouter } from 'nav-router/reactive';

export class SignalView extends View {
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

export class SignalRouter extends ReactiveRouter {
  static View = SignalView;

  createSignal(initialValue, { equals }) { /* return { get, set, peek } */ }
  createReaction(fn) { /* run fn(isFirst), return dispose */ }
  untrack(fn) { /* run fn untracked */ }
  batch(fn) { /* batch writes in fn */ }
}
```

## Extension points

These methods and properties form the supported extension surface for custom integrations and plugins. Unlisted fields on router and view instances are internal implementation details.

### Views

Override these members on your `View` subclass:

- **`static place`** — set to `'element'` when your runtime mounts onto a dedicated container element
- **`create()`** — mount the component into its target slot
- **`update()`** — pass updated route context to the mounted component
- **`destroy()`** — unmount the component and call `super.destroy()` last
- **`findSlot()`** — route child views through component props using `this.findLayout()`, falling back to `super.findSlot()` at the root mount
- **`fail(error)`** — detach a view that threw during rendering; call `super.fail(error)` first to report the error and swap in any error status view

### Routers

Override these members on your router subclass:

- **`static View`** — assign the `View` subclass used to render layouts, slots, pages, and status views
- **`batch(fn)`** — group multi-view updates into one render, returning a promise when your runtime flushes asynchronously so scroll restoration and `onRender` wait for the DOM
- **`createSignal()` and `createReaction()`** — connect your runtime's reactive primitives on a `ReactiveRouter` subclass
- **`untrack(fn)`** — run callbacks without tracking reactive reads
- **`start()` and `stop()`** — manage resources tied to the started router lifetime

### Plugins

Wrap these public lifecycle methods on `Router.prototype` and forward arguments to the original implementation, as shown in [Writing a plugin](/guides/writing-a-plugin/):

- **`start()` and `stop()`** — attach and clean up listeners or resources
- **`intercepted()`**, **`settled()`**, and **`failed()`** — observe navigation start, completion, and failure or cancellation
- **`applyCascade()`** — wrap page state commits and DOM transitions
- **`renderPage()`** — run logic around page and loading view renders
- **`onRouteCreated()`**, **`onRouteUpdated()`**, and **`onRouteDestroyed()`** — track individual route activation, updates, and teardown

Register plugin settings on `Router.defaults` and evaluate functional route options through `evaluateHook()`.

## Package exports

Re-export `nav-router` alongside a `createRouter` factory so applications import their router and navigation helpers from one package:

```js title="index.js"
export * from 'nav-router';
export { SignalRouter, SignalView };

export const signalRouter = (options) => new SignalRouter(options);
export { signalRouter as createRouter, signalRouter as router };
```
