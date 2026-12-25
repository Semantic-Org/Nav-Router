---
title: announcer
kind: plugin
lede: "Announces each settled page change to screen readers through a hidden `aria-live` region."
import: import '@nav-router/plugins/announcer'
size: announcer
updated: 2026-12-25
---

## Usage

Intercepted single-page navigations do not always trigger a browser page-load announcement, particularly in Safari with VoiceOver. Import `@nav-router/plugins/announcer` before creating your router to append a hidden live region on startup:

```js for="core" label="app.js"
import '@nav-router/plugins/announcer';
import { createRouter } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: () => '<h1>Dashboard</h1>',
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: () => '<h1>Billing settings</h1>',
    },
  },
});

await router.start();
```

```jsx for="react" label="app.jsx"
import '@nav-router/plugins/announcer';
import { createRouter } from '@nav-router/react';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: () => <h1>Dashboard</h1>,
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: () => <h1>Billing settings</h1>,
    },
  },
});

await router.start();
```

```jsx for="preact" label="app.jsx"
import '@nav-router/plugins/announcer';
import { createRouter } from '@nav-router/preact';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: () => <h1>Dashboard</h1>,
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: () => <h1>Billing settings</h1>,
    },
  },
});

await router.start();
```

```jsx for="solid" label="app.jsx"
import '@nav-router/plugins/announcer';
import { createRouter } from '@nav-router/solid';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: () => <h1>Dashboard</h1>,
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: () => <h1>Billing settings</h1>,
    },
  },
});

await router.start();
```

```js for="vue" label="app.js"
import '@nav-router/plugins/announcer';
import { createRouter } from '@nav-router/vue';
import Billing from './Billing.vue';
import Dashboard from './Dashboard.vue';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: Dashboard,
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: Billing,
    },
  },
});

await router.start();
```

```js for="svelte" label="app.js"
import '@nav-router/plugins/announcer';
import { createRouter } from '@nav-router/svelte';
import Billing from './Billing.svelte';
import Dashboard from './Dashboard.svelte';

export const router = createRouter({
  mount: '#app',
  index: {
    title: 'Dashboard',
    view: Dashboard,
  },
  routes: {
    billing: {
      path: '/settings/billing',
      title: 'Billing settings',
      view: Billing,
    },
  },
});

await router.start();
```

- **Announces after settle:** speaks once navigation finishes so focus changes do not cut off the announcement.
- **Includes page status:** prefixes access denied, not found, or error labels onto `page.title`, falling back to the URL pathname when untitled.
- **Skips non-page updates:** stays quiet on the initial load, intermediate loading views, hash jumps, and same-title query changes.
- **Cleans up on stop:** removes the live region element when `router.stop()` runs.

## Settings

Pass `announcer` options when creating your router:

```params
- name: announcer
  type: object
  default: "{}"
  description: Live region configuration.
  options:
    - name: politeness
      type: "'polite' | 'assertive'"
      default: "'polite'"
      description: Value for the live region `aria-live` attribute.
    - name: format
      type: "(page) => string"
      description: "Builds the announced text from `router.page`. Return `''` to skip announcing a render."
```

Provide a custom formatter when your app follows a specific screen-reader phrasing:

```js title="app.js"
const router = createRouter({
  announcer: {
    format: (page) => (page.title ? `Showing ${page.title}` : ''),
  },
  routes,
});
```
