---
title: '@nav-router/preact'
lede: Renders Preact components as route views and nested layouts, with a second entry point for apps that use `@preact/signals`.
import: import { router, useRouter } from '@nav-router/preact'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/preact
```

Requires the same version of `nav-router`, and `preact` (`>=10.28.4`), as peer dependencies. `@preact/signals` (`>=2`) is an optional peer, needed only for [`@nav-router/preact/signals`](#signals).

`@nav-router/preact` re-exports every class and helper from `nav-router`, including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/), and replaces `router` and `createRouter` with `preactRouter`.

## Router and hooks

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
preactRouter(options?)
```

Creates a [`PreactRouter`](#preactrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` (for modules exporting their own `router`) and `preactRouter`.

**Example**

```jsx title="app.jsx"
import { href, router } from '@nav-router/preact';

function AppLayout({ children, sidebar }) {
  return (
    <div class="shell">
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
### `PreactRouter` :kind[class]

```js signature
new PreactRouter(options?)
```

[`Router`](/api/router/) subclass for Preact apps. It renders queued component updates synchronously as it commits a page, so rendered views stay in step with URL and scroll changes.

Inherits all [`Router`](/api/router/) properties and methods.
:::

:::entry
### `useRouter()` :kind[function]

```js signature
useRouter(read)
```

Subscribes a component to the active router and re-renders it only when the value returned by `read(router)` changes.

**Parameters**

```params
- name: read
  type: "(router: PreactRouter) => T"
  required: true
  description: Function called with the active router from [`getRouter()`](/api/router/#getrouter). It can return a new object or array each time. One whose keys hold the same values as the last doesn't re-render the component.
```

**Returns**

```returns
type: T
description: Current value returned by `read(router)`.
```

**Example**

```jsx title="nav-link.jsx"
import { href, isCurrent, useRouter } from '@nav-router/preact';

export function NavLink({ to, args, children }) {
  const current = useRouter(() => isCurrent(to, args));
  return (
    <a href={href(to, args)} aria-current={current ? 'page' : undefined}>
      {children}
    </a>
  );
}

export function LoadingBar() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <div class="loading-bar" role="status" /> : null;
}
```
:::

:::entry
### `RouterView` :kind[component]

```jsx signature
<RouterView router={app} />
```

Shows a router's pages inside an app that has its own Preact root, in place of `mount` (re-exported by `@nav-router/preact/signals` as well). It starts the router when it mounts and stops it when it is removed, so the app never calls `start()`. Create the router outside your components, without `mount`, and export it.

**Example**

```jsx title="main.jsx"
import { render } from 'preact';
import { RouterView } from '@nav-router/preact';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { ThemeProvider } from './theme.jsx';

render(
  <ThemeProvider>
    <Header />
    <RouterView router={app} />
  </ThemeProvider>,
  document.getElementById('app'),
);
```

- **Context:** Context from your providers reaches every layout, slot and page, and the loading, error and not-found views of a first visit too.
- **Components beside it:** A component like `Header` can use `href()`, `navigate()` and `useRouter()`. `router.page` is `null` until the first page is ready.
- **Tests:** `render(<RouterView router={app} />)` from `@testing-library/preact` works in a real browser, such as Vitest's browser mode.
:::

## View adapter

:::entry
### `PreactView` :kind[class]

```js signature
class PreactView extends View
```

[`View`](/api/view/) adapter that renders Preact components for `view`, `layout`, `slots`, and `statusViews`:

- **Component props:** Passes `params`, `query`, `data`, `user`, `page`, `route`, `router`, and `signal` as props.
- **Children and named slots:** Passes the child view to a layout as `children`, and each named slot as a prop of the slot's name, such as `sidebar`. The prop is `undefined` while nothing fills the slot. A filled slot goes to the nearest layout above the route that fills it.
- **Errors:** A view that throws goes to `router.onError(error, context)`, and the layouts around it stay mounted.
:::

## Signals

Import from `@nav-router/preact/signals` when your app uses `@preact/signals`. It exports everything `@nav-router/preact` does, with `router()` and `createRouter()` creating a [`SignalsRouter`](#signalsrouter).

:::entry
### `SignalsRouter` :kind[class]

```js signature
new SignalsRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass on `@preact/signals`. Its state and the props of each view are live, so a component that reads them updates in place without `useRouter()`. `data`, `permission`, and `title` track the signals they read and run again when one changes.

`router.current` is one signal, set again on every navigation. A filter or a tab that writes the query wakes whatever reads `current`, an `effect` that reads only `current.pathname` included. Read the part through a `computed` and the effect runs only when that part changes: `const pathname = computed(() => router.current?.pathname)`.

**Example**

```jsx title="app.jsx"
import { router } from '@nav-router/preact/signals';
import { signal } from '@preact/signals';

export const user = signal(null);

const app = router({
  mount: '#app',
  index: { name: 'home', view: () => <h1>Home</h1> },
  routes: {
    settings: {
      path: '/settings',
      permission: () => user.value !== null,
      statusViews: { forbidden: () => <h1>Sign in to see your settings</h1> },
      view: () => <h1>Settings</h1>,
    },
  },
});

await app.start();
```

Assigning `user.value` runs `permission` again, and the page on screen changes with it.
:::
