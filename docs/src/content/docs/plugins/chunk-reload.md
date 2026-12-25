---
title: chunk-reload
kind: plugin
lede: "Recovers from missing lazy-loaded chunks after a new deploy by reloading the target URL once."
import: import '@nav-router/plugins/chunk-reload'
size: chunk-reload
updated: 2026-12-25
---

## Usage

When a deploy removes older content-hashed bundles from your server, open tabs from an earlier release can fail to import a [`lazy()`](/api/lazy/) route. Import the plugin before creating your router to recover with a full document load:

```js for="core" title="app.js"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./views/reports.js')),
    },
  },
});

await router.start();
```

```jsx for="react" title="routes.jsx"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from '@nav-router/react';

export const router = createRouter({
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./pages/Reports.jsx')),
    },
  },
});
```

```jsx for="preact" title="routes.jsx"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from '@nav-router/preact';

export const router = createRouter({
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./pages/Reports.jsx')),
    },
  },
});
```

```jsx for="solid" title="routes.jsx"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from '@nav-router/solid';

export const router = createRouter({
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./pages/Reports.jsx')),
    },
  },
});
```

```js for="vue" title="routes.js"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from '@nav-router/vue';

export const router = createRouter({
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./pages/Reports.vue')),
    },
  },
});
```

```js for="svelte" title="routes.js"
import '@nav-router/plugins/chunk-reload';
import { createRouter, lazy } from '@nav-router/svelte';

export const router = createRouter({
  routes: {
    reports: {
      path: '/reports',
      view: lazy(() => import('./pages/Reports.svelte')),
    },
  },
});
```

- **Lands on the destination URL:** detaches router interception and loads the target URL directly so fresh HTML and asset hashes download.
- **Tries once per URL:** records the attempted URL in `sessionStorage` so repeated failures fall through to `onError` instead of looping.
- **Skips offline failures:** leaves offline errors to your error view rather than triggering a browser offline page.
- **Ignores background preloads:** failed hover preloads from [`preload-intent`](/plugins/preload-intent/) never reload the active page.

## Settings

Pass `chunkReload` options when creating your router:

```params
- name: chunkReload
  type: object
  default: "{}"
  description: Chunk recovery options.
  options:
    - name: storageKey
      type: string
      default: "'nav-router:chunk-reload'"
      description: "`sessionStorage` key tracking the last reloaded URL so repeated failures do not loop."
    - name: reload
      type: "(url) => void"
      description: "Custom document load handler. Defaults to `location.assign(url)` or `location.reload()` when already on that URL."
```
