---
title: preload-intent
kind: plugin
lede: "Preloads lazy route views on pointer or keyboard link intent and adds `preload()`."
import: import '@nav-router/plugins/preload-intent'
size: preload-intent
updated: 2026-12-25
---

## Usage

Pair this plugin with [`lazy()`](/api/lazy/) so code-split views begin downloading as soon as a user hovers, focuses, or touches a link:

```js for="core" label="app.js"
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

```jsx for="react" label="routes.jsx"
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

```jsx for="preact" label="routes.jsx"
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

```jsx for="solid" label="routes.jsx"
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

```js for="vue" label="routes.js"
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

```js for="svelte" label="routes.js"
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

- **Tracks link intent:** listens for pointer hover, keyboard focus, and touch start on same-origin links matching a route.
- **Warms view chunks only:** loads `lazy()` views, layouts, and named slots while leaving guards and `data` for actual navigation.
- **Honors Data Saver:** skips automatic preloading when `navigator.connection.saveData` is enabled.
- **Ignores external links:** skips cross-origin URLs, `download` links, `rel="external"`, and links targeting another window.

## Methods

:::entry
### `preload()` :kind[method]

```js signature
await router.preload(target, args?)
await preload(target, args?)
```

Loads lazy views and layouts along a matched route chain without navigating. Import from `@nav-router/plugins/preload-intent` to call it on the active router and enable automatic link preloading.

Importing from `@nav-router/plugins` instead registers manual preloading without attaching hover or focus listeners.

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

**Example**

```js title="dashboard.js"
import { preload } from '@nav-router/plugins/preload-intent';

// Warm the editor chunk while the user reads the overview
preload('project-editor', { org: 'acme', id: 42 });
```
:::
