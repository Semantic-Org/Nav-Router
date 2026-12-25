# @nav-router/svelte

Svelte 5 integration for `nav-router` (`svelte >= 5.18`).

Layouts are plain Svelte 5 components: the default slot arrives as `children`, named slots arrive as snippet props (absent when empty, so `{#if sidebar}{@render sidebar()}{:else}...{/if}` shows your fallback), and `setContext`/`getContext` crosses from layouts into views and named slots. Svelte 4 `<slot />` layouts are not supported; use Svelte 5 `children` and named snippet props (`{@render children()}`).

A route fills a named slot with `slots: { sidebar: Sidebar }`, and the view goes to the nearest layout above it. A section with a layout of its own takes the slot, so a page inside it can't fill the root layout's `sidebar` unless the root gives that slot a default view. Child routes write their full path, so any URL can be found with one search. Every view receives reactive props: `params`, `query`, `data`, `route`, `router`, `user`, `page`, and `signal`.

```svelte
<!-- layout.svelte -->
<script>
  let { children, sidebar } = $props();
</script>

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
  name: 'home',
  layout: Layout,
  index: { view: Home },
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

It needs Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. In an older browser every link loads a new document. A link to a URL no route matches loads a new document too, and what the app held in memory is gone, so add a route with `path: '/*'` to keep it in the app. It has no server rendering yet, and renders in the browser only for now.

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

`<RouterView>` starts the router before sibling `onMount` / `$effect` hooks run, and stops it when unmounted. Anything set with `setContext()` above `<RouterView>` reaches every layout, named slot, page, and status view. Do not also call `app.start()`, and in layouts render `{@render children?.()}` rather than `<RouterView />`. A page whose cleanup throws as the app unmounts `<RouterView>` reaches the app instead of `onError`, matching plain Svelte. With more than one router on the page, read state directly on the router you mean (`app.page`) instead of `getRouter()`.

## TypeScript

TypeScript 6.0 or newer reads the routes as you write them, with nothing generated. Declare your router once on `'nav-router'` so `href()`, `navigate()`, `isActive()`, `isCurrent()` and `update()` check route names and args everywhere:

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
