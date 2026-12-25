---
title: chunk-reload
kind: plugin
lede: "Recovers from missing lazy-loaded chunks after a new deploy by reloading the target URL once."
import: import '@nav-router/plugins/chunk-reload'
size: chunk-reload
updated: 2026-12-25
---

## Usage

Bundlers stamp code-split chunks with content hashes. When a fresh deploy removes older files from your server, open tabs from an earlier release can hit a failed module import on a [`lazy()`](/api/lazy/) route.

Import `@nav-router/plugins/chunk-reload` before creating your router to recover automatically with a full document load:

```js for="core" label="app.js"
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

```jsx for="react" label="routes.jsx"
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

```jsx for="preact" label="routes.jsx"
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

```jsx for="solid" label="routes.jsx"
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

```js for="vue" label="routes.js"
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

```js for="svelte" label="routes.js"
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

- **Lands on the destination URL:** detaches router interception and navigates the document directly to the target URL so fresh HTML and asset hashes load.
- **Tries at most once per URL:** records the attempted URL in `sessionStorage` before reloading so repeated failures fall through to `onError` instead of looping.
- **Skips offline failures:** leaves errors while offline to your app's error view rather than triggering a browser offline screen.
- **Ignores background preloads:** failed hover preloads from [`preload-intent`](/plugins/preload-intent/) never reload the current page.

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
      description: "Custom document load handler. Defaults to `location.assign(url)` or `location.reload()` when already on that URL. Custom handlers must perform a full document navigation."
```
