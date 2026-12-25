---
title: Introduction
lede: This guide introduces `nav-router` and shows how client-side routing works directly on the browser's Navigation API.
updated: 2026-12-25
---

## One route tree

Client-side routing often scatters URL matching, access checks, data fetching, and rendering across separate files. With `nav-router`, you declare all of them together in one route tree:

```js for="core" label="Vanilla JS"
// app.js
import { createRouter } from 'nav-router';
import { AppLayout, HomePage, PostPage } from './views.js';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: HomePage,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  },
});

await router.start();
```

```jsx for="react" label="React"
// app.jsx
import { createRouter, NavLink } from '@nav-router/react';

function AppLayout({ children }) {
  return (
    <>
      <nav>
        <NavLink to="home">Home</NavLink>
        <NavLink to="post" args={{ slug: 'hello' }}>Blog</NavLink>
      </nav>
      <main>{children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: () => <h1>Home</h1>,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: ({ data }) => <article><h1>{data.post.title}</h1></article>,
    },
  },
});

await router.start();
```

```jsx for="preact" label="Preact"
// app.jsx
import { createRouter, href } from '@nav-router/preact';

function AppLayout({ children }) {
  return (
    <>
      <nav>
        <a href={href('home')}>Home</a>
        <a href={href('post', { slug: 'hello' })}>Blog</a>
      </nav>
      <main>{children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: () => <h1>Home</h1>,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: ({ data }) => <article><h1>{data.post.title}</h1></article>,
    },
  },
});

await router.start();
```

```jsx for="solid" label="Solid"
// app.jsx
import { createRouter, href } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <>
      <nav>
        <a href={href('home')}>Home</a>
        <a href={href('post', { slug: 'hello' })}>Blog</a>
      </nav>
      <main>{props.children}</main>
    </>
  );
}

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: () => <h1>Home</h1>,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: (props) => <article><h1>{props.data.post.title}</h1></article>,
    },
  },
});

await router.start();
```

```js for="vue" label="Vue"
// app.js
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import HomePage from './HomePage.vue';
import PostPage from './PostPage.vue';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: HomePage,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  },
});

await router.start();
```

```js for="svelte" label="Svelte"
// app.js
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import HomePage from './HomePage.svelte';
import PostPage from './PostPage.svelte';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
  index: {
    name: 'home',
    view: HomePage,
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  },
});

await router.start();
```

## Why the Navigation API

Older routers patched browser history and required custom link components to intercept clicks. Building directly on the browser's [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API) lets the platform coordinate every page transition:

- **Plain HTML links and forms** — standard `<a href>` clicks and GET `<form>` submissions fire one `navigate` event, while external links and file downloads pass straight to the browser.
- **Automatic cancellation** — every transition hands an `AbortSignal` to your guards and `data` loader so clicking another link aborts stale `fetch()` calls immediately.
- **History-entry state** — each session history entry owns its key and structured state, restoring scroll position on Back and Forward and optionally [caching route data](/guides/loading-data/#keeping-data-longer).
- **Pre-commit guards** — redirects and `permission` checks settle before the URL commits, keeping unauthorized pages out of browser history.

## Views and frameworks

You can render HTML strings, DOM nodes, or Web Components with `nav-router` on its own. When you use a UI framework, import `createRouter` from its integration package and keep the same route options:

- **`nav-router`** — HTML strings, DOM nodes, and Web Components with zero extra packages
- **[`@nav-router/react`](/api/react/)** — React components with `children` and slot props, [`NavLink`](/api/react/#navlink), [`useView()`](/api/react/#useview), and [`useRouter()`](/api/react/#userouter)
- **[`@nav-router/preact`](/api/preact/)** — Preact components with `useRouter()`, plus an entry point for `@preact/signals`
- **[`@nav-router/solid`](/api/solid/)** — Solid components driven by fine-grained reactive props and signal-tracked hooks
- **[`@nav-router/vue`](/api/vue/)** — Vue 3 components with `<slot />` layouts and ref-tracked router state
- **[`@nav-router/svelte`](/api/svelte/)** — Svelte 5 components with snippet layouts and rune-tracked router state

Every integration can mount directly to a page selector or render `<RouterView>` inside an existing app tree so your context providers reach every view.

## Opt-in plugins

Core stays focused on matching URLs, running guards, loading data, and mounting views. Add browser integrations from [`@nav-router/plugins`](/plugins/) by importing only the subpaths your app uses:

```js title="app.js"
import '@nav-router/plugins/head';
import '@nav-router/plugins/view-transitions';
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
```

Plugins cover metadata tags, View Transitions, screen-reader route announcements, unsaved-form prompts, hover preloading, stale chunk recovery, DevTools tracks, and sitemaps. Unused subpaths stay out of your bundle.

Continue to [Installation](/guides/installation/) to add packages to your project, or build a working app in [Your first router](/guides/first-router/).
