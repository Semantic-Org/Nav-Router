---
title: sitemap
kind: plugin
lede: "Adds `sitemap()` to list every route in your router tree for crawlers and static generators."
import: import '@nav-router/plugins/sitemap'
size: sitemap
updated: 2026-12-25
---

## Usage

Import from `@nav-router/plugins/sitemap` to list your route tree in Node or build scripts without starting the router or requiring a DOM:

```js for="core" label="routes.js"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from 'nav-router';
import { BillingView, HomeView, PostView, PricingView } from './views.js';

export const router = createRouter({
  index: { title: 'Home', view: HomeView },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingView },
    post: { path: '/blog/:slug', view: PostView },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingView },
  },
});

setRouter(router);
const entries = sitemap();
```

```jsx for="react" label="routes.jsx"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from '@nav-router/react';
import { BillingPage, HomePage, PostPage, PricingPage } from './pages.jsx';

export const router = createRouter({
  index: { title: 'Home', view: HomePage },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingPage },
    post: { path: '/blog/:slug', view: PostPage },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingPage },
  },
});

setRouter(router);
const entries = sitemap();
```

```jsx for="preact" label="routes.jsx"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from '@nav-router/preact';
import { BillingPage, HomePage, PostPage, PricingPage } from './pages.jsx';

export const router = createRouter({
  index: { title: 'Home', view: HomePage },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingPage },
    post: { path: '/blog/:slug', view: PostPage },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingPage },
  },
});

setRouter(router);
const entries = sitemap();
```

```jsx for="solid" label="routes.jsx"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from '@nav-router/solid';
import { BillingPage, HomePage, PostPage, PricingPage } from './pages.jsx';

export const router = createRouter({
  index: { title: 'Home', view: HomePage },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingPage },
    post: { path: '/blog/:slug', view: PostPage },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingPage },
  },
});

setRouter(router);
const entries = sitemap();
```

```js for="vue" label="routes.js"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from '@nav-router/vue';
import BillingPage from './BillingPage.vue';
import HomePage from './HomePage.vue';
import PostPage from './PostPage.vue';
import PricingPage from './PricingPage.vue';

export const router = createRouter({
  index: { title: 'Home', view: HomePage },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingPage },
    post: { path: '/blog/:slug', view: PostPage },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingPage },
  },
});

setRouter(router);
const entries = sitemap();
```

```js for="svelte" label="routes.js"
import { sitemap } from '@nav-router/plugins/sitemap';
import { createRouter, setRouter } from '@nav-router/svelte';
import BillingPage from './BillingPage.svelte';
import HomePage from './HomePage.svelte';
import PostPage from './PostPage.svelte';
import PricingPage from './PricingPage.svelte';

export const router = createRouter({
  index: { title: 'Home', view: HomePage },
  routes: {
    pricing: { path: '/pricing', title: 'Pricing', view: PricingPage },
    post: { path: '/blog/:slug', view: PostPage },
    billing: { path: '/settings/billing', permission: isSignedIn, view: BillingPage },
  },
});

setRouter(router);
const entries = sitemap();
```

## Methods

:::entry
### `sitemap()` :kind[method]

```js signature
router.sitemap()
sitemap()
```

Walks the route tree in depth-first order and returns an entry object for each route. Import from `@nav-router/plugins/sitemap` to read the active router or call the method on any router instance.

**Returns**

```returns
type: "object[]"
description: One entry per route node in tree order, with `base` already prepended to each `path`.
```

Each entry includes:

```params
- name: name
  type: "string | null"
  description: Route `name`, or `null` when unnamed.
- name: path
  type: string
  description: "Full path pattern with `base` prepended, such as `'/blog/:slug'`. Parameter segments stay unexpanded so your generator can fill them from data."
- name: type
  type: "'index' | 'section' | 'route'"
  description: Kind of route node in the tree.
- name: title
  type: "string | null"
  description: Static `title` string, or `null` when computed by a function or omitted.
- name: permission
  type: boolean
  description: "`true` when the route defines a `permission` guard."
- name: redirect
  type: unknown
  description: "Configured `redirect` target, or `null` when none is set."
```
:::

## Generating an XML sitemap

Skip non-page or protected entries, then expand dynamic parameter placeholders from your data source:

```js title="scripts/build-sitemap.js"
import { router } from '../src/routes.js';

const origin = 'https://acme.example';
const postSlugs = ['winter-release', 'faster-builds'];

const paths = new Set();
for (const entry of router.sitemap()) {
  if (entry.type === 'section' || entry.permission || entry.redirect) {
    continue;
  }
  if (entry.name === 'post') {
    for (const slug of postSlugs) {
      paths.add(router.href('post', { slug }));
    }
  }
  else if (!entry.path.includes(':') && !entry.path.includes('*')) {
    paths.add(entry.path);
  }
}

const urls = [...paths].map((p) => `  <url><loc>${origin}${p}</loc></url>`).join('\n');
const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
```
