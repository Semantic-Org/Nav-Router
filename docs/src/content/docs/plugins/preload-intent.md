---
title: preload-intent
kind: plugin
lede: "Preloads lazy route views on pointer or keyboard link intent and adds `preload()`."
import: import '@nav-router/plugins/preload-intent'
size: preload-intent
updated: 2026-12-25
---

## Usage

Pair this plugin with [`lazy()`](/api/lazy/) so code-split views begin downloading when a user hovers, focuses, or touches a link:

```js for="core" title="app.js"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./views/analytics.js')),
    },
  },
});

await router.start();
```

```jsx for="react" title="routes.jsx"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from '@nav-router/react';

export const router = createRouter({
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./pages/Analytics.jsx')),
    },
  },
});
```

```jsx for="preact" title="routes.jsx"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from '@nav-router/preact';

export const router = createRouter({
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./pages/Analytics.jsx')),
    },
  },
});
```

```jsx for="solid" title="routes.jsx"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from '@nav-router/solid';

export const router = createRouter({
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./pages/Analytics.jsx')),
    },
  },
});
```

```js for="vue" title="routes.js"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from '@nav-router/vue';

export const router = createRouter({
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./pages/Analytics.vue')),
    },
  },
});
```

```js for="svelte" title="routes.js"
import '@nav-router/plugins/preload-intent';
import { createRouter, lazy } from '@nav-router/svelte';

export const router = createRouter({
  routes: {
    analytics: {
      path: '/teams/:org/analytics',
      view: lazy(() => import('./pages/Analytics.svelte')),
    },
  },
});
```

- **Tracks link intent:** listens for pointer hover, keyboard focus, and touch start on matching same-origin links.
- **Warms view chunks only:** loads `lazy()` views, layouts, and named slots while leaving guards and `data` for navigation.
- **Honors Data Saver:** skips link preloading when `navigator.connection.saveData` is enabled.
- **Ignores external links:** skips cross-origin URLs, `download` links, `rel="external"`, and links targeting another window.

## Methods

:::entry
### `preload()` :kind[method]

```js signature
await router.preload(target, args?)
await preload(target, args?)
```

Loads lazy views and layouts along a matched route chain without navigating. Import from `@nav-router/plugins` instead when you want manual preloading without hover or focus listeners.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Route name, `Route` instance, or URL path.
- name: args
  type: object
  default: "{}"
  description: Path parameters when `target` names a parameterized route.
```

```js title="dashboard.js"
import { preload } from '@nav-router/plugins/preload-intent';

preload('project-editor', { org: 'acme', id: 42 });
```
:::
