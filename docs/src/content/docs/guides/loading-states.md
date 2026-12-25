---
title: Loading states and errors
lede: Prevent loading flicker with delay thresholds and configure per-section status and error views.
updated: 2026-12-25
---

## The navigation timeline

Spinners on every click make fast pages jumpy, while holding the old URL during slow requests makes links feel unresponsive. Delay and minimum duration settings on [`createRouter()`](/api/router/#settings) balance both:

```js for="core" title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';
import { LoadingSkeleton } from './views.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```jsx for="react" title="app.jsx"
import { createRouter } from '@nav-router/react';
import { routes } from './routes.jsx';
import { LoadingSkeleton } from './views.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```jsx for="preact" title="app.jsx"
import { createRouter } from '@nav-router/preact';
import { routes } from './routes.jsx';
import { LoadingSkeleton } from './views.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```jsx for="solid" title="app.jsx"
import { createRouter } from '@nav-router/solid';
import { routes } from './routes.jsx';
import { LoadingSkeleton } from './views.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```js for="vue" title="app.js"
import { createRouter } from '@nav-router/vue';
import LoadingSkeleton from './LoadingSkeleton.vue';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```js for="svelte" title="app.js"
import { createRouter } from '@nav-router/svelte';
import LoadingSkeleton from './LoadingSkeleton.svelte';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '100ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

- **Ready within `loadingDelay`** — the URL and view update together without showing a loading view
- **Slower than `loadingDelay`** — the URL commits and the loading view renders inside active layouts for at least `loadingMin`
- **Slower with no loading view** — the URL commits after `loadingDelay` while the previous page stays on screen until new data arrives

If the user clicks another slow route while a loading view is already displayed, the loading view stays on screen rather than flashing the previous page. Match the loading view to the incoming page's layout shape rather than a single line of text so short holds fill in smoothly without emptying the screen.

Several navigations commit the URL immediately without waiting for `loadingDelay`:

- **Back and Forward** — the URL changes at once while the loading view still waits for `loadingDelay`
- **Query-only changes** — filter and tab updates commit immediately
- **Initial page load** — with no previous page on screen, the loading view mounts immediately at `mount` and clears as soon as data resolves

In-place reloads from query changes, `reload()`, or `invalidate()` keep the current page visible without showing a loading view. Changing the active user or recovering from an error page shows the loading view normally.

Async guards and identity checks run before the URL changes, keeping refused navigations out of history. Set `loadingDelay: 0` for instant loading transitions, or compare speeds in the [Loading states example](/examples/loading-states/).

## Global progress indicators

Read `router.pending` to drive a viewport progress bar. It is set as soon as navigation begins and clears once navigation settles:

:::for[core]
Place the bar element in your HTML shell beside the mount container:

```html title="index.html"
<div id="progress-bar" hidden></div>
<div id="app"></div>
```
:::

```js for="core" title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';

const app = createRouter({ mount: '#app', routes });
const progressBar = document.querySelector('#progress-bar');

app.subscribe((router) => {
  progressBar.hidden = !router.pending;
});
```

```jsx for="react" title="app.jsx"
import { createRouter, useRouter } from '@nav-router/react';
import { routes } from './routes.jsx';

function ProgressBar() {
  const pending = useRouter((router) => Boolean(router.pending));
  return pending ? <div className="progress-bar" /> : null;
}

const app = createRouter({
  mount: '#app',
  layout: ({ children }) => (
    <>
      <ProgressBar />
      {children}
    </>
  ),
  routes,
});
```

```jsx for="preact" title="app.jsx"
import { createRouter, useRouter } from '@nav-router/preact';
import { routes } from './routes.jsx';

function ProgressBar() {
  const pending = useRouter((router) => Boolean(router.pending));
  return pending ? <div class="progress-bar" /> : null;
}

const app = createRouter({
  mount: '#app',
  layout: ({ children }) => (
    <>
      <ProgressBar />
      {children}
    </>
  ),
  routes,
});
```

```jsx for="solid" title="app.jsx"
import { createRouter } from '@nav-router/solid';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  layout: (props) => (
    <>
      {app.pending && <div class="progress-bar" />}
      {props.children}
    </>
  ),
  routes,
});
```

```vue for="vue" title="AppLayout.vue"
<script setup>
defineProps(['router']);
</script>

<template>
  <div v-if="router.pending" class="progress-bar" />
  <slot />
</template>
```

```svelte for="svelte" title="AppLayout.svelte"
<script>
  let { router, children } = $props();
</script>

