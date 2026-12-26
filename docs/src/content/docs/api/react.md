---
title: '@nav-router/react'
lede: Renders React 18 and 19 components as route views and nested layouts with synchronous navigation commits.
import: import { createRouter, NavLink, RouterView, useRouter, useView } from '@nav-router/react'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/react
```

Requires matching versions of `nav-router` alongside React 18 or later. Re-exports core navigation and matching helpers from [nav-router](/api/router/) alongside React's router factory, hooks, and components.

## Router and hooks

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
reactRouter(options?)
```

Creates a [ReactRouter](#reactrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` for modules exporting their own router binding.

```jsx title="app.jsx"
import { createRouter, href } from '@nav-router/react';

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
### `ReactRouter` :kind[class]

```js signature
new ReactRouter(options?)
```

[Router](/api/router/) subclass for React apps. Commits page updates with `flushSync` so rendered views stay in step with URL and scroll changes.
:::

:::entry
### `useRouter()` :kind[function]

```js signature
useRouter(read)
```

Subscribes a component to the enclosing or active router, re-rendering when the value returned by `read(router)` changes. Passing a selector function is required.

```jsx title="loading-bar.jsx"
import { useRouter } from '@nav-router/react';

export function LoadingBar() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <div className="loading-bar" role="status" /> : null;
}
```
:::

:::tip[Returning an object or array]
Returning a plain object or array whose top-level values match the previous result via `Object.is` skips re-rendering.
:::

:::entry
### `useView()` :kind[function]

```js signature
useView(name)
```

Returns the render context of an enclosing leaf route or parent section named `name` from any descendant component, including parameters, query values, and loaded `data`.

```jsx title="remove-button.jsx"
import { useView } from '@nav-router/react';

export function RemoveButton() {
  const { params, data } = useView('member');
  return <button onClick={() => removeMember(params.id)}>Remove {data.member.name}</button>;
}
```

- **Stable during loads** — Reflects the rendered page on screen while the next route loads; read `r.current` via `useRouter()` for the committed URL.
- **Layouts and slots** — Accepts the layout's own route name or any active ancestor section above it.
- **Routes in their own files** — Takes the route that `section()` or `route()` returned in place of a name: `useView(member)`.
- **Strict route check** — Throws and forwards to `onError` if `name` is not active above the component.
- **Status views** — Not-found, forbidden, and error views replace the target page route, so read parameters from those views' own props.
:::

:::entry
### `NavLink` :kind[component]

```jsx signature
<NavLink to="member" args={{ org: 'acme', id: 1 }}>Ada</NavLink>
```

Renders an anchor link for navigation menus that sets `aria-current="page"` on exact matches and `aria-current="true"` on active parent sections. For regular content links, render a standard anchor with [href()](/api/router/#href).

**Props**

- `to` — Name of the target route or section, or the route that `section()` or `route()` returned.
- `args` — Route parameters and query values, matching [href()](/api/router/#href). When omitted, matches any parameter values on that route.
- Standard anchor attributes and `ref`, overriding generated attributes when supplied.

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

Renders a router's pages inside an existing React root in place of a mount selector. Starts the router on mount and stops it on unmount, so create the router outside your components without calling `start()`.

```jsx title="main.jsx"
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterView } from '@nav-router/react';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { ThemeProvider } from './theme.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <Header />
      <RouterView router={app} />
    </ThemeProvider>
  </StrictMode>,
);
```

- **Context** — React Context from surrounding providers reaches every layout, slot, page, and status view.
- **Sibling components** — Components beside [RouterView](#routerview) can render `<NavLink>` and call `useRouter()` immediately, while the rendered page stays null until first commit.
- **Single active view** — Swapping one `RouterView` for another in the same render moves the page without loading its data again. Mounting a second beside the first transfers ownership and restarts data loading there.
- **Suspense** — Wrap `{children}` in `<Suspense>` inside your layout so suspending child views do not hold back the outer shell.
- **Testing** — Render `<RouterView router={app} />` with React Testing Library; see [Testing](/guides/react/testing/).
:::

## Server rendering

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/react/server'

renderPage(url, createApp, options?)
```

Renders `url` to HTML on the server using an isolated router returned by `createApp`.

**Returns** a promise resolving to:

- `status` — HTTP status code: 200 on match, 302 on redirect, 403 when forbidden, 404 when not found, or 500 on an uncaught error.
- `location` — Redirect destination URL, or `null`.
- `title` and `html` — Unescaped document title and rendered page markup.
- `data` — Loaded route data keyed by route ID for [`hydrate()`](#hydrate).
- `router` — The stopped per-request router instance.

**Options**

- `shell` — Function `(router) => ReactNode` wrapping [`RouterView`](#routerview) in an outer React tree.
- `identifierPrefix` — Prefix for `useId`, matching the value passed to `hydrate()`.

```jsx title="server.jsx"
import { renderPage } from '@nav-router/react/server';
import { App, createApp } from './app.jsx';

const page = await renderPage(request.url, () => createApp({ identity: () => readSession(request) }));
const wrapped = await renderPage(request.url, createApp, { shell: (app) => <App router={app} /> });
```

- **Errors** — Uncaught component errors forward to `onError` once and render the nearest error view while keeping outer layouts mounted.
- **Suspense** — Renders synchronously via `renderToString`, emitting fallback HTML inside `<Suspense>` or returning status 500 with the error view when unhandled.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/react/hydrate'

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded route data in place of `start()`, skipping initial fetches on hydrated routes. Resolves to the router once hydration finishes.

**Options**

- `data` — Serialized route data object from [`renderPage()`](#renderpage).
- `shell` — Outer app wrapper around [`RouterView`](#routerview), mounted at the router's mount element and unmounted on stop.
- `url` — Initial URL override when different from `location.href`.
- React `hydrateRoot` error callbacks and `identifierPrefix` forward to the root.

```jsx title="client.jsx"
import { hydrate } from '@nav-router/react/hydrate';
import { App, createApp } from './app.jsx';

const data = JSON.parse(document.getElementById('data').textContent);
await hydrate(createApp(), { data });
await hydrate(createApp(), { data, shell: (app) => <App router={app} /> });
```

- **Route mismatches** — When a client guard denies access or recovers from a server failure, the router replaces the server markup.
- **Protected content** — Guard user-specific pages with `permission` or `redirect`, since hydration adopts server markup as rendered.
- **Early link clicks** — Clicking a link before hydration finishes navigates to that destination once ready.
:::

## View adapter

:::entry
### `ReactView` :kind[class]

```js signature
class ReactView extends View
```

[View](/api/view/) adapter that renders React components for route views, layouts, named slots, and status views:

- **Component props** — Passes route parameters, query values, loaded `data`, `user`, and page metadata as props.
- **Children and named slots** — Passes child views as `children` and named slots as matching layout props like `sidebar`, preserving React Context.
- **Error boundaries** — Isolates render errors per view and forwards them to `router.onError` while keeping parent layouts mounted.
:::
