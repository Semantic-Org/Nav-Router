# @nav-router/svelte

Svelte 5 integration for `nav-router` (`svelte >= 5.18`).

Layouts are plain Svelte 5 components: the default slot arrives as `children`, named slots arrive as snippet props (absent when empty, so `{#if sidebar}{@render sidebar()}{:else}...{/if}` shows your fallback), and `setContext`/`getContext` crosses from layouts into views and named slots. Svelte 4 `<slot />` layouts are not supported; use Svelte 5 `children` and named snippet props (`{@render children()}`).

A route fills a named slot with `slots: { sidebar: Sidebar }`, and the view goes to the nearest layout above it. A section with a layout of its own takes the slot, so a page inside it can't fill the root layout's `sidebar` unless the root names that slot, with a default view or `null`. Child routes write their full path, so any URL can be found with one search. Every view receives reactive props: `params`, `query`, `data`, `route`, `router`, `user`, `page`, and `signal`.

```svelte
<!-- layout.svelte -->
<script>
  import { NavLink } from '@nav-router/svelte';

  let { children, sidebar } = $props();
</script>

<nav>
  <NavLink to="home">Home</NavLink>
  <NavLink to="item" args={{ id: '1' }}>Item 1</NavLink>
</nav>
<aside>
  {#if sidebar}
    {@render sidebar()}
  {:else}
    <p>No sidebar on this page.</p>
  {/if}
</aside>
<main>{@render children?.()}</main>
```

```js
import { lazy, router } from '@nav-router/svelte';
import Layout from './layout.svelte';
import Home from './home.svelte';
import Sidebar from './sidebar.svelte';

const app = router({
  mount: '#app',
  layout: Layout,
  index: { name: 'home', view: Home },
  routes: {
    item: {
      path: '/item/:id',
      slots: { sidebar: Sidebar },
      view: lazy(() => import('./item.svelte')),
    },
  },
});

app.start();
```

Use `<NavLink to="item" args={{ id: '1' }}>Item 1</NavLink>` in navigation menus: it renders a plain `<a>` with `aria-current="page"` on the target page and `aria-current="true"` on pages inside that section, forwards all anchor attributes (app attributes win), and supports `bind:ref` for the underlying `<a>` element. For regular content links, render `<a href={href(...)}>`.

It needs Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. For older browsers add `@nav-router/polyfill`, which only browsers without `window.navigation` download (and `@nav-router/polyfill/sync` for `jsdom` tests); without it every link loads a new document there. A link to a URL no route matches loads a new document too, and what the app held in memory is gone, so add a route with `path: '/*'` to keep it in the app, and have it answer not found, `data: ({ notFound }) => notFound()`, with the page to show in `statusViews: { notFound: NotFound }` on the router. A server then sends a 404 for it too. Server rendering and client hydration are available via `@nav-router/svelte/server` and `@nav-router/svelte/hydrate`.

Routes can live in files of their own. A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })` takes the route itself.

## Mounting inside an existing Svelte app

When your app already calls Svelte's `mount()` — for providers using `setContext()`, shared headers, or `@testing-library/svelte` — leave out `mount` and `app.start()`, and render `<RouterView router={app} />` where the router's pages belong:

```js
// router.js
import { router } from '@nav-router/svelte';
import Home from './home.svelte';

export const app = router({
  index: { name: 'home', view: Home },
});
```

```svelte
<!-- App.svelte -->
<script>
  import { setContext } from 'svelte';
  import { RouterView } from '@nav-router/svelte';
  import { app } from './router.js';

  setContext('theme', 'dark');
</script>

<RouterView router={app} />
```

`<RouterView>` starts the router before sibling `onMount` / `$effect` hooks run, and stops it when unmounted. When your app puts the same router in another `<RouterView>` (for example when swapping responsive shells), the page moves there without stopping the router or re-running `data()`, while component-local `$state` starts fresh in the new place. Anything set with `setContext()` above `<RouterView>` reaches every layout, named slot, page, and status view. Do not also call `app.start()`, and in layouts render `{@render children?.()}` rather than `<RouterView />`. A page whose cleanup throws as the app unmounts `<RouterView>` reaches the app instead of `onError`, matching plain Svelte. With more than one router on the page, read state directly on the router you mean (`app.page`) instead of `getRouter()`.

## Server rendering and hydration

Render a request on the server with `renderPage()` from `@nav-router/svelte/server`, passing a factory that creates a fresh router per request so concurrent requests never share state:

```js
// server.js
import { renderPage } from '@nav-router/svelte/server';
import { createApp } from './router.js';

const { status, location, title, html, head, data } = await renderPage(
  request.url,
  () => createApp(requestUser),
);
// Escape `<` before embedding JSON in a <script> tag, and HTML-escape `title` in <title>:
const json = JSON.stringify(data).replace(/</g, '\\u003c');
```

On the client, call `hydrate(app, { data })` from `@nav-router/svelte/hydrate` instead of `app.start()` to adopt the server HTML without re-running `data()`:

```js
// client.js
import { hydrate } from '@nav-router/svelte/hydrate';
import { createApp } from './router.js';

const app = createApp();
await hydrate(app, { data: window.__NAV_DATA__ });
```

With an outer `App.svelte` shell containing `<RouterView {router} />`, pass `{ shell: App }` (and optional `props`) to both `renderPage()` on the server and `hydrate(app, { data, shell: App })` on the client. `hydrate()` mounts the shell at the router's `mount` element (hydrating when the server's page matches, or clearing and mounting fresh when the browser redirects or refuses) and unmounts it when `app.stop()` runs. What `data()` returns must survive JSON serialization; external signals read only inside `data()` start tracking when that route next loads, or on `reload()`.

## TypeScript

TypeScript 5.9 or newer reads the routes as you write them, with nothing generated. Declare your router once on `'nav-router'` so `href()`, `navigate()`, `isActive()`, `isCurrent()` and `update()` check route names and args everywhere:

```ts
declare module 'nav-router' {
  interface Register { router: typeof app }
}
```

In a route view or layout `.svelte` file, type `$props()` by the route's name using `as` (not `: Type`) so `svelte-check` does not hit a circular type between the component and `typeof app` (reusable components with template callers, such as a `LinkTo` wrapper, use normal `: Type = $props()`):

```svelte
<!-- item.svelte -->
<script lang="ts">
  import type { ViewContext } from '@nav-router/svelte';

  let { params, data, query } = $props() as ViewContext<'item'>;
</script>
```

```svelte
<!-- layout.svelte -->
<script lang="ts">
  import type { LayoutContext } from '@nav-router/svelte';

  let { children, sidebar } = $props() as LayoutContext<'home'>;
</script>
```

`LayoutContext` includes `children` and an optional `Snippet` prop for each named slot that route declares. Inside `router({...})`, read `user` and `router` from a guard's or redirect's argument (`({ user }) => user?.role === 'admin'`) rather than from `app`, which triggers a circular type.

## Testing

Run navigation tests in a real browser (Vitest browser mode or Playwright), since jsdom and happy-dom do not implement `window.navigation`. In Vitest, set `resolve: { conditions: ['browser'] }` so Vite loads Svelte's browser runtime instead of its server build (whose `flushSync` is a no-op; `@nav-router/svelte` throws an explicit error if the server entry runs during a commit).
