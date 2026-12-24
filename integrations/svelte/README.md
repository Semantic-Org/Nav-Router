# @nav-router/svelte

Svelte 5 integration for `nav-router` (`svelte >= 5.18`).

Layouts are plain Svelte 5 components: the default slot arrives as `children`, named slots arrive as snippet props (absent when empty, so `{#if sidebar}{@render sidebar()}{:else}...{/if}` shows your fallback), and `setContext`/`getContext` crosses from layouts into views and named slots. Svelte 4 `<slot />` layouts are not supported; use Svelte 5 `children` and named snippet props (`{@render children()}`).

Declare every named slot on the layout's route, using `slots: { sidebar: null }` when a slot starts empty with no default view. Child routes write their full path, so any URL can be found with one search. Every view receives reactive props: `params`, `query`, `data`, `route`, `router`, `user`, `page`, and `signal`.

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
  slots: { sidebar: null },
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

Run navigation tests in a real browser (Vitest browser mode or Playwright), since jsdom and happy-dom do not implement `window.navigation`. In Vitest, set `resolve: { conditions: ['browser'] }` so Vite loads Svelte's browser runtime instead of its server build.
