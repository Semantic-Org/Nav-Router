---
title: Loading states and errors
lede: This guide covers how navigation timing keeps loading views from flickering and how routes show loading states and errors.
updated: 2026-12-24
---

## The navigation timeline

Showing a loading view on every click makes fast pages feel jumpy, and holding the old URL through a slow request makes links feel unresponsive. Three settings on [`router()`](/api/router/#settings) handle both. These are their defaults:

```js title="app.js"
import { router } from 'nav-router';

const app = router({
  mount: '#app',
  holdCommit: '300ms',
  loadingDelay: '200ms',
  loadingMin: '500ms',
  statusViews: {
    loading: LoadingSkeleton,
  },
  routes,
});
```

- **Fast loads, under `holdCommit`:** `data` finishes before the URL commits, so the address bar and the new view change together and no loading view shows.
- **Medium loads, 300 to 500 ms:** once `holdCommit` has passed, the URL commits and `router.current` updates while the old page stays on screen. If `data` finishes within `loadingDelay`, the new view replaces it directly.
- **Slow loads, over 500 ms:** after `loadingDelay`, the loading view renders inside the layouts already on screen and stays for at least `loadingMin`, so it can't flicker off a few milliseconds later.

On a first visit there is no page on screen yet, so the loading view renders at the mount with no layout around it. Don't have it read context that a layout provides.

Set `holdCommit: 0` if you want the URL to commit at once on every click. You can test all three speeds side by side in the [Loading states example](/examples/loading-states/).

## Global progress indicators

For a thin progress bar at the top of the page, read `router.pending`. It is set as soon as a navigation starts, with `route`, `url`, `navigationType`, `committed`, and `loading`, and returns to `null` when the navigation finishes.

:::for[core]
Put the bar in `index.html` beside the app, so it exists before the first view renders:

```html title="index.html"
<div id="progress-bar" hidden></div>
<div id="app"></div>
```
:::

```js for="core" label="routes.js"
import { router } from 'nav-router';

const app = router({ mount: '#app', routes });
const progressBar = document.querySelector('#progress-bar');

app.subscribe((r) => {
  progressBar.hidden = !r.pending;
});
```

```jsx for="react" label="routes.jsx"
import { router, useRouter } from '@nav-router/react';

function ProgressBar() {
  const pending = useRouter((r) => r.pending);
  return pending ? <div className="progress-bar" /> : null;
}

const app = router({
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

```tsx for="solid" label="routes.tsx"
import { router } from '@nav-router/solid';

const app = router({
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

Check `pending?.loading` instead of `Boolean(pending)` if you only want the indicator to appear once the loading view is due, after `holdCommit` and `loadingDelay` have passed.

## Status views

Any route or `section` can define `statusViews` for `loading`, `notFound`, `forbidden`, and `error`. Child routes inherit `statusViews` down the tree, so you can register app-wide ones on `router()` and override individual keys per section:

```js for="core" label="routes.js"
import { reload, router } from 'nav-router';

const app = router({
  mount: '#app',
  layout: AppLayout,
  statusViews: {
    loading: () => '<p class="skeleton">Loading…</p>',
    notFound: () => '<h1>Page not found</h1>',
    error: ({ page }) => {
      const el = document.createElement('div');
      el.innerHTML = '<h1>Something went wrong</h1><p></p><button type="button">Try again</button>';
      el.querySelector('p').textContent = page.error.message;
      el.querySelector('button').onclick = () => reload();
      return el;
    },
  },
  routes,
});
```

```jsx for="react" label="routes.jsx"
import { reload, router } from '@nav-router/react';

const app = router({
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

```tsx for="solid" label="routes.tsx"
import { reload, router } from '@nav-router/solid';

const app = router({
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

- **`loading`:** renders while slow `data` or a [`lazy()`](/api/lazy/) view module loads. Pass `loading: null` on a child route to turn off an inherited loading view.
- **`notFound`:** renders when no route matches the URL and when a route's `data` function returns `notFound()`. See the [Not found example](/examples/not-found/).
- **`forbidden`:** renders when a signed-in user is denied by `permission`. See [Guards and redirects](/guides/guards/).
- **`error`:** renders when a route's `data` function or lazy import throws, with the thrown value on `page.error`.

A `notFound`, `forbidden`, or `error` view speaks for one route, and is given it as `route`: the one whose `permission` said no, whose `data` returned `notFound()`, or that failed. At a URL no route matches it is the root. `page.route` is the page the user asked for. One view on the root can serve the whole app:

```js title="app.js"
import { router } from 'nav-router';

const app = router({
  mount: '#app',
  statusViews: {
    forbidden: ({ route, page }) => `<p>You need access to ${route.name} to open ${page.route.name}.</p>`,
    notFound: ({ route, page }) => (page.route ? `<h1>No such ${route.name}</h1>` : '<h1>Page not found</h1>'),
  },
  routes,
});
```

At `/teams/nope/members/1`, where the team's `data` returned `notFound()`, it says "No such team". No route matched when `page.route` is missing.

## Handling uncaught errors

When `data` or a lazy import throws, `nav-router` passes `(error, context)` to `onError`, which logs with `console.error` unless you replace it, and records `{ error, from, url }` on `router.error`:

```js title="app.js"
import { router } from 'nav-router';

const app = router({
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

- **Parent layouts stay mounted:** when a child route's `data` throws, the layouts above that route stay on screen and the error view renders inside them.
- **Cancelled navigations are ignored:** clicking a new link aborts the earlier navigation's `signal`, and its rejection is dropped without calling `onError` or showing the error view.
- **Recovering:** call [`reload()`](/api/router/#reload) from a retry button to run the failed route again, or follow any other link. Once a later navigation succeeds, `router.error` returns to `null`.
