---
title: '@nav-router/svelte'
lede: Renders Svelte 5 components as route views and nested layouts, with router state that templates and effects track.
import: import { router } from '@nav-router/svelte'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/svelte
```

Requires the same version of `nav-router`, and `svelte` (`>=5.18`), as peer dependencies.

`@nav-router/svelte` re-exports every class and helper from `nav-router`, including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/), and replaces `router` and `createRouter` with `svelteRouter`.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
svelteRouter(options?)
```

Creates a [`SvelteRouter`](#svelterouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` (for modules exporting their own `router`) and `svelteRouter`.

**Example**

```svelte title="layout.svelte"
<script>
  let { children, sidebar } = $props();
</script>

<div class="shell">
  <aside>{@render sidebar?.()}</aside>
  <main>{@render children?.()}</main>
</div>
```

```svelte title="team.svelte"
<script>
  let { data, params } = $props();
</script>

<h1>{data.team.name} ({params.org})</h1>
```

```svelte title="team-sidebar.svelte"
<script>
  import { href } from '@nav-router/svelte';

  let { params } = $props();
</script>

<a href={href('team', { org: params.org })}>Overview</a>
```

```js title="app.js"
import { router } from '@nav-router/svelte';
import Layout from './layout.svelte';
import TeamSidebar from './team-sidebar.svelte';
import Team from './team.svelte';

const app = router({
  mount: '#app',
  layout: Layout,
  routes: [
    {
      name: 'team',
      path: '/teams/:org',
      async data({ params, signal }) {
        const res = await fetch(`/api/teams/${params.org}`, { signal });
        return { team: await res.json() };
      },
      slots: { sidebar: TeamSidebar },
      view: Team,
    },
  ],
});

await app.start();
```
:::

:::entry
### `SvelteRouter` :kind[class]

```js signature
new SvelteRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass on Svelte 5 runes:

- **Live router state:** `router.page`, `router.pending`, `router.user`, or one key of `router.params`, read in a template, a `$derived` or an `$effect`, is tracked as `$state` would be.
- **One part of `current`:** `router.current` is one value, set again on every navigation. A filter or a tab that writes the query wakes whatever reads `current`, an `$effect` that reads only `current.pathname` included. Read the part through a `$derived` and the effect runs only when that part changes: `const pathname = $derived(router.current?.pathname)`.
- **Reactive route options:** `data`, `permission`, and `title` track the state they read and run again when it changes.

Inherits all [`Router`](/api/router/) and [`ReactiveRouter`](/api/reactive-router/) properties and methods.
:::

## View adapter

:::entry
### `RouterView` :kind[component]

```svelte signature
<RouterView router={app} />
```

Renders a [`SvelteRouter`](#svelterouter) inside an existing Svelte 5 app instead of passing `mount` and calling `app.start()`.

- **Lifecycle:** Starts the router before sibling `onMount` / `$effect` hooks run, and stops it when unmounted. Throws if `router` is omitted or if `app.start()` was already called.
- **One place for each router:** A second `<RouterView>` with the same router takes the page over without stopping the router or re-running `data()`, and the first shows nothing. Component-local `$state` starts fresh in the new place.
- **Context:** `setContext()` values from components above `<RouterView>` reach every layout, named slot, page, and status view.
- **Layouts:** Inside route layouts, render `{@render children?.()}` rather than `<RouterView />`.
- **Unmount cleanup errors:** A page whose cleanup throws as the app unmounts `<RouterView>` reaches the app instead of `onError`, matching plain Svelte.
- **Multiple routers:** Helpers read the first router created until one starts or its `<RouterView>` unmounts; with multiple active routers, read reactive state on the router instance directly.
:::

:::entry
### `SvelteView` :kind[class]

```js signature
class SvelteView extends View
```

[`View`](/api/view/) adapter that mounts Svelte 5 components for `view`, `layout`, `slots`, and `statusViews`:

- **Live props:** Passes `params`, `query`, `data`, `user`, `page`, `route`, `router`, and `signal` as props. Each is live, so markup that reads `params.org` updates when the URL changes.
- **Children and named slots:** Passes the child view to a layout as the `children` snippet, and each named slot as a snippet prop of the slot's name, such as `sidebar`. The prop is `undefined` while nothing fills the slot. A filled slot goes to the nearest layout above the route that fills it.
- **Context:** What a layout sets with `setContext()` reaches the view and the slots inside it.
- **Svelte 5 only:** A layout that uses Svelte 4's `<slot />` isn't supported.
:::

## Server rendering and hydration

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/svelte/hydrate';

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded `data` (keyed by `route.id`) without re-running `data()` or flashing a loading view, then begins intercepting client navigation. Lives under `@nav-router/svelte/hydrate` so client-only SPAs that never import it do not bundle Svelte's hydration runtime.

- **Router-owned mount (`mount: '#app'`):** Uses Svelte's `hydrate()` when the target holds the server page for the same routes, and clears and falls back to `mount()` when the target is empty or the browser resolved a different page (such as a signed-out redirect or refusal).
- **Outer shell (`<RouterView {router} />`):** Pass `{ data, shell: App }` (and optional `props`), the same `shell` passed to `renderPage()`. `hydrate()` mounts the shell at `mount` and unmounts it on `router.stop()`.

**Example**

```js title="client.js"
import { hydrate } from '@nav-router/svelte/hydrate';
import App from './App.svelte';
import { createApp } from './router.js';

const app = createApp();
await hydrate(app, { data: window.__NAV_DATA__, shell: App });
```
:::

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/svelte/server';

renderPage(url, createApp, options?)
```

Resolves `url` against a per-request [`SvelteRouter`](#svelterouter) inside `AsyncLocalStorage` and renders the active tree with `svelte/server`, returning `{ status, location, title, html, head, data, router }`:

- **Status codes:** `200` on match, `302` with `location` on route or `signInRoute` redirect, `403` on refusal, `404` on not found, and `500` when `data()` or a Svelte view throws.
- **Outer shell:** Pass `{ shell: App }` (and optional `props`) to render an outer Svelte component containing `<RouterView {router} />`.
- **Serialization and escaping:** Data returned by `data()` must be JSON-serializable; escape `<` (for example `.replace(/</g, '\\u003c')`) before embedding `data` inside a `<script>` tag, and HTML-escape `title` before writing it into `<title>`.
:::
