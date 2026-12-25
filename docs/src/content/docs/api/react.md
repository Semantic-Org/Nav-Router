---
title: '@nav-router/react'
lede: Renders React 18 and 19 components as route views and nested layouts with synchronous navigation commits.
import: import { router, useRouter } from '@nav-router/react'
updated: 2026-12-24
---

```bash
npm install nav-router @nav-router/react
```

Requires the same version of `nav-router`, and `react` (`>=18`) and `react-dom` (`>=18`), as peer dependencies.

`@nav-router/react` re-exports every class and helper from `nav-router` — including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/) — while replacing `router` and `createRouter` with `reactRouter`.

## Router and hooks

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
reactRouter(options?)
```

Creates a [`ReactRouter`](#reactrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` (for modules exporting their own `router`) and `reactRouter`.

**Example**

```jsx title="app.jsx"
import { href, router } from '@nav-router/react';

function AppLayout({ children, sidebar }) {
  return (
    <div className="shell">
      <aside>{sidebar}</aside>
      <main>{children}</main>
    </div>
  );
}

function TeamPage({ data, params }) {
  return <h1>{data.team.name} ({params.org})</h1>;
}

const app = router({
  mount: '#app',
  layout: AppLayout,
  routes: [
    {
      name: 'team',
      path: '/teams/:org',
      async data({ params, signal }) {
        const res = await fetch(`/api/teams/${params.org}`, { signal });
        return { team: await res.json() };
      },
      slots: {
        sidebar: ({ params }) => <a href={href('team', { org: params.org })}>Overview</a>,
      },
      view: TeamPage,
    },
  ],
});

await app.start();
```
:::

:::entry
### `ReactRouter` :kind[class]

```js signature
new ReactRouter(options?)
```

[`Router`](/api/router/) subclass for React apps. Commits page updates with `flushSync` from `react-dom` so rendered views stay in step with URL and scroll changes.

Inherits all [`Router`](/api/router/) properties and methods.
:::

:::entry
### `useRouter()` :kind[function]

```js signature
useRouter(read)
```

Subscribes a component to the active router via `useSyncExternalStore` and re-renders whenever the value returned by `read(router)` changes.

Use `useRouter()` inside persistent layouts or standalone components (such as nav links or loading bars) that subscribe to URL or `pending` state without re-rendering parent layouts.

**Parameters**

```params
- name: read
  type: "(router: ReactRouter) => T"
  required: true
  description: Selector function called with the active router from [`getRouter()`](/api/router/#getrouter). Required — calling `useRouter()` without `read` throws.
```

**Returns**

```returns
type: T
description: Current value returned by `read(router)`.
```

**Example**

```jsx title="nav-link.jsx"
import { href, isActive, useRouter } from '@nav-router/react';

export function NavLink({ to, args, children }) {
  const active = useRouter(() => isActive(to, args));
  return (
    <a href={href(to, args)} className={active ? 'active' : undefined}>
      {children}
    </a>
  );
}

export function LoadingBar() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <div className="loading-bar" role="status" /> : null;
}
```
:::

:::tip[Returning an object or array]
`read` can return a new `{ ... }` object or `[...]` array on every call. One whose keys hold the same values as the last (`Object.is`) doesn't re-render the component. The comparison is one level deep, so a new object nested inside counts as a change.
:::

:::entry
### `RouterView` :kind[component]

```jsx signature
<RouterView router={app} />
```

Shows a router's pages inside an app that has its own React root, in place of `mount`. It starts the router when it mounts and stops it when it is removed, so the app never calls `start()`. Create the router outside your components, without `mount`, and export it.

**Example**

```jsx title="main.jsx"
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterView } from '@nav-router/react';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { ThemeProvider } from './theme.jsx';

createRoot(document.getElementById('app')).render(
  <StrictMode>
    <ThemeProvider>
      <Header />
      <RouterView router={app} />
    </ThemeProvider>
  </StrictMode>,
);
```

- **Context:** Context from your providers reaches every layout, slot and page, and the loading, error and not-found views of a first visit too.
- **Components beside it:** A component like `Header` can use `href()`, `navigate()` and `useRouter()`. `router.page` is `null` until the first page is ready.
- **Suspense:** A page that suspends shows the nearest `<Suspense>` in your app. With none, React 19 holds back your whole app until the page is ready, so put one around `{children}` in the layout.
- **Tests:** `render(<RouterView router={app} />)` from React Testing Library works in a real browser, such as Vitest's browser mode.
:::

## View adapter

:::entry
### `ReactView` :kind[class]

```js signature
class ReactView extends View
```

[`View`](/api/view/) adapter that renders React components for `view`, `layout`, `slots`, and `statusViews`:

- **Component props** — Passes `params`, `query`, `data`, `user`, `page`, `route`, `router`, `signal`, and `activeRoutes` as props.
- **Children and named slots** — Passes child views to parent layouts as `children`, or as named props matching `route.slots` (such as `sidebar`). React Context providers in a layout wrap every nested view below it, and navigating between child pages only re-renders the changed slot.
- **Error boundaries** — Isolates render errors per view, forwarding them to `router.onError(error, context)` while keeping parent layouts mounted.
- **Suspense** — A view that suspends keeps the view before it on screen until it is ready. React 18 can't wait like that and reports an error, so there put a `<Suspense>` around `{children}` in the layout.
:::
