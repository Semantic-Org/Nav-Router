---
title: Writing an integration
lede: Connect component rendering and signal reactivity from a UI runtime to the router.
updated: 2026-12-25
---

## The extension seam

An integration connects a UI runtime to `nav-router` through two subclasses:

- **A [`View`](/api/view/) subclass** that mounts, updates, and disposes components inside target slots
- **A [`Router`](/api/router/) or [`ReactiveRouter`](/api/reactive-router/) subclass** that sets `static View` and coordinates batching or signal tracking

:::note[Official integrations]
Official packages ship for React, Preact, Solid, Vue, and Svelte. Write a custom integration when targeting another UI runtime or internal component layer.
:::

## Subclassing View

Extend [`View`](/api/view/) and set `static place` to match how your runtime mounts into the DOM:

- **`'anchor'`** — default mode inserting boundary text nodes inside the mount or `<slot>` element and passing `target` and `anchor` to `create()`
- **`'element'`** — passes the container `element` directly to `create()`, suiting runtimes that mount a root onto a container element

Override the lifecycle methods to mount, update, and dispose components, calling `super.destroy()` last so DOM anchors clean up. When nested layouts pass children as props instead of DOM slots, override `findSlot()` so the page stays under one framework root.

## Choosing Router vs. ReactiveRouter

Pick the router base class that matches how your runtime updates components.

### Snapshot and virtual-DOM frameworks

Extend [`Router`](/api/router/) when components re-render from props or store subscriptions:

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

Subscribe to router state changes with `router.subscribe()` to drive selector hooks.

### Signal-based frameworks

Extend [`ReactiveRouter`](/api/reactive-router/) for fine-grained reactive runtimes. Call `this.router.liveContext(context)` when creating a view to wrap route values in per-key getters so reading one data field never re-renders kept parent layouts:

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

Only the members below form the public subclass and plugin contract; other fields on router and view instances are internal.

### Views

- **`static place`** — `'anchor'` by default, or `'element'` to mount onto a container element
- **`create(options)`** — mount `view` with `context` into `target`/`anchor` or `element`
- **`update(context)`** — push updated route context to the mounted component, or return a replacement `View`
- **`destroy()`** — dispose component state and call `super.destroy()` last
- **`findSlot()`** — route child views through `this.findLayout()`, falling back to `super.findSlot()` at the root mount
- **`fail(error)`** — call `super.fail(error)` first to report a render throw and swap in any `error` status view

### Routers

- **`static View`** — `View` subclass used for layouts, slots, pages, and status views
- **`batch(fn)`** — group multi-view updates; return a promise if flushing is async so scroll restoration and `onRender` wait for the DOM
- **`createSignal(value, { equals })`** — return `{ get, set, peek }` on a `ReactiveRouter` subclass
- **`createReaction(fn)`** — run `fn(isFirst)` immediately, re-run on tracked changes, and return a cleanup function
- **`untrack(fn)`** — execute `fn()` without recording reactive dependencies
- **`start()` and `stop()`** — manage resources tied to the active router lifetime

### Plugins

Wrap public lifecycle methods on `Router.prototype` and forward calls to the original method, as shown in [Writing a plugin](/guides/writing-a-plugin/):

- **`start()` and `stop()`** — attach and tear down listeners
- **`intercepted()`**, **`settled()`**, and **`failed()`** — observe navigation start, completion, and failure or cancellation
- **`applyCascade()`** and **`renderPage()`** — wrap state commits, DOM transitions, and page or loading renders
- **`onRouteCreated()`**, **`onRouteUpdated()`**, and **`onRouteDestroyed()`** — react to individual route activation, updates, and teardown

Register settings on `Router.defaults` and evaluate functional route options with `evaluateHook()`.

## Package exports

Re-export core helpers alongside a `createRouter` factory so applications import their router and navigation helpers from one package:

```js title="index.js"
import { SignalRouter, SignalView } from './router.js';

export * from 'nav-router';
export { SignalRouter, SignalView };

export const signalRouter = (options) => new SignalRouter(options);
export { signalRouter as createRouter, signalRouter as router };
```
