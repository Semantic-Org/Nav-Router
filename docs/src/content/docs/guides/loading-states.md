---
title: Loading states and errors
lede: This guide covers how navigation timing prevents loading flicker and how routes render status and error views.
updated: 2026-12-25
---

## The navigation timeline

Showing a spinner on every click makes fast pages feel jumpy, while holding the old URL during a slow request makes links feel broken. Two settings on [`createRouter()`](/api/router/#settings) balance both, shown here with their defaults:

```js for="core" label="Vanilla JS"
// app.js
import { createRouter } from 'nav-router';
import { routes } from './routes.js';
import { LoadingSkeleton } from './views.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```jsx for="react" label="React"
// app.jsx
import { createRouter } from '@nav-router/react';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: () => <p className="skeleton">Loading…</p> },
  routes,
});
```

```jsx for="preact" label="Preact"
// app.jsx
import { createRouter } from '@nav-router/preact';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: () => <p class="skeleton">Loading…</p> },
  routes,
});
```

```jsx for="solid" label="Solid"
// app.jsx
import { createRouter } from '@nav-router/solid';
import { routes } from './routes.jsx';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: () => <p class="skeleton">Loading…</p> },
  routes,
});
```

```js for="vue" label="Vue"
// app.js
import { createRouter } from '@nav-router/vue';
import LoadingSkeleton from './LoadingSkeleton.vue';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

```js for="svelte" label="Svelte"
// app.js
import { createRouter } from '@nav-router/svelte';
import LoadingSkeleton from './LoadingSkeleton.svelte';
import { routes } from './routes.js';

const app = createRouter({
  mount: '#app',
  loadingDelay: '200ms',
  loadingMin: '200ms',
  statusViews: { loading: LoadingSkeleton },
  routes,
});
```

- **Ready within `loadingDelay`** — the address bar and the page change together, and no loading view shows. The time counts from the click
- **Slower than `loadingDelay`** — the address bar changes and the loading view shows, inside the layouts already on screen. It stays for at least `loadingMin`, so it never flickers
- **Slower, and the route has no loading view** — the address bar changes when `loadingDelay` is over, and the old page stays until the new one is ready

Some navigations don't wait for `data` before the address bar changes:

- **Back and Forward** — it changes at once, and the loading view shows on the same clock
- **A change of the query alone**, such as a filter or a tab — it changes at once
- **A first visit** — there is no page to keep, so the loading view shows at once and leaves as soon as the page is ready. It mounts directly at `mount`, so avoid reading layout-provided context inside a root loading view

A page that loads again while it is on screen stays there until its new `data` is ready, and no loading view takes its place: after a change of the query, `reload()`, or `invalidate()` after a save. For another user, or in place of an error page, the loading view shows as it does for a new page.

An async `permission`, `redirect` or `identity` is waited for first, with the old page and the old address on screen. A page that is refused never enters the history.

Set `loadingDelay: 0` if you want the address bar and the loading view to change at once on every click. Compare all three speeds side by side in the [Loading states example](/examples/loading-states/).

## Global progress indicators

For a thin progress bar across the top of the viewport, read `router.pending`. It is set as soon as navigation starts and clears once navigation settles:

:::for[core]
Place the bar element in `index.html` beside your mount container so it is present before the first route renders:

```html title="index.html"
<div id="progress-bar" hidden></div>
<div id="app"></div>
```
:::

```js for="core" label="Vanilla JS"
// app.js
import { createRouter } from 'nav-router';
import { routes } from './routes.js';

const app = createRouter({ mount: '#app', routes });
const progressBar = document.querySelector('#progress-bar');

app.subscribe((router) => {
  progressBar.hidden = !router.pending;
});
```

```jsx for="react" label="React"
// app.jsx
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

```jsx for="preact" label="Preact"
// app.jsx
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

```jsx for="solid" label="Solid"
// app.jsx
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

```js for="vue" label="Vue"
// app.js — AppLayout.vue renders <div v-if="app.pending" class="progress-bar" /> above <slot />
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import { routes } from './routes.js';

export const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  routes,
});
```

```js for="svelte" label="Svelte"
// app.js — AppLayout.svelte renders {#if app.pending}<div class="progress-bar"></div>{/if}
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import { routes } from './routes.js';

export const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  routes,
});
```

Check `pending?.loading` instead if you only want the bar to appear once the loading view is due, after `loadingDelay`.

## Status views

Any route or section can configure `statusViews` for loading, missing, forbidden, and failed states. Child routes inherit fallbacks from above and can override individual keys per section:

```js for="core" label="Vanilla JS"
// app.js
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

```jsx for="react" label="React"
// app.jsx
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

```jsx for="preact" label="Preact"
// app.jsx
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

```jsx for="solid" label="Solid"
// app.jsx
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

```js for="vue" label="Vue"
// app.js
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

```js for="svelte" label="Svelte"
// app.js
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

- **`loading`** — shown while slow `data` or a [`lazy()`](/api/lazy/) view chunk loads; set `loading: null` on a child route to disable an inherited fallback
- **`notFound`** — shown when no route matches the URL or when `data` returns `notFound()`, as in the [Not found example](/examples/not-found/)
- **`forbidden`** — shown when `permission` denies access without redirecting to sign in; see [Guards and redirects](/guides/guards/)
- **`error`** — shown when `data`, a view render, or a lazy import throws, exposing the error on `page.error`

Each status view receives the route that stopped navigation as `route`, and the originally matched leaf as `page.route`. One root fallback can tailor its message across sections:

```js for="core" label="Vanilla JS"
// app.js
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

```jsx for="react" label="React"
// app.jsx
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

```jsx for="preact" label="Preact"
// app.jsx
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

```jsx for="solid" label="Solid"
// app.jsx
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

```js for="vue" label="Vue"
// app.js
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

```js for="svelte" label="Svelte"
// app.js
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

When an unmatched URL triggers the root fallback, `page.route` is empty.

## Handling uncaught errors

Uncaught errors in loaders, views, or lazy imports are reported to `onError` and recorded on the router instance:

```js title="app.js"
import { createRouter } from 'nav-router';

const app = createRouter({
  mount: '#app',
  onError(error, context) {
    reportError(error, {
      route: context?.route.name,
      params: context?.params,
    });
  },
  routes,
});
```

- **Parent layouts stay mounted** — when a child route fails after URL commit, ancestor layouts remain interactive around the error view
- **Cancelled navigations are ignored** — clicking another link aborts the in-flight `signal` without triggering `onError` or flashing an error view
- **Recovering** — call [`reload()`](/api/router/#reload) from a retry button or follow another link, which clears `router.error` back to `null` once a navigation succeeds
