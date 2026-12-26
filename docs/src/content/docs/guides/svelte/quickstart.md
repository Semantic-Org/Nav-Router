---
title: Quickstart
lede: "Install `@nav-router/svelte` and render your first layout and page routes."
updated: 2026-12-25
---

:::steps
1. **Install the packages** alongside Svelte 5.18 or later:

   ```sh
   npm install nav-router @nav-router/svelte svelte
   ```

2. **Write a root layout.** Render the `children` snippet where the active page mounts, and use [`<NavLink>`](/api/svelte/#navlink) for menu links that mark the active route:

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

   For regular content links, render standard anchors built with [`href()`](/api/router/#href).

3. **Write your page components.** Read loaded data and URL parameters through `$props()`:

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

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/svelte/#router), render [`<RouterView>`](/api/svelte/#routerview) in your root component, and mount with `mount()`:

   ```js title="src/routes.js"
   import { createRouter } from '@nav-router/svelte';
   import Home from './Home.svelte';
   import AppLayout from './Layout.svelte';
   import Post from './Post.svelte';

   const posts = { 'hello-world': { title: 'Hello World', body: 'The first post.' } };

   export const router = createRouter({
     layout: AppLayout,
     index: { name: 'home', view: Home },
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

   Mounting `<RouterView>` starts the router and shares root context across routes. Route [data loaders](/guides/loading-data/) can be async, or set `mount: '#app'` and call `router.start()` directly when you need no outer wrapper.
:::

Try this setup live in the [Svelte example](/examples/svelte/).

## Testing with Vitest

Set the `browser` resolve condition in Vitest so Vite loads Svelte's client runtime:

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
- **[Saving a form](/guides/saving-a-form/):** save with `fetch()` and load the page's data again.
- **[Svelte API reference](/api/svelte/):** reference for `SvelteRouter`, `RouterView`, and `NavLink`.
