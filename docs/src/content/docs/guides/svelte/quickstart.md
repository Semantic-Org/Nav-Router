---
title: Quickstart
lede: This guide walks through installing `@nav-router/svelte` and rendering your first layout and page routes.
updated: 2026-12-25
---

`@nav-router/svelte` connects your routes to Svelte 5 components using standard anchor links and snippet layouts.

:::steps
1. **Install the packages.** In a standard Vite project such as `npm create vite@latest`, install `nav-router` and `@nav-router/svelte` alongside Svelte 5.18 or later:

   ```sh
   npm install nav-router @nav-router/svelte svelte
   ```

2. **Write a root layout.** A layout is a Svelte 5 component that renders its `children` snippet where the active page belongs. Build menu links with [`<NavLink>`](/api/svelte/#navlink) to set `aria-current` on active routes:

   ```svelte title="src/Layout.svelte"
   <script>
     import { NavLink } from '@nav-router/svelte';

     let { children } = $props();
   </script>

   <div class="app">
     <header>
       <nav>
         <NavLink to="home">Home</NavLink>
         <NavLink to="post" args={{ slug: 'hello-world' }}>Hello World</NavLink>
       </nav>
     </header>
     <main>{@render children?.()}</main>
   </div>
   ```

   Clicks on same-origin links are intercepted through the browser Navigation API. For regular content links, render `<a href={href(...)}>`.

3. **Write your page components.** Each route view reads its loaded data and URL parameters through `$props()`:

   ```svelte title="src/Home.svelte"
   <h1>Recent posts</h1>
   ```

   ```svelte title="src/Post.svelte"
   <script>
     let { params, data } = $props();
   </script>

   <article>
     <h1>{data.post.title}</h1>
     <p class="slug">/{params.slug}</p>
     <div>{data.post.body}</div>
   </article>
   ```

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/svelte/#router), render [`<RouterView>`](/api/svelte/#routerview) in your root component, and mount with Svelte's `mount()`:

   ```js title="src/routes.js"
   import { createRouter } from '@nav-router/svelte';
   import Home from './Home.svelte';
   import AppLayout from './Layout.svelte';
   import Post from './Post.svelte';

   const posts = { 'hello-world': { title: 'Hello World', body: 'The first post.' } };

   export const router = createRouter({
     layout: AppLayout,
     index: {
       name: 'home',
       view: Home,
     },
     routes: {
       post: {
         path: '/blog/:slug',
         data: ({ params }) => ({ post: posts[params.slug] }),
         view: Post,
       },
     },
   });
   ```

   ```svelte title="src/App.svelte"
   <script>
     import { RouterView } from '@nav-router/svelte';
     import { router } from './routes.js';
   </script>

   <RouterView {router} />
   ```

   ```js title="src/main.js"
   import { mount } from 'svelte';
   import App from './App.svelte';

   mount(App, { target: document.getElementById('app') });
   ```

   Mounting `<RouterView>` starts the router, shares any context set in your root component across every route, and keeps your layout mounted across navigations. `data` can also be `async` and [fetch from your API](/guides/loading-data/).

   If you do not need custom root context or wrapper markup, pass `mount: '#app'` when creating the router and call `router.start()` to mount directly without a wrapper file.
:::

Try this setup live in the [Svelte example](/examples/svelte/).

## Testing with Vitest

In Vitest, set the browser resolve condition in your configuration so Vite loads Svelte's client runtime rather than its server build:

```js title="vitest.config.js"
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [svelte()],
  resolve: {
    conditions: ['browser'],
  },
});
```

## Next steps

- **[Routes and params](/guides/routes-and-params/):** write path patterns, group routes, and coerce parameters and query keys.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle missing records.
- **[Svelte API reference](/api/svelte/):** reference for `SvelteRouter`, `NavLink`, `RouterView`, and `SvelteView`.
