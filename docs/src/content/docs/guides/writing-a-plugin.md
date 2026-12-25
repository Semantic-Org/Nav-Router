---
title: Writing a plugin
lede: Extend router lifecycle hooks and package reusable behavior as a side-effect module.
updated: 2026-12-25
---

## Side-effect modules

A [plugin](/plugins/) is a side-effect module that wraps methods on `Router.prototype`. Because every framework router inherits from core, one plugin works across all integrations:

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

- **Forward with `.call(this, ...)`** using the saved method reference so multiple plugins compose in import order
- **Skip loading renders** when targeting settled pages, since `renderPage()` also runs while `page.status` is `'loading'`

## Router settings and route options

Keys present on `Router.defaults` become router settings, while extra properties on a route definition copy onto the [route](/api/route/) instance:

```js title="analytics.js"
const defaults = { endpoint: '/api/events' };
Router.defaults.analytics ??= {};

const getSettings = (router) => ({ ...defaults, ...router.config.analytics });

function isTrackable(page) {
  return page.activeRoutes?.every(({ route }) => route.track !== false) ?? true;
}
```

Import the plugin before creating your router:

```js for="core" title="app.js"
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

```jsx for="react" title="app.jsx"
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

```jsx for="preact" title="app.jsx"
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

```jsx for="solid" title="app.jsx"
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

```js for="vue" title="app.js"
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

```js for="svelte" title="app.js"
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

Wrap only the prototype methods your plugin needs:

- **`start()` and `stop()`** — attach or remove listeners and resources tied to the router lifetime
- **`intercepted(matched, event)`** — run when navigation starts, paired with `settled(event)` and `failed(error, event)` as in [`announcer`](/plugins/announcer/) and [`timeline`](/plugins/timeline/)
- **`applyCascade()`** — wrap the state commit and DOM swap, as [`view-transitions`](/plugins/view-transitions/) does with `document.startViewTransition()`
- **`renderPage(page, event)`** — run before or after each page or loading view renders
- **`onRouteCreated()`, `onRouteUpdated()`, and `onRouteDestroyed()`** — react as individual routes enter, update, or leave the active page

Wrap `Navigator.prototype` methods instead when listening for link hover or focus events, as in [`preload-intent`](/plugins/preload-intent/).

## Reactive route hooks

Evaluate functional route options through `this.evaluateHook()` inside route lifecycle hooks:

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

Static values pass through unchanged, and plain routers call the function once with the route's view context. On [`ReactiveRouter`](/api/reactive-router/), `evaluateHook()` tracks signals and data keys read inside the hook and invokes your change callback whenever they update.

## Cleaning up per-router state

Store per-router state in a `WeakMap` so multiple routers in tests stay isolated, and release listeners when the router stops:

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
