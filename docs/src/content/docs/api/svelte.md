---
title: '@nav-router/svelte'
lede: Renders Svelte 5 components as route views and nested layouts with rune-tracked router state.
import: import { createRouter, NavLink, RouterView } from '@nav-router/svelte'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/svelte
```

Requires matching versions of `nav-router` alongside Svelte 5.18 or later. Re-exports core navigation and matching helpers from [nav-router](/api/router/) alongside Svelte's router factory and components.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
svelteRouter(options?)
```

Creates a [SvelteRouter](#svelterouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` for modules exporting their own router binding.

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

```js title="app.js"
import { createRouter } from '@nav-router/svelte';
import Layout from './layout.svelte';
import TeamSidebar from './team-sidebar.svelte';
import Team from './team.svelte';

const app = createRouter({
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

[ReactiveRouter](/api/reactive-router/) subclass built on Svelte 5 runes:

- **Live router state** — Reading fields like `router.page` or individual keys on `router.params` inside templates and runes tracks updates.
- **Narrowing `current` reads** — Wrap single fields like `router.current?.pathname` in `$derived()` so effects skip unrelated query updates.
- **Reactive route options** — Guards, `data`, and `title` track reactive state they read and re-evaluate in place when it changes.
:::

## View adapter

:::entry
### `NavLink` :kind[component]

```svelte signature
<NavLink to="member" args={{ org: 'acme', id: 1 }}>Ada</NavLink>
```

Renders an anchor link for navigation menus that sets `aria-current="page"` on exact matches and `aria-current="true"` on active parent sections. For regular content links, render `<a href={href(...)}>`.

**Props**

- `to` — Name of the target route or section.
- `args` — Route parameters and query values, matching [href()](/api/router/#href). When omitted, matches any parameter values on that route.
- `bind:ref` — Optional bindable reference to the rendered `<a>` element.
- Standard anchor attributes, overriding generated attributes when supplied.

```svelte title="Menu.svelte"
<script>
  import { NavLink } from '@nav-router/svelte';
</script>

<nav>
  <NavLink to="home">Home</NavLink>
  <NavLink to="team" args={{ org: 'acme' }} class="tab">Team</NavLink>
</nav>
```

```css
nav a[aria-current] { font-weight: 600; }
```
:::

:::entry
### `RouterView` :kind[component]

```svelte signature
<RouterView router={app} />
```

Renders a [SvelteRouter](#svelterouter) inside an existing Svelte 5 app in place of the `mount` setting.

- **Lifecycle** — Starts the router before sibling mount hooks run and stops it on unmount. Create the router outside your components without calling `start()`.
- **Context** — Values from `setContext()` above `<RouterView>` reach every layout, named slot, page, and status view.
- **Layouts** — Render `{@render children?.()}` inside route layouts rather than nesting `<RouterView />`.
- **Single active view** — Mounting a second `<RouterView>` for the same router transfers the rendered page without re-running `data()`.
:::

:::entry
### `SvelteView` :kind[class]

```js signature
class SvelteView extends View
```

[View](/api/view/) adapter that mounts Svelte 5 components for route views, layouts, named slots, and status views:

- **Live props** — Passes route parameters, query values, loaded `data`, `user`, and page state as reactive props so templates update in place.
- **Snippets and context** — Passes child views as the `children` snippet, named slots as matching snippet props like `sidebar`, and forwards `setContext()` values to nested views.
:::

## Server rendering and hydration

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/svelte/hydrate';

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded route data without re-running `data()` or flashing a loading view, then begins intercepting client navigation.

- **Router-owned mount** — Calls Svelte's `hydrate()` when the mount target matches the server routes, or clears and mounts fresh when a client guard resolves elsewhere.
- **Outer shell** — Pass `{ data, shell: App }` and optional `props` to hydrate an outer component containing `<RouterView>`, unmounted on stop.

```js title="client.js"
import { hydrate } from '@nav-router/svelte/hydrate';
import App from './App.svelte';
import { createApp } from './router.js';

await hydrate(createApp(), { data: window.__NAV_DATA__, shell: App });
```
:::

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/svelte/server';

renderPage(url, createApp, options?)
```

Resolves `url` against an isolated per-request router and renders the active tree with `svelte/server`:

- **Response object** — Resolves to HTTP `status`, redirect `location`, document title, body and head HTML, serialized route data, and the stopped router.
- **Status codes** — Returns 200 on match, 302 on redirect, 403 on guard refusal, 404 when unmatched, or 500 when data or rendering throws.
- **Outer shell** — Pass `{ shell: App }` and optional `props` to wrap the render in an outer component containing `<RouterView {router} />`.
- **Escaping output** — Escape `<` as `\u003c` before embedding serialized JSON inside a script tag, and HTML-escape the document title.
:::
