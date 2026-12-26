---
title: view-transitions
kind: plugin
lede: "Wraps settled page renders in `document.startViewTransition()` so outgoing and incoming views animate with CSS."
import: import '@nav-router/plugins/view-transitions'
size: view-transitions
updated: 2026-12-25
---

## Usage

Import the plugin before creating your router:

```js for="core" title="app.js"
import '@nav-router/plugins/view-transitions';
import { createRouter } from 'nav-router';
import { ProjectDetail, ProjectsList } from './views.js';

export const router = createRouter({
  mount: '#app',
  layout: () => `
    <header class="site-header"><a href="/projects">Projects</a></header>
    <main><slot></slot></main>
  `,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

```jsx for="react" title="app.jsx"
import '@nav-router/plugins/view-transitions';
import { createRouter } from '@nav-router/react';
import { ProjectDetail, ProjectsList } from './views.jsx';

function Layout({ children }) {
  return (
    <>
      <header className="site-header"><a href="/projects">Projects</a></header>
      <main>{children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: Layout,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

```jsx for="preact" title="app.jsx"
import '@nav-router/plugins/view-transitions';
import { createRouter } from '@nav-router/preact';
import { ProjectDetail, ProjectsList } from './views.jsx';

function Layout({ children }) {
  return (
    <>
      <header class="site-header"><a href="/projects">Projects</a></header>
      <main>{children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: Layout,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

```jsx for="solid" title="app.jsx"
import '@nav-router/plugins/view-transitions';
import { createRouter } from '@nav-router/solid';
import { ProjectDetail, ProjectsList } from './views.jsx';

function Layout(props) {
  return (
    <>
      <header class="site-header"><a href="/projects">Projects</a></header>
      <main>{props.children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: Layout,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

```js for="vue" title="app.js"
import '@nav-router/plugins/view-transitions';
import { createRouter } from '@nav-router/vue';
import Layout from './Layout.vue';
import ProjectDetail from './ProjectDetail.vue';
import ProjectsList from './ProjectsList.vue';

export const router = createRouter({
  mount: '#app',
  layout: Layout,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

```js for="svelte" title="app.js"
import '@nav-router/plugins/view-transitions';
import { createRouter } from '@nav-router/svelte';
import Layout from './Layout.svelte';
import ProjectDetail from './ProjectDetail.svelte';
import ProjectsList from './ProjectsList.svelte';

export const router = createRouter({
  mount: '#app',
  layout: Layout,
  routes: {
    projects: { path: '/projects', view: ProjectsList },
    project: { path: '/projects/:slug', view: ProjectDetail },
  },
});

await router.start();
```

Browsers cross-fade the root document by default. Assign `view-transition-name` in CSS to keep shared headers stationary or morph matching elements between pages:

```css title="styles.css"
.site-header {
  view-transition-name: site-header;
}

@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

- **Settled renders only:** loading views swap without starting a transition, and the snapshot runs once the destination page is ready.
- **No duplicate animations:** skips the initial startup render and browser-animated swipe gestures.
- **Graceful fallback:** renders normally in browsers without View Transitions support.
- **Fast clicks skip animations:** starting a new navigation mid-animation calls `skipTransition()` immediately.
- **Slow renders skip animations:** renders exceeding 100 ms skip the transition so pointer input stays responsive.

## Settings

Pass `viewTransitions` options when creating your router:

```params
- name: viewTransitions
  type: object
  default: "{}"
  description: View transition timing options.
  options:
    - name: waitFor
      type: "'updateCallbackDone' | 'finished'"
      default: "'updateCallbackDone'"
      description: "Controls when the navigation handler settles. `'updateCallbackDone'` runs scroll and focus reset as soon as the new DOM renders, so the page animates in at its place, while `'finished'` holds them until the animation ends."
```
