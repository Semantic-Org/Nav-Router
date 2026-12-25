---
title: Quickstart
lede: This guide walks through installing `@nav-router/vue` and rendering your first layout and page routes.
updated: 2026-12-25
---

`@nav-router/vue` connects your routes to Vue 3 single-file components using standard anchor links and native template slots.

:::steps
1. **Install the packages.** In a standard Vite project such as `npm create vite@latest`, install `nav-router` and `@nav-router/vue` alongside Vue 3.5 or later:

   ```sh
   npm install nav-router @nav-router/vue vue
   ```

2. **Write a root layout.** A layout is a Vue component that renders `<slot />` where the active page belongs. Build URLs with [`href()`](/api/router/#href) on standard anchor elements:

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

   Clicks on same-origin links are intercepted through the browser Navigation API, so no custom link component is needed.

3. **Write your page components.** Each route view receives the props it declares with `defineProps()`, such as URL parameters and loaded route data:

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

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/vue/#router), render [`<RouterView>`](/api/vue/#routerview) in your root component, and mount with `createApp()`:

   ```js title="src/routes.js"
   import { createRouter } from '@nav-router/vue';
   import Home from './Home.vue';
   import AppLayout from './Layout.vue';
   import Post from './Post.vue';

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

   ```vue title="src/App.vue"
   <script setup>
   import { RouterView } from '@nav-router/vue';
   import { router } from './routes.js';
   </script>

   <template>
     <RouterView :router="router" />
   </template>
   ```

   ```js title="src/main.js"
   import { createApp } from 'vue';
   import App from './App.vue';

   createApp(App).mount('#app');
   ```

   Mounting `<RouterView>` starts the router, shares any plugins registered on your Vue app across every route, and keeps your layout mounted across navigations. `data` can also be `async` and [fetch from your API](/guides/loading-data/).

   If you do not need custom root providers or Vue plugins, pass `mount: '#app'` when creating the router and call `router.start()` to mount directly without a wrapper file.
:::

Try this setup live in the [Vue example](/examples/vue/).

## Next steps

- **[Routes and params](/guides/routes-and-params/):** write path patterns, group routes, and coerce parameters and query keys.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle missing records.
- **[Vue API reference](/api/vue/):** reference for `VueRouter`, `RouterView`, and the `setupApp` plugin hook.
