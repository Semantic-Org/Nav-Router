---
title: '@nav-router/solid'
lede: Renders Solid components with fine-grained reactive props and signal-tracked route hooks, including a dedicated Solid 1 entry point.
import: import { createRouter } from '@nav-router/solid'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

Requires matching versions of `nav-router` alongside Solid 2 and its web runtime. Solid 1 apps import from [`@nav-router/solid/1`](#solid-1) instead.

Re-exports core navigation and matching helpers from [`nav-router`](/api/router/) alongside Solid's router factory and view component.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
solidRouter(options?)
```

Creates a [`SolidRouter`](#solidrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` for modules exporting their own router binding.

**Example**

```tsx title="app.tsx"
import { createRouter, href, isActive } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <div class="shell">
      <nav>
        <a href={href('team', { org: 'acme' })} class={{ active: isActive('team') }}>
          Acme
        </a>
      </nav>
      <main>
        {props.children}
      </main>
    </div>
  );
}

function TeamPage(props) {
  return <h1>{props.data.team.name} ({props.params.org})</h1>;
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
      view: TeamPage,
    },
  ],
});

await app.start();
```
:::

:::warning[Do not destructure component props]
View props on Solid components are reactive getters. Read properties like `props.data.team` inside JSX or reactive expressions rather than destructuring them in the parameter list.
:::

:::entry
### `SolidRouter` :kind[class]

```js signature
new SolidRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass wired to Solid's reactivity system:

- **Signal-backed router state** — Reading `router.current` or calling [`isActive()`](/api/is-active/) inside JSX or memos subscribes without a separate hook.
- **Narrowing `current` reads** — Because `router.current` updates on every navigation including query changes, wrap single fields in `createMemo()` so effects only run when that property changes.
- **Reactive route hooks** — Guards, `data`, and `title` track any Solid signals they read and re-evaluate in place when those signals change.

Inherits all [`Router`](/api/router/) and [`ReactiveRouter`](/api/reactive-router/) properties and methods.
:::

:::entry
### `NavLink` :kind[component]

```jsx signature
<NavLink to="member" args={{ org: 'acme', id: 1 }}>Ada</NavLink>
```

Renders an anchor link for navigation menus that sets `aria-current="page"` on exact matches and `aria-current="true"` on active parent sections.

For regular content links, render a standard anchor with [`href()`](/api/router/#href).

**Props**

- `to` — Name of the target route or section.
- `args` — Route parameters and query values, matching `href()`. When omitted, matches any parameter values on that route.
- Standard anchor attributes and `ref`, overriding generated attributes when supplied.

Passing every attribute on takes Solid's own `spread()`, about 3 kB in an app that has no `{...props}` on an element yet.

**Example**

```jsx title="menu.jsx"
import { NavLink } from '@nav-router/solid';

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

Renders a router's pages inside an existing Solid root instead of mounting directly to an element. Starts the router on mount and stops it on unmount, so create the router outside your components without calling `start()`.

**Example**

```jsx title="main.jsx"
import { render } from '@solidjs/web';
import { RouterView } from '@nav-router/solid';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { Theme } from './theme.jsx';

render(
  () => (
    <Theme value="dark">
      <Header />
      <RouterView router={app} />
    </Theme>
  ),
  document.getElementById('app'),
);
```

- **Context** — Solid context provided around `<RouterView>` reaches every layout, slot, page, and status view.
- **Sibling components** — Components beside `RouterView` can call navigation and matching helpers from their first render, while `router.page` remains null until first commit.
- **Single active view** — Mounting a second `<RouterView>` for the same router transfers the active page there and clears the first.
:::

## Server rendering

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/solid/server'

renderPage(url, createApp, options?)
```

Renders the page at `url` to HTML on the server using a fresh router per request. Concurrent requests keep isolated router contexts across async boundaries.

**Returns** a promise resolving to:

- `status` — HTTP status code: `200` on match, `302` on redirect, `403` when forbidden, `404` when not found, or `500` on an uncaught error.
- `location` — Redirect destination URL, or `null`.
- `title` — Unescaped document title string.
- `head` — Solid's hydration script and any `useHead()` tags to insert into `<head>`.
- `html` — Rendered page markup, including status views when triggered.
- `data` — Loaded route data for [`hydrate()`](#hydrate), or empty when status is 500.
- `router` — The stopped per-request router instance.

**Options**

- `shell` — Function `(router) => JSX.Element` returning your outer app around [`RouterView`](#routerview).
- `manifest` — Solid asset manifest for Solid's own component lazy loading; route [`lazy()`](/api/lazy/) loaders need no manifest.

**Example**

```tsx title="server.tsx"
import { renderPage } from '@nav-router/solid/server';
import { createApp, Shell } from './app.tsx';

const { status, location, title, head, html, data } = await renderPage(request.url, () => createApp({ user }));

// With an outer Solid app shell
const page = await renderPage(request.url, createApp, { shell: (app) => <Shell app={app} /> });
```

- **SSR compiler** — Enable `solid({ ssr: true })` in your Vite config for both server and client bundles so Solid emits hydration markers.
- **Async memos** — Waits for async memos to settle before returning the completed HTML and serialized values.
- **Errors** — Uncaught component errors forward to `onError` and render the nearest error view while keeping outer layouts mounted.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/solid/hydrate'

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded route data in place of `start()`, skipping initial fetches on hydrated routes. Resolves to the router once hydration completes.

**Options**

- `data` — Serialized route data object returned by [`renderPage()`](#renderpage).
- `shell` — Function `(router: SolidRouter) => JSX.Element` returning your outer app around [`RouterView`](#routerview), hydrated at the router's mount element and disposed when stopped.
- `url` — Initial URL override when different from `location.href`.

**Example**

```tsx title="client.tsx"
import { hydrate } from '@nav-router/solid/hydrate';
import { createApp, Shell } from './app.tsx';

const data = JSON.parse(document.getElementById('data').textContent);
await hydrate(createApp({ user }), { data });

// With an outer Solid app shell
await hydrate(createApp({ user }), { data, shell: (app) => <Shell app={app} /> });
```

- **Route mismatches** — When a client guard denies access or recovers from a server failure, the router clears the server markup and renders fresh.
- **Protected content** — Protect user-specific pages with a `permission` or `redirect` guard and initialize the browser with the same user the server read.
- **Signals in `data`** — Signals read inside `data()` start tracking reactive updates once that route loads in the browser.
:::

## View adapter

:::entry
### `SolidView` :kind[class]

```js signature
class SolidView extends View
```

[`View`](/api/view/) adapter that mounts Solid components for route views, layouts, named slots, and status views:

- **Fine-grained props** — Mounts each component once and updates `props` through per-key signal getters so parameter changes update only matching DOM expressions.
- **Slots as props** — Layouts render child views with `props.children` and named slots with matching props like `props.sidebar`, disposing views when routes deactivate.
:::

## Solid 1

Import from `@nav-router/solid/1` on Solid 1.8.6 or later. Exports the same router factories, [`NavLink`](#navlink), [`RouterView`](#routerview), and view classes with identical route and layout definitions.

```bash
npm install nav-router @nav-router/solid solid-js@1
```

```tsx title="app.tsx"
import { createRouter } from '@nav-router/solid/1';
import { createResource, Suspense } from 'solid-js';

function AppLayout(props) {
  return <main>{props.children}</main>;
}

function MemberPage(props) {
  const [posts] = createResource(() => props.params.id, fetchPosts);
  return (
    <Suspense fallback={<p>Loading posts</p>}>
      <p>{posts()?.length} posts</p>
    </Suspense>
  );
}

const app = createRouter({
  mount: '#app',
  layout: AppLayout,
  routes: {
    member: { path: '/members/:id', view: MemberPage },
  },
});

await app.start();
```

For server rendering on Solid 1.9.16 or later, import from `@nav-router/solid/1/server` and `@nav-router/solid/1/hydrate`.

Where Solid 1 differs from Solid 2:

- **JSX compiler** — Configure `vite-plugin-solid`; build errors mentioning `@solidjs/web` indicate an import missing the `/1` subpath.
- **Resources in hooks** — Resources read as `undefined` until loaded; resolve sessions in `identity` so permission guards wait for the resolved user.
- **Client suspense** — Wrap component resources in `<Suspense>` to display a fallback while loading.
- **Server resources** — Wrap every server-rendered resource in `<Suspense>` so SSR waits for completion before serializing.
- **Layout props** — Never destructure `{ children }` in layout parameters; read `props.children` directly inside JSX.
- **Error boundaries** — Wrap effects or components that may throw outside route views in `<ErrorBoundary>` so Solid 1 isolates the failure.
