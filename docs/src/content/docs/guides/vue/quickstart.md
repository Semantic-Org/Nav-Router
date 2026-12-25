---
title: Quickstart
lede: This guide walks through installing `@nav-router/vue` and rendering your first layout and page routes.
updated: 2026-12-24
---

`@nav-router/vue` connects `nav-router` to Vue 3 components. Layouts and pages are single-file components, and links are standard `<a>` elements.

:::steps
1. **Install the packages.** Add `nav-router` and `@nav-router/vue` alongside `vue` (`3.5` or later):

   ```sh
   npm install nav-router @nav-router/vue
   ```

2. **Write a root layout.** A layout is a plain Vue component that renders `<slot />` where the active page belongs. Build URLs with [`href()`](/api/router/#href) on standard `<a>` elements:

   ```vue title="src/Layout.vue"
   <script setup>
   import { href } from '@nav-router/vue';
   </script>

   <template>
     <div class="app">
       <header>
         <nav>
           <a :href="href('home')">Home</a>
           <a :href="href('post', { slug: 'hello-world' })">Hello World</a>
         </nav>
       </header>
       <main><slot /></main>
     </div>
   </template>
   ```

   The router handles a click on a same-origin `<a>` through the browser's Navigation API, so there is no link component to import.

3. **Write your page components.** Each route's `view` is handed the props it declares. `Post` declares `params` for the URL and `data` for what its route loaded:

   ```vue title="src/Home.vue"
   <template>
     <h1>Recent posts</h1>
   </template>
   ```

   ```vue title="src/Post.vue"
   <script setup>
   defineProps(['params', 'data']);
   </script>

   <template>
     <article>
       <h1>{{ data.post.title }}</h1>
       <p class="slug">/{{ params.slug }}</p>
       <div>{{ data.post.body }}</div>
     </article>
   </template>
   ```

4. **Create and start the router.** Import `router` from `@nav-router/vue` to connect your layout and routes, then call `await app.start()` against a mount element in your HTML (such as `<div id="app"></div>`):

   ```js title="src/main.js"
   import { router } from '@nav-router/vue';
   import Home from './Home.vue';
   import AppLayout from './Layout.vue';
   import Post from './Post.vue';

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

   `app.start()` matches the current browser URL, runs `data` when the matched route defines it, mounts `AppLayout` into `#app`, and resolves once the first page has rendered. Navigating between `/` and `/blog/hello-world` keeps `AppLayout` mounted and changes only what its `<slot />` shows. The router creates the Vue app, so there is no `createApp()` call of your own.
:::

## Next steps

- **[Routes and params](/guides/routes-and-params/):** write path patterns, group routes, and give params and query keys a type.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle `404` responses.
- **[`@nav-router/vue` API](/api/vue/):** reference for `VueRouter`, `VueView`, and the `setupApp` setting for plugins.
