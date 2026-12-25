---
title: lazy()
kind: function
lede: Wraps a dynamic import so route views and layouts load on demand as separate chunks.
import: import { lazy, isLazy } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `lazy()` :kind[function]

```js signature
lazy(load)
```

Wraps a dynamic `import()` loader for code-splitting route views, layouts, slots, or status views. Because plain functions are valid views, the router only awaits and unwraps marked loaders:

- **Parallel with route data** — Matched chunks download alongside `data` loaders.
- **Cached once loaded** — Resolved modules stay cached across preloads and navigations, and clear on failure so the next visit retries. Pair with [`chunk-reload`](/plugins/chunk-reload/) to recover from stale deploy assets.
- **Default or named exports** — Unwraps `module.default`, or uses the value returned from `.then()`.

```js title="routes.js"
import { createRouter, lazy } from 'nav-router';

const app = createRouter({
  mount: '#app',
  layout: lazy(() => import('./layouts/app-shell.js')),
  statusViews: {
    notFound: lazy(() => import('./views/not-found.js')),
  },
  routes: [
    {
      name: 'analytics',
      path: '/analytics',
      view: lazy(() => import('./views/analytics.js')),
    },
    {
      name: 'billing',
      path: '/settings/billing',
      view: lazy(() => import('./views/billing.js').then((m) => m.BillingView)),
    },
  ],
});
```
:::

:::entry
### `isLazy()` :kind[function]

```js signature
isLazy(value)
```

Returns true when the given value is a loader created by `lazy()`.
:::
