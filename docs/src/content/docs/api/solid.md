---
title: '@nav-router/solid'
lede: Renders Solid components with fine-grained reactive props and signal-tracked route hooks on nav-router, with a second entry point for Solid 1.
import: import { router } from '@nav-router/solid'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

Requires the same version of `nav-router`, and `solid-js` (`>=2.0`) and `@solidjs/web` (`>=2.0`), as peer dependencies. An app on Solid 1 imports from [`@nav-router/solid/1`](#solid-1), which needs `solid-js` alone.

`@nav-router/solid` re-exports every class and helper from `nav-router` — including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/) — while replacing `router` and `createRouter` with `solidRouter`.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
solidRouter(options?)
```

Creates a [`SolidRouter`](#solidrouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` (for modules exporting their own `router`) and `solidRouter`.

**Example**

```tsx title="app.tsx"
import { href, isActive, router } from '@nav-router/solid';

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
      view: TeamPage,
    },
  ],
});

await app.start();
```
:::

:::warning[Do not destructure component props]
`props.data`, `props.params`, `props.query`, `props.user`, and `props.page` are reactive getters. Read them inside JSX or reactive expressions (`props.data.team`) rather than destructuring `{ data }` at the top of your component.
:::

:::entry
### `SolidRouter` :kind[class]

```js signature
new SolidRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass wired to `solid-js` reactivity:

- **Signal-backed router state** — `router.current`, `router.page`, `router.pending`, `router.error`, `router.user`, `router.params`, `router.query`, and `router.canGoBack` are Solid signals. Reading them — or calling [`isActive()`](/api/is-active/) and [`isCurrent()`](/api/is-active/#iscurrent) — inside JSX or `createMemo()` subscribes automatically without a separate hook.
- **One part of `current`** — `router.current` is one signal, set again on every navigation. A filter or a tab that writes the query wakes whatever reads `current`, an effect that reads only `current.pathname` included. Read the part through `createMemo()` and the effect runs only when that part changes: `const pathname = createMemo(() => router.current?.pathname)`.
- **Reactive route hooks** — `identity`, `redirect`, `permission`, `data`, and `title` track any Solid signals they read and re-evaluate in place when those signals change.

Inherits all [`Router`](/api/router/) and [`ReactiveRouter`](/api/reactive-router/) properties and methods.
:::

:::entry
### `RouterView` :kind[component]

```jsx signature
<RouterView router={app} />
```

Shows a router's pages inside an app that has its own Solid root, in place of `mount`. It starts the router as it mounts and stops it when it is removed, so the app never calls `start()`. Create the router outside your components, without `mount`, and export it.

**Example**

```jsx title="main.jsx"
import { render } from '@solidjs/web';
import { RouterView } from '@nav-router/solid';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { Theme } from './theme.jsx';

render(
  () => (
    <Theme value='dark'>
      <Header />
      <RouterView router={app} />
    </Theme>
  ),
  document.getElementById('app'),
);
```

- **Context:** Context you provide around it reaches every layout, slot and page, and the loading, error and not-found views of a first visit too.
- **Components beside it:** A component like `Header` can use `href()`, `navigate()` and `isActive()` from its first render. `router.page` is `null` until the first page is ready.
- **One place for each router:** A second `<RouterView>` with the same router takes the page over, and the first shows nothing.
:::

## View adapter

:::entry
### `SolidView` :kind[class]

```js signature
class SolidView extends View
```

[`View`](/api/view/) adapter that mounts Solid components for `view`, `layout`, `slots`, and `statusViews`:

- **Fine-grained `props`** — Mounts each component once and updates `props` (`params`, `query`, `data`, `user`, `page`, `route`, `router`, `signal`, `activeRoutes`) through per-key signal getters. Navigating from `/teams/acme` to `/teams/globex` updates only the DOM expressions reading `props.params.org` or `props.data.team`.
- **Slots as props** — A layout places its child view with `props.children` and each named slot with a prop of the slot's name, such as `props.sidebar`. Solid disposes a view when its route leaves.
:::

## Solid 1

Import from `@nav-router/solid/1` on `solid-js` `1.8.6` or later. It exports the same names, `router()`, [`RouterView`](#routerview), [`SolidRouter`](#solidrouter), and [`SolidView`](#solidview) among them, and routes, layouts, and slots are written the same way.

```bash
npm install nav-router @nav-router/solid solid-js@1
```

```tsx title="app.tsx"
import { router } from '@nav-router/solid/1';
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

const app = router({
  mount: '#app',
  layout: AppLayout,
  routes: {
    member: { path: '/members/:id', view: MemberPage },
  },
});

await app.start();
```

Where Solid 1 behaves differently:

- **Compiling JSX** — Use `vite-plugin-solid`. A build error about `@solidjs/web` means an import is missing its `/1`.
- **Loading resources** — A resource reads as `undefined` until it has loaded. A `permission` or `data` function that reads one runs with `undefined` first, then again with the value. Return a session's promise from `identity`, and every guard waits for it.
- **Pages with their own data** — The new page shows at once. Wrap a resource in `<Suspense>` to show a fallback while it loads.
- **Destructured layouts** — `({ children }) => ...` renders no page at all. Read `props.children` where the page goes.
- **Uncaught errors** — An effect, a memo, or JSX of your own that throws outside the router's views goes to `onError`, but Solid 1 then drops the rest of that update, so an effect may never run again or the page may stop changing. Wrap what can throw in an `<ErrorBoundary>`.
