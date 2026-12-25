---
title: '@nav-router/preact'
lede: Renders Preact components as route views and nested layouts, with an optional entry point for Preact Signals.
import: import { createRouter, NavLink, RouterView, useRouter } from '@nav-router/preact'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/preact
```

Requires matching versions of `nav-router` alongside Preact 10.28.4 or later. Optional subpaths support Preact Signals and server-side string rendering.

Re-exports core navigation and matching helpers from [`nav-router`](/api/router/) alongside Preact's router factory, hook, link, and view components.

## Router and hooks

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
preactRouter(options?)
```

Creates a [`PreactRouter`](#preactrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` for modules exporting their own router binding.

**Example**

```jsx title="app.jsx"
import { createRouter, href } from '@nav-router/preact';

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

const app = createRouter({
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

[`Router`](/api/router/) subclass for Preact apps. Flushes queued component updates synchronously during page commits so rendered views stay in step with URL and scroll changes.

Inherits all [`Router`](/api/router/) properties and methods.
:::

:::entry
### `useRouter()` :kind[function]

```js signature
useRouter(read)
```

Subscribes a component to the active router and re-renders only when the value returned by `read(router)` changes.

**Parameters**

```params
- name: read
  type: "(router: PreactRouter) => T"
  required: true
  description: Selector called with the active router from [`getRouter()`](/api/router/#getrouter). Shallowly equal objects or arrays skip re-rendering.
```

**Returns**

```returns
type: T
description: Current value returned by `read(router)`.
```

**Example**

```jsx title="loading-bar.jsx"
import { useRouter } from '@nav-router/preact';

export function LoadingBar() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <div class="loading-bar" role="status" /> : null;
}
```
:::

:::entry
### `NavLink` :kind[component]

```jsx signature
<NavLink to="member" args={{ org: 'acme', id: 1 }}>Ada</NavLink>
```

Renders an anchor link for navigation menus that sets `aria-current="page"` on exact matches and `aria-current="true"` on active parent sections. Also exported from `@nav-router/preact/signals`.

For regular content links, render a standard anchor with [`href()`](/api/router/#href).

**Props**

- `to` — Name of the target route or section.
- `args` — Route parameters and query values, matching `href()`. When omitted, matches any parameter values on that route.
- Standard anchor attributes and `ref`, overriding generated attributes when supplied.

**Example**

```jsx title="menu.jsx"
import { NavLink } from '@nav-router/preact';

export const Menu = () => (
  <nav>
    <NavLink to="home">Home</NavLink>
    <NavLink to="team" args={{ org: 'acme' }} class="tab">Team</NavLink>
  </nav>
);
```

```css
nav a[aria-current] { font-weight: 600; }
```
:::

:::entry
### `RouterView` :kind[component]

```jsx signature
<RouterView router={app} />
```

Renders a router's pages inside an existing Preact root in place of the `mount` setting. Starts the router on mount and stops it on unmount, so create the router outside your components without calling `start()`.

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

- **Context** — Preact context from surrounding providers reaches every layout, slot, page, and status view.
- **Sibling components** — Components rendered beside `RouterView` can render `<NavLink>` and call navigation helpers or `useRouter()` immediately, though the rendered page stays null until first commit.
- **Single active view** — Mounting the same router in another `<RouterView>` restarts the router and reloads route data there.
- **Testing** — Render `<RouterView router={app} />` with `@testing-library/preact`, in jsdom with `@nav-router/polyfill/sync` or in a real browser.
:::

## Server rendering

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/preact/server';

renderPage(url, createApp, options?)
```

Renders the page at `url` to HTML on the server using a fresh router per request. Also exported from `@nav-router/preact/signals/server` for signal-backed apps.

**Returns** a promise resolving to:

- **`status`** — HTTP status code: `200` on match, `302` on redirect, `403` when forbidden, `404` when not found, or `500` on an uncaught error.
- **`location`** — Redirect destination URL, or `null`.
- **`html`** and **`title`** — Rendered page markup and unescaped document title string.
- **`data`** — Loaded route data keyed by route ID for [`hydrate()`](#hydrate).
- **`router`** — The stopped per-request router instance.

**Options**

- **`shell`** — Function `(router) => ComponentChildren` wrapping [`RouterView`](#routerview) for apps with their own outer Preact tree.

**Example**

```js title="server.js"
import { renderPage } from '@nav-router/preact/server';
import { createApp } from './app.jsx';

const { status, location, title, html, data } = await renderPage(request.url, createApp);
```

- **Request isolation** — Helpers like `href()` and `useRouter()` read their own request's router across concurrent renders.
- **Synchronous rendering** — Uses `renderToString`, so load code-split views with route [`lazy()`](/api/lazy/) and data with `data()` rather than suspending components.
- **Lifecycle hooks** — Route DOM callbacks and `useEffect` or `useLayoutEffect` hooks do not run on the server.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/preact/hydrate';

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded route data in place of `start()`, skipping initial fetches on hydrated routes. Also exported from `@nav-router/preact/signals/hydrate`.

**Options**

- **`data`** — Serialized route data object returned by `renderPage()`.
- **`shell`** — Outer app factory wrapping [`RouterView`](#routerview), mounted at the router's mount element and unmounted when stopped.

**Example**

```js title="client.js"
import { hydrate } from '@nav-router/preact/hydrate';
import { createApp } from './app.jsx';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createApp(), { data });
```

```jsx title="client.jsx"
import { hydrate } from '@nav-router/preact/hydrate';
import { createApp, Shell } from './app.jsx';

await hydrate(createApp(), { data, shell: (app) => <Shell app={app} /> });
```

- **Route mismatches** — When a client guard denies access or recovers from a server failure, the router replaces the server markup.
- **Protected content** — Protect user-specific pages with a `permission` or `redirect` guard, since hydration adopts server markup as rendered.
- **JSON serialization** — Values returned by `data()` pass through JSON, so instances like `Date` arrive in the browser as strings.
- **Signals in `data()`** — Signals read inside `data()` begin tracking reactive updates once that route loads in the browser.
:::

## View adapter

:::entry
### `PreactView` :kind[class]

```js signature
class PreactView extends View
```

[`View`](/api/view/) adapter that renders Preact components for route views, layouts, named slots, and status views:

- **Component props** — Passes route parameters, query values, loaded `data`, `user`, and page state as component props.
- **Children and named slots** — Passes child views as `children` and named slots as matching layout props like `sidebar`, projecting each filled slot to the nearest layout.
- **Errors** — Forwards uncaught component render errors to `router.onError` while keeping surrounding layouts mounted.
:::

## Signals

Import from `@nav-router/preact/signals` when your app uses Preact Signals. Exports the full integration surface with factories returning a [`SignalsRouter`](#signalsrouter).

:::entry
### `SignalsRouter` :kind[class]

```js signature
new SignalsRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass powered by `@preact/signals`. View props and router state are signal-backed, and route hooks re-evaluate whenever a signal they read changes.

Because `router.current` updates on every navigation including query changes, derive single fields so effects only re-run when that part changes:

```js
const pathname = computed(() => router.current?.pathname);
```

**Example**

```jsx title="app.jsx"
import { createRouter } from '@nav-router/preact/signals';
import { signal } from '@preact/signals';

export const user = signal(null);

const app = createRouter({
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

Updating `user.value` re-runs the active permission guard and updates the rendered page in place.
:::
