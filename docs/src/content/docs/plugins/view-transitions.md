---
title: view-transitions
kind: plugin
lede: "Wraps settled page renders in `document.startViewTransition()` so outgoing and incoming views animate with CSS."
import: import '@nav-router/plugins/view-transitions'
size: view-transitions
updated: 2026-12-25
---

## Usage

Import `@nav-router/plugins/view-transitions` before creating your router:

```js for="core" label="app.js"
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

```jsx for="react" label="app.jsx"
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

```jsx for="preact" label="app.jsx"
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

```jsx for="solid" label="app.jsx"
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

```js for="vue" label="app.js"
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

```js for="svelte" label="app.js"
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

- **Settled renders only:** intermediate loading views swap without starting a transition, and the snapshot runs once the destination page is ready.
- **No duplicate animations:** skips the initial startup render and browser-animated swipe gestures.
- **Automatic fallback:** renders normally in browsers that do not support View Transitions.
- **Fast clicks skip in-flight animations:** starting a new navigation mid-animation calls `skipTransition()` immediately.
- **Slow renders skip animation:** if rendering takes longer than 100 ms, the transition skips so the browser never freezes pointer input. Time spent in `data` happens before the transition begins.

## Settings

Pass `viewTransitions` options when creating your router:

```params
- name: viewTransitions
  type: object
  default: "{}"
  description: View transition timing options.
  options:
    - name: waitFor
      type: "'finished' | 'updateCallbackDone'"
      default: "'finished'"
      description: "Controls when the navigation handler settles. `'finished'` holds scroll and focus reset until the animation ends, while `'updateCallbackDone'` runs them as soon as the new DOM renders."
```