{#if router.pending}<div class="progress-bar"></div>{/if}
{@render children?.()}
```

Read `router.pending?.loading` instead to wait until the loading delay elapses.

## Status views

Configure `statusViews` on the router, a section, or a route. Child routes inherit fallbacks from ancestors and can override individual keys:

```js for="core" title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';
import { AppLayout, ErrorView, LoadingView, NotFoundView } from './views.js';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: LoadingView,
    notFound: NotFoundView,
    error: ErrorView,
  },
  routes,
});
```

```jsx for="react" title="app.jsx"
import { createRouter, reload } from '@nav-router/react';
import { AppLayout, routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: () => <p className="skeleton">Loading…</p>,
    notFound: () => <h1>Page not found</h1>,
    error: ({ page }) => (
      <div>
        <h1>Something went wrong</h1>
        <p>{page.error.message}</p>
        <button type="button" onClick={() => reload()}>Try again</button>
      </div>
    ),
  },
  routes,
});
```

```jsx for="preact" title="app.jsx"
import { createRouter, reload } from '@nav-router/preact';
import { AppLayout, routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: () => <p class="skeleton">Loading…</p>,
    notFound: () => <h1>Page not found</h1>,
    error: ({ page }) => (
      <div>
        <h1>Something went wrong</h1>
        <p>{page.error.message}</p>
        <button type="button" onClick={() => reload()}>Try again</button>
      </div>
    ),
  },
  routes,
});
```

```jsx for="solid" title="app.jsx"
import { createRouter, reload } from '@nav-router/solid';
import { AppLayout, routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: () => <p class="skeleton">Loading…</p>,
    notFound: () => <h1>Page not found</h1>,
    error: (props) => (
      <div>
        <h1>Something went wrong</h1>
        <p>{props.page.error.message}</p>
        <button type="button" onClick={() => reload()}>Try again</button>
      </div>
    ),
  },
  routes,
});
```

```js for="vue" title="app.js"
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import ErrorView from './ErrorView.vue';
import LoadingView from './LoadingView.vue';
import NotFoundView from './NotFoundView.vue';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: LoadingView,
    notFound: NotFoundView,
    error: ErrorView,
  },
  routes,
});
```

```js for="svelte" title="app.js"
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import ErrorView from './ErrorView.svelte';
import LoadingView from './LoadingView.svelte';
import NotFoundView from './NotFoundView.svelte';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: LoadingView,
    notFound: NotFoundView,
    error: ErrorView,
  },
  routes,
});
```

- **`loading`** — shown while slow `data` or a [`lazy()`](/api/lazy/) chunk loads; set `loading: null` on a child route to disable an inherited fallback
- **`notFound`** — shown when no route matches the URL or `data` returns `notFound()`, as in the [Not found example](/examples/not-found/)
- **`forbidden`** — shown when `permission` denies access without redirecting to sign in; see [Guards and redirects](/guides/guards/)
- **`error`** — shown when `data`, rendering, or a lazy import throws, exposing the error on `page.error`

Status views receive the route that stopped navigation as `route` and the matched leaf as `page.route`. On an unmatched URL, the leaf route is empty:

```js for="core" title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';
import { ForbiddenNotice, MissingNotice } from './views.js';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: ForbiddenNotice,
    notFound: MissingNotice,
  },
  routes,
});
```

```jsx for="react" title="app.jsx"
import { createRouter } from '@nav-router/react';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: ({ route, page }) => (
      <p>You need access to {route.name} to open {page.route.name}.</p>
    ),
    notFound: ({ route, page }) =>
      page.route ? <h1>No such {route.name}</h1> : <h1>Page not found</h1>,
  },
  routes,
});
```

```jsx for="preact" title="app.jsx"
import { createRouter } from '@nav-router/preact';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: ({ route, page }) => (
      <p>You need access to {route.name} to open {page.route.name}.</p>
    ),
    notFound: ({ route, page }) =>
      page.route ? <h1>No such {route.name}</h1> : <h1>Page not found</h1>,
  },
  routes,
});
```

```jsx for="solid" title="app.jsx"
import { createRouter } from '@nav-router/solid';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: (props) => (
      <p>You need access to {props.route.name} to open {props.page.route.name}.</p>
    ),
    notFound: (props) =>
      props.page.route ? <h1>No such {props.route.name}</h1> : <h1>Page not found</h1>,
  },
  routes,
});
```

```js for="vue" title="app.js"
import { createRouter } from '@nav-router/vue';
import ForbiddenNotice from './ForbiddenNotice.vue';
import MissingNotice from './MissingNotice.vue';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: ForbiddenNotice,
    notFound: MissingNotice,
  },
  routes,
});
```

```js for="svelte" title="app.js"
import { createRouter } from '@nav-router/svelte';
import ForbiddenNotice from './ForbiddenNotice.svelte';
import MissingNotice from './MissingNotice.svelte';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  statusViews: {
    forbidden: ForbiddenNotice,
    notFound: MissingNotice,
  },
  routes,
});
```

## Handling uncaught errors

Uncaught errors in loaders, views, or lazy imports pass to `onError` and record on the router:

```js title="app.js"
import { createRouter } from 'nav-router';

const app = createRouter({
  mount: '#app',
  onError(error, context) {
    logError(error, {
      route: context?.route.name,
      params: context?.params,
    });
  },
  routes,
});
```

- **Parent layouts stay mounted** — when a child route fails after URL commit, ancestor layouts remain interactive around the error view
- **Cancelled navigations are ignored** — clicking another link aborts the in-flight `signal` without triggering `onError` or flashing an error view
- **Recovery** — call [`reload()`](/api/router/#reload) or follow another link to clear `router.error` once navigation succeeds
