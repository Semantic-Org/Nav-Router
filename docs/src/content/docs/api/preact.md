---
title: '@nav-router/preact'
lede: Renders Preact components as route views and nested layouts, with a second entry point for apps that use `@preact/signals`.
import: import { router, useRouter } from '@nav-router/preact'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/preact
```

Requires the same version of `nav-router`, and `preact` (`>=10.28.4`), as peer dependencies. `@preact/signals` (`>=2`, for [`@nav-router/preact/signals`](#signals)) and `preact-render-to-string` (`>=6.8`, for [`@nav-router/preact/server`](#renderpage)) are optional peers.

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
- **Another shell:** When your app puts the same router in another `<RouterView>`, the router starts again there, and its data loads again.
- **Tests:** `render(<RouterView router={app} />)` from `@testing-library/preact` works in a real browser, such as Vitest's browser mode.
:::

## Server rendering

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/preact/server';

renderPage(url, createApp, options?)
```

Renders the page at `url` to HTML on a server (also exported from `@nav-router/preact/signals/server`), with its layouts, its slots and its data. `createApp` makes a fresh router for the request, and the router is stopped once the page is rendered.

**Returns** a promise of:

- **`status`:** `200`, `302`, `403`, `404`, or `500` when a page failed to load or threw as it rendered.
- **`location`:** Where a redirect goes, or `null`. A redirect has no `html`.
- **`html`** and **`title`:** The page and its title. Escape the title before placing it in `<title>`.
- **`data`:** What the page's `data()` functions returned, for [`hydrate()`](#hydrate).
- **`router`:** The router that rendered it, stopped.

**Options**

- **`shell`:** A function `(router) => <Shell app={router} />` wrapping [`RouterView`](#routerview), for a page inside an app of your own. Put `RouterView` in an element of its own, such as `<main><RouterView router={app} /></main>`, when your shell has elements after it so Preact never matches a trailing shell element by tag name against a server page that a browser guard replaced. When the shell itself throws outside `RouterView`, `status` is `500` and `html` is empty.

**Example**

```js title="server.js"
import { renderPage } from '@nav-router/preact/server';
import { createAppRouter } from './app.jsx';

const { status, location, title, html, data } = await renderPage(request.url, createAppRouter);
```

- **Helpers:** `href()`, `isCurrent()`, `useRouter()` and `getRouter()` read the router of their own request, also after an `await`.
- **Code splitting and data:** `renderPage()` renders synchronously with `renderToString`, where a suspending component is an error. Load a page's code with the route's `lazy()` and its data with `data()`.
- **Hooks:** `onCreated`, `onUpdated`, `onDestroyed`, `onRender`, `useEffect` and `useLayoutEffect` don't run on a server.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/preact/hydrate';

hydrate(router, options?)
```

Starts the router in the browser on a page that [`renderPage()`](#renderpage) made, in place of `start()` (also exported from `@nav-router/preact/signals/hydrate`). Preact takes over the HTML that is there, and `data()` isn't called again for the routes in `data`.

**Options**

- **`data`:** The `data` that `renderPage()` returned.
- **`mount`:** `false` when a [`RouterView`](#routerview) shows the page. Call `preact.hydrate()` on the app around it once `hydrate()` is done.

**Example**

```js title="client.js"
import { hydrate } from '@nav-router/preact/hydrate';
import { createAppRouter } from './app.jsx';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createAppRouter(), { data });
```

```jsx title="client.jsx, with an app of your own"
import { hydrate as preactHydrate } from 'preact';
import { hydrate } from '@nav-router/preact/hydrate';
import { createAppRouter, Shell } from './app.jsx';

const app = createAppRouter();
await hydrate(app, { data, mount: false });
preactHydrate(<Shell app={app} />, document.getElementById('app'));
```

- **A different answer in the browser:** When a guard refuses here, or a page that failed on the server loads, the browser's own page takes the place of the server's.
- **Private content needs a guard:** What only a signed-in person may see belongs on a page with a guard. A page is taken over as the server drew it, for whoever the server read.
- **Data goes through JSON:** A `Date` that `data()` returns is a string in the browser.
- **Signals read in `data()`:** With `@nav-router/preact/signals`, they aren't watched on the page the server sent, and are once that route loads in the browser.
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
