---
title: Views and slots
lede: "Render HTML templates or DOM nodes into `<slot>` layouts and manage route cleanup."
updated: 2026-12-25
---

## Returning HTML or DOM nodes

Plain DOM rendering is built into `nav-router`. Any view, layout, named slot, or status view can return markup, a `<template>` element, or live DOM nodes:

- **HTML string:** parsed through a `<template>` element, supporting a single root or sibling nodes.
- **`<template>` element:** clones `template.content` on each render, leaving the template element in the document.
- **`DocumentFragment`, element, or node array:** inserted directly in order without adding a wrapper element.

```js title="routes.js"
import { createRouter, href } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  layout: () => `
    <header><a href="/">Home</a></header>
    <main><slot></slot></main>
  `,
  index: {
    view: document.querySelector('#home-template'),
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: ({ data }) => `
        <article>
          <h1>${escapeHtml(data.post.title)}</h1>
          <p><a href="${href('post', { slug: data.post.nextSlug })}">Next post</a></p>
        </article>
      `,
    },
  },
});

await router.start();
```

When binding untrusted text or element listeners without escaping HTML strings, clone a `<template>` inside your view function and assign `textContent`:

```js title="post-view.js"
const postTemplate = document.querySelector('#post-template');

export function PostView({ data }) {
  const fragment = postTemplate.content.cloneNode(true);
  fragment.querySelector('h1').textContent = data.post.title;
  return fragment;
}
```

Treat URL parameters and query values as untrusted input. Coerce numeric IDs in `params`, assign `textContent`, or escape strings before interpolating HTML.

When an active route re-renders on a parameter or query update, any focused form control with an `id` keeps its focus and text selection.

## View context

Every view, layout, slot, and status view function receives one context object:

- **`params` and `query`:** coerced path parameters and query values for the active URL.
- **`data` and `user`:** merged data from ancestor routes down to this route alongside the current user.
- **`page`:** the rendered page snapshot, including status, title, URL, and any thrown error.
- **`route` and `signal`:** the active [Route](/api/route/) instance and an abort signal that cancels when the route leaves.

Status views read the requested URL or thrown error from `page`:

```js title="routes.js"
statusViews: {
  notFound: ({ page }) => `<p>Nothing found at <code>${escapeHtml(page.url)}</code>.</p>`,
  error: ({ page }) => `<p>Could not load page: ${escapeHtml(page.error.message)}</p>`,
}
```

## Layouts and slot outlets

Layouts place child views using native HTML `<slot>` elements:

- **`<slot></slot>`** renders the active child layout or leaf view.
- **`<slot name="inspector"></slot>`** renders a matching `slots.inspector` view from an active route.

Nodes inside a `<slot>` act as fallback content when no active route fills that outlet, and reappear when a deeper route clears the slot with `null`:

```js title="routes.js"
router.section({
  path: '/projects/:id',
  layout: () => `
    <div class="workspace">
      <main><slot></slot></main>
      <aside>
        <slot name="inspector"><p>Select an issue to inspect.</p></slot>
      </aside>
    </div>
  `,
  routes: {
    issues: {
      path: '/projects/:id/issues',
      view: () => '<h1>Issues</h1>',
    },
    issue: {
      path: '/projects/:id/issues/:issueId',
      params: { issueId: Number },
      view: ({ params }) => `<h1>Issue #${params.issueId}</h1>`,
      slots: {
        inspector: ({ params }) => `<p>Details for #${params.issueId}</p>`,
      },
    },
  },
});
```

Navigating between the issue list and an individual issue keeps `.workspace` mounted while swapping only the active slot contents.

## Route lifecycles and cleanup

Use lifecycle callbacks on a route to manage imperative DOM listeners or third-party widgets:

- **`onCreated` and `abortSignal`:** pass `{ signal: abortSignal }` to document listeners so they detach when the route leaves.
- **`timeout()` and `interval()`:** schedule timers that clear when the route deactivates.
- **`onDestroyed`:** runs right before the route's DOM nodes leave the document.

```js title="routes.js"
{
  name: 'board',
  path: '/projects/:id/board',
  view: () => '<div class="board">...</div>',
  onCreated({ abortSignal, interval, router }) {
    document.addEventListener('keydown', (event) => {
      if (event.key === 'r') router.reload();
    }, { signal: abortSignal });

    interval(() => router.reload(), 30_000);
  },
}
```

:::note[Listeners across route updates]
Updating an active Vanilla JS route replaces its DOM nodes without firing `abortSignal`. Attach element listeners inside your view function, or delegate on the document once in `onCreated`.
:::
