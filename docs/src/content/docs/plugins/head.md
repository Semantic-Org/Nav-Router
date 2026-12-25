---
title: head
kind: plugin
lede: "Updates head meta and canonical tags from active routes and formats `document.title`."
import: import '@nav-router/plugins/head'
size: head
updated: 2026-12-25
---

## Usage

Core routing updates the browser title from each route. Import `@nav-router/plugins/head` before creating your router to format titles across nested sections and manage head tags:

```js for="core" label="app.js"
import '@nav-router/plugins/head';
import { createRouter } from 'nav-router';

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
      view: ({ data }) => `<article><h1>${data.post.title}</h1></article>`,
    },
  },
});

await router.start();
```

```jsx for="react" label="app.jsx"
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

```jsx for="preact" label="app.jsx"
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

```jsx for="solid" label="app.jsx"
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

```js for="vue" label="app.js"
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

```js for="svelte" label="app.js"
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

Add `meta` to any [route](/api/route-options/) or to your root router options:

```params
- name: meta
  type: "object | ((context) => object | Promise<object>)"
  description: "Tag values keyed by tag name, or a function receiving the active route context."
```

Active routes merge their `meta` objects from the root route down to the active page on each settled render:

- **`canonical`** writes a canonical `<link>` element with `href`.
- **Social prefixes** like `og:` and `article:` write `<meta property="...">` tags.
- **All other keys** such as `description` or `robots` write `<meta name="...">` tags.
- **Child routes override parent keys:** setting a key to `null` or `false` clears a tag inherited from an ancestor route.
- **Static HTML tags stay intact:** existing tags in `<head>` update in place and revert when a later route omits them.

:::for[solid vue svelte preact]
On reactive routers, `meta` functions track any signals or route data they read and update document head tags in place when values change.
:::

## Settings

Pass `formatTitle` when creating your router:

```params
- name: formatTitle
  type: "((title, titles, page) => string | null | undefined) | null"
  default: "null"
  description: "Formats `document.title` and `page.title` on each settled render. Receives the leaf title, active route titles from leaf to root, and the active page."
```

Combine the active route titles when nested sections each contribute a segment to the browser tab title:

```js for="core" label="routes.js"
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

```jsx for="react" label="routes.jsx"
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

```jsx for="preact" label="routes.jsx"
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

```jsx for="solid" label="routes.jsx"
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

```js for="vue" label="routes.js"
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

```js for="svelte" label="routes.js"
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
