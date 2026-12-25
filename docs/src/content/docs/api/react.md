---
title: '@nav-router/react'
lede: Renders React 18 and 19 components as route views and nested layouts with synchronous navigation commits.
import: import { router, useRouter } from '@nav-router/react'
updated: 2026-12-25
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
  description: Selector function called with the router of the page the component is in, or with the active router from [`getRouter()`](/api/router/#getrouter) for a component beside a [`RouterView`](#routerview). Required — calling `useRouter()` without `read` throws.
```

**Returns**

```returns
type: T
description: Current value returned by `read(router)`.
```

**Example**

```jsx title="loading-bar.jsx"
import { useRouter } from '@nav-router/react';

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
### `useView()` :kind[function]

```js signature
useView(name)
```

Gives a component what the view around it was given as its props: `params`, `query`, `data`, `user`, `page`, `route` and `router`. The component can be any number of levels below the view.

**Parameters**

```params
- name: name
  type: string
  required: true
  description: The page's route, or a section the page is in.
```

**Example**

```jsx title="remove-button.jsx"
import { useView } from '@nav-router/react';

export function RemoveButton() {
  const { params, data } = useView('member');
  return <button onClick={() => removeMember(params.id)}>Remove {data.member.name}</button>;
}
```

- **While the next page loads**, it goes on saying what the page on screen is. `useRouter((r) => r.current)` is the address, which moves on first.
- **In a layout or a slot**, the names are the layout's own route and the sections above it.
- **A wrong name throws**, as does a component that is in no page. The error goes to `onError` like any other of that view, so a page never works with another page's params.
- **In a not-found, forbidden or error view** the page's own route isn't there, so read `params` from that view's props.
:::

:::entry
### `NavLink` :kind[component]

```jsx signature
<NavLink to="member" args={{ org: 'acme', id: 1 }}>Ada</NavLink>
```

An `<a>` for a menu, which says when somebody is there. On its page it has `aria-current="page"`, and on a page inside its section `aria-current="true"`. Any other link is an `<a>` with [`href()`](/api/router/#href).

**Props**

- `to` — The name of a route or a section.
- `args` — Its params and query values, as for `href()`. Without them the link is current for any.
- Any attribute of an `<a>`, and `ref`. One you give wins over the link's own.

**Example**

```jsx title="menu.jsx"
import { NavLink } from '@nav-router/react';

export const Menu = () => (
  <nav>
    <NavLink to="home">Home</NavLink>
    <NavLink to="team" args={{ org: 'acme' }} className="tab">Team</NavLink>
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

Shows a router's pages inside an app that has its own React root, in place of `mount`. It starts the router when it mounts and stops it when it is removed, so the app never calls `start()`. Create the router outside your components and export it.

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
- **One place for each router:** A second `<RouterView>` with the same router takes the page over, and the first shows nothing. The router starts again there, so `data` is loaded again.
- **Suspense:** A page that suspends shows the nearest `<Suspense>` in your app. With none, React 19 holds back your whole app until the page is ready, so put one around `{children}` in the layout.
- **Tests:** `render(<RouterView router={app} />)` from React Testing Library works in a real browser, such as Vitest's browser mode.
:::

## Server rendering

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/react/server'

renderPage(url, createApp, options?)
```

Renders the page at `url` to HTML on a server. `createApp` returns a router for this request alone, and may be async. Everything a request reads through `getRouter()`, `href()` or `useRouter()` is its own router, however many are rendered at once.

**Returns** a promise of:

- `status` — `200`, `302` with a `location`, `403`, `404`, or `500` when a load or a component failed.
- `location` — Where a redirect goes, or `null`.
- `title` — The page's title, not escaped.
- `html` — The page. The not-found, forbidden and error views are in it.
- `data` — What each `data` function returned, for [`hydrate()`](#hydrate).
- `router` — The request's router, stopped.

**Options**

- `shell` — A function of the router that returns the whole app around a [`RouterView`](#routerview). Leave it out for an app that renders into `mount`.
- `identifierPrefix` — React's prefix for the ids of `useId`. Give `hydrate()` the same one.

**Example**

```jsx title="server.jsx"
const page = await renderPage(request.url, () => createApp({ identity: () => readSession(request) }));

// an app with its own React root
const page = await renderPage(request.url, createApp, { shell: (app) => <App router={app} /> });
```

- **Errors:** A component that throws goes to `onError`, once. Its error view is rendered in its place, and the layouts around it stay.
- **Suspense:** The page is rendered in one piece with `renderToString`. A component that suspends inside a `<Suspense>` sends the fallback, and the rest renders in the browser. With no `<Suspense>` it is an error. A view that throws under one is a 500 with its error view. Only a `<Suspense>` inside the view itself keeps its fallback and the 200.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/react/hydrate'

hydrate(router, options?)
```

Starts a router on a page the server rendered. React takes the HTML over as it is, and the `data` functions the server ran don't run again. Resolves to the router once the page is taken over.

**Options**

- `data` — The `data` from [`renderPage()`](#renderpage), after a trip through JSON.
- `shell` — The function given to [`renderPage()`](#renderpage), for an app with a [`RouterView`](#routerview). The app is mounted at the router's `mount`, and unmounted by `app.stop()`.
- `url` — The page's address, when it isn't `location.href`.
- `onRecoverableError`, `onCaughtError`, `onUncaughtError`, `identifierPrefix` — The options of React's own `hydrateRoot`.

**Example**

```jsx title="client.jsx"
const app = createApp();
const data = JSON.parse(document.getElementById('data').textContent);
await hydrate(app, { data });

// an app with its own React root
await hydrate(app, { data, shell: (app) => <App router={app} /> });
```

- **Another page than the server's:** When a guard refuses in the browser, or a load that failed on the server works, the server's page is cleared and the browser's own is drawn. Nothing is reported. A failed hydration in the console, error #418 in production, is a mismatch in your views.
- **Private pages need a guard:** The page is taken over as the server drew it, for whoever the server read. A page with no guard that shows less to somebody signed out is still the same page.
- **A click before the page is taken over** goes to the page clicked. The server's page stays on screen until that one is ready.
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
