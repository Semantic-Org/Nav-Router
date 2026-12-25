---
title: Introduction
lede: Match URLs and render nested layouts with data loaders built on the browser's Navigation API.
updated: 2026-12-25
---

## One route tree

A route tree maps each URL pattern to its layout and view. Guards and data loaders sit on the same route object:

```js for="core" title="app.js"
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

```jsx for="react" title="app.jsx"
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

```jsx for="preact" title="app.jsx"
import { createRouter, NavLink } from '@nav-router/preact';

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

```jsx for="solid" title="app.jsx"
import { createRouter, NavLink } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <>
      <nav>
        <NavLink to="home">Home</NavLink>
        <NavLink to="post" args={{ slug: 'hello' }}>Blog</NavLink>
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

```js for="vue" title="app.js"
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

```js for="svelte" title="app.js"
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

`nav-router` runs directly on the browser's [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API) rather than patching history or wrapping anchors:

- **Plain HTML links and forms** — standard `<a href>` clicks and GET `<form>` submissions fire one `navigate` event, while external URLs and downloads pass straight to the browser.
- **Request cancellation** — every transition passes an `AbortSignal` to guards and `data` loaders so clicking another link aborts in-flight `fetch()` calls.
- **History state and scroll** — each session entry owns its key and structured state, restoring scroll position on Back and Forward.
- **Pre-commit guards** — redirects and `permission` checks settle before the URL commits, keeping blocked pages out of browser history.

## Views and frameworks

Use `nav-router` on its own to render HTML strings, `<template>` elements, DOM nodes, or Web Components. For UI frameworks, import `createRouter` and `NavLink` from the [React](/api/react/), [Preact](/api/preact/), [Solid](/api/solid/), [Vue](/api/vue/), or [Svelte](/api/svelte/) integration package using the same route options.

Mount directly to a CSS selector or render `RouterView` inside an existing component tree so outer context providers reach every view.

## Opt-in plugins

Add optional browser integrations from [`@nav-router/plugins`](/plugins/) for document metadata, View Transitions, route announcements, unsaved-form prompts, or hover preloading:

```js title="app.js"
import '@nav-router/plugins/head';
import '@nav-router/plugins/view-transitions';
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
```

Continue to [Installation](/guides/installation/) to add packages to your project, or build a working app in [Your first router](/guides/first-router/).
