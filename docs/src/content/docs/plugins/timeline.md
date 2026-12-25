---
title: timeline
kind: plugin
lede: "Records navigation, guard, data, and render spans in the browser DevTools Performance panel."
import: import '@nav-router/plugins/timeline'
size: timeline
updated: 2026-12-25
---

## Usage

Import `@nav-router/plugins/timeline` before creating your router, then record a profile in the browser DevTools Performance panel while navigating through your app:

```js title="app.js"
import '@nav-router/plugins/timeline';
import { createRouter } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  routes,
});

await router.start();
```

To omit the plugin from production bundles altogether, import it dynamically in development before calling `createRouter()`:

```js title="app.js"
import { createRouter } from 'nav-router';

if (import.meta.env.DEV) {
  await import('@nav-router/plugins/timeline');
}

export const router = createRouter({ mount: '#app', routes });
await router.start();
```

## Tracks and spans

Traces appear under a dedicated DevTools track group named `router` with two tracks:

- **`navigation` track:** marks intercepted navigations and measures initial startup and each route transition through completion.
- **`cascade` track:** breaks each navigation down by phase:
  - **`router:guards`:** redirect and permission checks along with their outcome.
  - **`router:data`:** route loaders and lazy view imports.
  - **`router:render`:** DOM or framework component rendering.
  - **`router:recompute`:** in-place reactive data updates.

## Settings

Pass `timelineGroup` when creating your router:

```params
- name: timelineGroup
  type: string
  default: "'router'"
  description: Track group label in the DevTools Performance panel. Give each router a distinct name when running multiple routers on one page.
```
