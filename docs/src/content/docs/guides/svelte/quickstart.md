---
title: Quickstart
lede: This guide walks through installing `@nav-router/svelte` and rendering your first layout and page routes.
updated: 2026-12-24
---

`@nav-router/svelte` connects `nav-router` to Svelte 5 components. Layouts and pages are plain `.svelte` files, and links are standard `<a>` elements.

:::steps
1. **Install the packages.** Add `nav-router` and `@nav-router/svelte` alongside `svelte` (`5.18` or later):

   ```sh
   npm install nav-router @nav-router/svelte
   ```

2. **Write a root layout.** A layout is a plain Svelte component that renders its `children` snippet where the active page belongs. Build URLs with [`href()`](/api/router/#href) on standard `<a>` elements:

   ```svelte title="src/Layout.svelte"
   <script>
     import { href } from '@nav-router/svelte';

     let { children } = $props();
   </script>

   <div class="app">
     <header>
       <nav>
         <a href={href('home')}>Home</a>
         <a href={href('post', { slug: 'hello-world' })}>Hello World</a>
       </nav>
     </header>
     <main>{@render children?.()}</main>
   </div>
   ```

   The router handles a click on a same-origin `<a>` through the browser's Navigation API, so there is no link component to import.

3. **Write your page components.** Each route's `view` receives its loaded `data` and the URL's `params` as props:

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

4. **Create and start the router.** Import `router` from `@nav-router/svelte` to connect your layout and routes, then call `await app.start()` against a mount element in your HTML (such as `<div id="app"></div>`):

   ```js title="src/main.js"
   import { router } from '@nav-router/svelte';
   import Home from './Home.svelte';
   import AppLayout from './Layout.svelte';
   import Post from './Post.svelte';

   const app = router({
     mount: '#app',
     layout: AppLayout,
     index: {
       name: 'home',
       view: Home,
     },
     routes: [
       {
         name: 'post',
         path: '/blog/:slug',
         async data({ params, signal }) {
           const res = await fetch(`/api/posts/${params.slug}`, { signal });
           return { post: await res.json() };
         },
         view: Post,
       },
     ],
   });

   await app.start();
   ```

   `app.start()` matches the current browser URL, runs `data` when the matched route defines it, mounts `AppLayout` into `#app`, and resolves once the first page has rendered. Navigating between `/` and `/blog/hello-world` keeps `AppLayout` mounted and changes only what `children` renders. The router mounts the components, so there is no `mount()` call of your own.

   If you already mount a root Svelte component (for `setContext()` providers, shared headers, or `@testing-library/svelte`), omit `mount` and `app.start()` and render `<RouterView router={app} />` inside your app instead.
:::

## Testing with Vitest

Run navigation tests in a real browser (Vitest browser mode or Playwright), since `jsdom` and `happy-dom` do not implement `window.navigation`. In Vitest, set `resolve: { conditions: ['browser'] }` in your config so Vite loads Svelte's browser runtime instead of its server build, where `flushSync` is a no-op (`@nav-router/svelte` throws an explicit error if the server entry runs during a commit).

## Next steps

- **[Routes and params](/guides/routes-and-params/):** write path patterns, group routes, and give params and query keys a type.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle `404` responses.
- **[`@nav-router/svelte` API](/api/svelte/):** reference for `SvelteRouter` and `SvelteView`.
