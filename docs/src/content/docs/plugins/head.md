---
title: head
kind: plugin
lede: "Updates head meta and canonical tags from active routes and formats `document.title`."
import: import '@nav-router/plugins/head'
size: head
updated: 2026-12-25
---

## Usage

Core routing updates `document.title` from each route. Import the plugin before creating your router to format titles across nested sections and manage head tags:

```js for="core" title="app.js"
import '@nav-router/plugins/head';
import { createRouter, html } from 'nav-router';

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: ({ data }) => html`<article><h1>${data.post.title}</h1></article>`,
    },
  },
});

await router.start();
```

```jsx for="react" title="app.jsx"
import '@nav-router/plugins/head';
import { createRouter } from '@nav-router/react';

function Post({ data }) {
  return (
    <article>
      <h1>{data.post.title}</h1>
    </article>
  );
}

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: Post,
    },
  },
});

await router.start();
```

```jsx for="preact" title="app.jsx"
import '@nav-router/plugins/head';
import { createRouter } from '@nav-router/preact';

function Post({ data }) {
  return (
    <article>
      <h1>{data.post.title}</h1>
    </article>
  );
}

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: Post,
    },
  },
});

await router.start();
```

```jsx for="solid" title="app.jsx"
import '@nav-router/plugins/head';
import { createRouter } from '@nav-router/solid';

function Post(props) {
  return (
    <article>
      <h1>{props.data.post.title}</h1>
    </article>
  );
}

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: Post,
    },
  },
});

await router.start();
```

```js for="vue" title="app.js"
import '@nav-router/plugins/head';
import { createRouter } from '@nav-router/vue';
import Post from './Post.vue';

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: Post,
    },
  },
});

await router.start();
```

```js for="svelte" title="app.js"
import '@nav-router/plugins/head';
import { createRouter } from '@nav-router/svelte';
import Post from './Post.svelte';

export const router = createRouter({
  mount: '#app',
  formatTitle: (title) => (title ? `${title} · Acme` : 'Acme'),
  meta: {
    description: 'Product updates and engineering notes from Acme.',
  },
  routes: {
    post: {
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      title: ({ data }) => data.post.title,
      meta: ({ data, page }) => ({
        description: data.post.summary,
        'og:title': data.post.title,
        'og:image': data.post.coverUrl,
        canonical: page.url,
      }),
      view: Post,
    },
  },
});

await router.start();
```

## Route options

Add `meta` to any [route](/api/route-options/) or root router options:

```params
- name: meta
  type: "object | ((context) => object | Promise<object>)"
  description: "Tag values keyed by tag name, or a function receiving the active route context."
```

Active routes merge their `meta` objects from the root route down to the active page on each settled render:

- **`canonical`** writes `<link rel="canonical" href="...">`.
- **Social prefixes** like `og:` and `article:` write `<meta property="...">` tags.
- **Other keys** such as `description` or `robots` write `<meta name="...">` tags.
- **Overriding inherited tags:** setting a key to `null` or `false` clears a tag inherited from an ancestor route.
- **Preserving static tags:** existing tags in `<head>` update in place and revert when a later route omits them.

:::for[solid vue svelte preact]
On reactive routers, `meta` functions track any signals or route data they read and update head tags in place when values change.
:::

## Settings

Pass `formatTitle` when creating your router:

```params
- name: formatTitle
  type: "((title, titles, page) => string | null | undefined) | null"
  default: "null"
  description: "Formats `document.title` and `page.title` on each settled render. Receives the leaf title, active route titles from leaf to root, and the active page."
```

Join active route titles when nested sections each contribute a segment:

```js for="core" title="routes.js"
import { createRouter } from 'nav-router';
import { BillingView } from './views.js';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingView },
      },
    },
  },
});
// Visiting /teams/design/billing sets document.title to "Billing — design — Acme"
```

```jsx for="react" title="routes.jsx"
import { createRouter } from '@nav-router/react';
import { BillingPage } from './BillingPage.jsx';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingPage },
      },
    },
  },
});
```

```jsx for="preact" title="routes.jsx"
import { createRouter } from '@nav-router/preact';
import { BillingPage } from './BillingPage.jsx';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingPage },
      },
    },
  },
});
```

```jsx for="solid" title="routes.jsx"
import { createRouter } from '@nav-router/solid';
import { BillingPage } from './BillingPage.jsx';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingPage },
      },
    },
  },
});
```

```js for="vue" title="routes.js"
import { createRouter } from '@nav-router/vue';
import BillingPage from './BillingPage.vue';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingPage },
      },
    },
  },
});
```

```js for="svelte" title="routes.js"
import { createRouter } from '@nav-router/svelte';
import BillingPage from './BillingPage.svelte';

export const router = createRouter({
  title: 'Acme',
  formatTitle: (title, titles) => titles.join(' — '),
  routes: {
    team: {
      path: '/teams/:org',
      title: ({ params }) => params.org,
      routes: {
        billing: { path: '/teams/:org/billing', title: 'Billing', view: BillingPage },
      },
    },
  },
});
```
