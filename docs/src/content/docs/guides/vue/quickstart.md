---
title: Quickstart
lede: "Install `@nav-router/vue` and render your first layout and page routes."
updated: 2026-12-25
---

:::steps
1. **Install the packages** alongside Vue 3.5 or later:

   ```sh
   npm install nav-router @nav-router/vue vue
   ```

2. **Write a root layout.** Render `<slot />` where the active page mounts, and use [`<NavLink>`](/api/vue/#navlink) for menu items that mark the active route:

   ```vue title="src/Layout.vue"
   <script setup>
   import { NavLink } from '@nav-router/vue';
   </script>

   <template>
     <div class="app">
       <header>
         <nav>
           <NavLink to="home">Home</NavLink>
           <NavLink to="post" :args="{ slug: 'hello-world' }">Hello World</NavLink>
         </nav>
       </header>
       <main><slot /></main>
     </div>
   </template>
   ```

   For regular content links, render standard anchors built with [`href()`](/api/router/#href).

3. **Write your page components.** Declare the route props each component reads, such as URL parameters and loaded data, with `defineProps()`:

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

   Mounting `<RouterView>` starts the router and shares plugins registered on your Vue app across routes. Route [data loaders](/guides/loading-data/) can be async, or set `mount: '#app'` and call `router.start()` directly when you need no outer Vue app.
:::

Try this setup live in the [Vue example](/examples/vue/).

## Next steps

- **[Routes and params](/guides/routes-and-params/):** write path patterns, group routes, and coerce parameters and query keys.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle missing records.
- **[Saving a form](/guides/saving-a-form/):** save with `fetch()` and load the page's data again.
- **[Vue API reference](/api/vue/):** reference for `VueRouter`, `RouterView`, and `NavLink`.
