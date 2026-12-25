---
title: Writing a plugin
lede: This guide covers how to extend router lifecycle hooks and package reusable behavior as a plugin module.
updated: 2026-12-25
---

## Side-effect modules

Every official [plugin](/plugins/) is a side-effect module that wraps methods on `Router.prototype`. Because every framework router inherits from [`Router`](/api/router/), one plugin works across all integrations.

Here is a minimal analytics plugin that reports settled page views:

```js title="analytics.js"
import { Router } from 'nav-router';

Router.defaults.analytics ??= {};

const proto = Router.prototype;
const { renderPage } = proto;

proto.renderPage = async function(page, event = null) {
  await renderPage.call(this, page, event);
  if (!page || page.status === 'loading') {
    return;
  }
  this.config.analytics.track?.(page.url, page.title);
};
```

Keep two rules in mind whenever you wrap a prototype method:

- **Delegate with `.call(this, ...)`** using the saved method reference so multiple plugins compose in import order
- **Skip loading renders** when your logic targets settled pages, since `renderPage()` also runs while `page.status` is `'loading'`

## Router settings and route options

Keys declared on `Router.defaults` become router settings on `this.config`, while remaining keys configure the root [route](/api/route/):

- **Router settings** — initialize your namespace on `Router.defaults` with `??=` and merge nested defaults when reading `this.config`
- **Custom route options** — extra properties on any route definition copy onto its `Route` instance, where you can inspect `page.activeRoutes` from root to leaf

```js title="analytics.js"
const defaults = { endpoint: '/api/events' };
Router.defaults.analytics ??= {};

const getSettings = (router) => ({ ...defaults, ...router.config.analytics });

function isTrackable(page) {
  return page.activeRoutes?.every(({ route }) => route.track !== false) ?? true;
}
```

Import the plugin once at startup before calling `createRouter()`:

```js for="core" label="Vanilla JS"
// app.js
import './analytics.js';
import { createRouter } from 'nav-router';
import { HomeView, PreviewView } from './views.js';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: HomeView },
    { name: 'preview', path: '/preview/:id', track: false, view: PreviewView },
  ],
});

await app.start();
```

```jsx for="react" label="React"
// app.jsx
import './analytics.js';
import { createRouter } from '@nav-router/react';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: () => <h1>Home</h1> },
    { name: 'preview', path: '/preview/:id', track: false, view: () => <h1>Preview</h1> },
  ],
});

await app.start();
```

```jsx for="preact" label="Preact"
// app.jsx
import './analytics.js';
import { createRouter } from '@nav-router/preact';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: () => <h1>Home</h1> },
    { name: 'preview', path: '/preview/:id', track: false, view: () => <h1>Preview</h1> },
  ],
});

await app.start();
```

```jsx for="solid" label="Solid"
// app.jsx
import './analytics.js';
import { createRouter } from '@nav-router/solid';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: () => <h1>Home</h1> },
    { name: 'preview', path: '/preview/:id', track: false, view: () => <h1>Preview</h1> },
  ],
});

await app.start();
```

```js for="vue" label="Vue"
// app.js
import './analytics.js';
import { createRouter } from '@nav-router/vue';
import HomeView from './HomeView.vue';
import PreviewView from './PreviewView.vue';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: HomeView },
    { name: 'preview', path: '/preview/:id', track: false, view: PreviewView },
  ],
});

await app.start();
```

```js for="svelte" label="Svelte"
// app.js
import './analytics.js';
import { createRouter } from '@nav-router/svelte';
import HomeView from './HomeView.svelte';
import PreviewView from './PreviewView.svelte';

const app = createRouter({
  mount: '#app',
  analytics: { endpoint: '/collect' },
  routes: [
    { name: 'home', path: '/', view: HomeView },
    { name: 'preview', path: '/preview/:id', track: false, view: PreviewView },
  ],
});

await app.start();
```

## Choosing a lifecycle seam

Wrap only the prototype methods your feature needs:

- **`start()` and `stop()`** — attach or remove document listeners and resources alongside the router lifetime
- **`intercepted(matched, event)`** — run as soon as a navigation starts, paired with `settled(event)` and `failed(error, event)` as in [`announcer`](/plugins/announcer/) and [`timeline`](/plugins/timeline/)
- **`applyCascade(matched, resolved, event)`** — wrap the state commit and DOM swap, as [`view-transitions`](/plugins/view-transitions/) does with `document.startViewTransition()`
- **`renderPage(page, event)`** — run right before or after each page or loading view renders
- **`onRouteCreated()`, `onRouteUpdated()`, and `onRouteDestroyed()`** — react when individual routes enter, update in place, or leave the active page

You can also add helper methods to `Router.prototype`, or wrap `Navigator.prototype` lifecycle methods when listening for link hover and focus events.

## Reactive route hooks

When a custom route option accepts a function of route state, evaluate it through `this.evaluateHook()` inside route lifecycle hooks:

```js title="meta-plugin.js"
const proto = Router.prototype;
const { onRouteCreated, onRouteUpdated, onRouteDestroyed } = proto;

proto.evaluateMeta = function(route) {
  const value = this.evaluateHook(route, route.meta, route.viewContext(this.page), {
    kind: 'data',
    changed: (next) => Promise.resolve(next).then((resolved) => this.applyMeta(route, resolved)),
  });
  Promise.resolve(value).then((resolved) => this.applyMeta(route, resolved));
};

proto.onRouteCreated = function(route, context) {
  if (route.meta !== undefined) {
    this.evaluateMeta(route);
  }
  return onRouteCreated.call(this, route, context);
};

proto.onRouteUpdated = function(route, context) {
  if (route.meta !== undefined) {
    this.evaluateMeta(route);
  }
  return onRouteUpdated.call(this, route, context);
};

proto.onRouteDestroyed = function(route, context) {
  this.clearMeta(route);
  return onRouteDestroyed.call(this, route, context);
};
```

- **Static values** pass through `evaluateHook()` unchanged
- **Plain `Router` instances** invoke the function once with the route's view context
- **[`ReactiveRouter`](/api/reactive-router/) instances** track reactive signals and data keys read inside the hook, calling `changed(next)` whenever a dependency updates while the route stays active

## Cleaning up per-router state

Store per-instance state in a `WeakMap` keyed by the router instance rather than module globals so multiple routers in tests stay isolated. Release all listeners inside `stop()`:

```js title="online-reload.js"
import { Router } from 'nav-router';

const controllers = new WeakMap();
const proto = Router.prototype;
const { start, stop } = proto;

proto.start = function(options) {
  const controller = new AbortController();
  controllers.set(this, controller);
  window.addEventListener('online', () => {
    if (this.error) {
      this.reload();
    }
  }, { signal: controller.signal });
  return start.call(this, options);
};

proto.stop = function() {
  controllers.get(this)?.abort();
  controllers.delete(this);
  return stop.call(this);
};
```
