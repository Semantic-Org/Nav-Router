---
title: Quickstart
lede: This guide walks through installing `@nav-router/preact` and rendering your first layout and page routes.
updated: 2026-12-24
---

`@nav-router/preact` connects `nav-router` to Preact components without wrapping your app in a top-level provider or custom link components.

:::steps
1. **Install the packages.** Add `nav-router` and `@nav-router/preact` alongside `preact` (`10.28.4` or later):

   ```sh
   npm install nav-router @nav-router/preact
   ```

2. **Write a root layout.** A layout is a plain Preact component that renders `{children}` where the active page belongs. Build URLs with [`href()`](/api/router/#href) on standard `<a>` elements:

   ```jsx title="src/Layout.jsx"
   import { href } from '@nav-router/preact';

   export function AppLayout({ children }) {
     return (
       <div class="app">
         <header>
           <nav>
             <a href={href('home')}>Home</a>
             <a href={href('post', { slug: 'hello-world' })}>Hello World</a>
           </nav>
         </header>
         <main>{children}</main>
       </div>
     );
   }
   ```

   The router handles a click on a same-origin `<a>` through the browser's Navigation API, so there is no `<Link>` component to import.

3. **Write your page components.** Each route's `view` receives its loaded `data` and the URL's `params` as props:

   ```jsx title="src/pages.jsx"
   export function Home() {
     return <h1>Recent posts</h1>;
   }

   export function Post({ params, data }) {
     return (
       <article>
         <h1>{data.post.title}</h1>
         <p class="slug">/{params.slug}</p>
         <div>{data.post.body}</div>
       </article>
     );
   }
   ```

4. **Create and start the router.** Import `router` from `@nav-router/preact` to connect your layout and routes, then call `await app.start()` against a mount element in your HTML (such as `<div id="app"></div>`):

   ```jsx title="src/main.jsx"
   import { router } from '@nav-router/preact';
   import { AppLayout } from './Layout.jsx';
   import { Home, Post } from './pages.jsx';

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

   `app.start()` matches the current browser URL, runs `data` when the matched route defines it, mounts `AppLayout` into `#app`, and resolves once the first page has rendered. Navigating between `/` and `/blog/hello-world` keeps `AppLayout` mounted and changes only `{children}`.
:::

## Next steps

- **[Layouts and slots](/guides/layouts-and-slots/):** nest layouts and fill named slots from child routes.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle `404` responses.
- **[`@nav-router/preact` API](/api/preact/):** reference for `PreactRouter`, `useRouter()`, `PreactView`, and the `@preact/signals` entry point.
