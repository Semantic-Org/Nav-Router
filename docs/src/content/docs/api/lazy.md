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

Wraps a `() => import(...)` loader for code-splitting route views, layouts, slots, or status views.

Plain functions are already valid views and components, so the router never invokes an unmarked function to probe for a Promise. Wrapping a dynamic import in `lazy()` tells the router to fetch and unwrap the module before rendering:

- **Parallel with route data** — Matched lazy chunks download alongside `data` loaders instead of waiting for fetches to settle.
- **Loaded once** — Resolved modules are cached across preloads and navigations, and cleared on failure so the next navigation retries. Pair with [`chunk-reload`](/plugins/chunk-reload/) to recover from stale deploy assets.
- **Default or named exports** — Unwraps `module.default` automatically, or uses the value returned when you select a named export with `.then()`.

**Example**

```js title="routes.js"
import { createRouter, lazy } from 'nav-router';

const app = createRouter({
  mount: '#app',
  layout: lazy(() => import('./layouts/app-shell.js')),
  statusViews: {
    notFound: lazy(() => import('./views/not-found.js')),
  },
  routes: [
    // Default export (`export default function AnalyticsView() {}`)
    {
      name: 'analytics',
      path: '/analytics',
      view: lazy(() => import('./views/analytics.js')),
    },
    // Named export (`export function BillingView() {}`)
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

Checks whether `value` is a lazy view loader created by `lazy()`.
:::
