---
title: Quickstart
lede: This guide walks through installing `@nav-router/solid` and building your first reactive layout and page routes.
updated: 2026-12-25
---

`@nav-router/solid` connects your routes to fine-grained Solid signals, mounting route components once and updating props in place as you navigate.

:::steps
1. **Install the packages.** In a standard Vite project such as `npm create vite@latest`, install `nav-router` and `@nav-router/solid` alongside Solid 2.0 or later, or see the [Solid 1 entry point](/api/solid/#solid-1) for Solid 1.8+:

   ```sh
   npm install nav-router @nav-router/solid solid-js @solidjs/web
   ```

2. **Write a root layout.** Layouts are Solid components that render `props.children` where child views belong. Build URLs with [`href()`](/api/router/#href) on standard anchor elements:

   ```jsx title="src/Layout.jsx"
   import { href, isActive } from '@nav-router/solid';

   export function AppLayout(props) {
     return (
       <div class="app">
         <header>
           <nav>
             <a href={href('home')}>Home</a>
             <a
               href={href('post', { slug: 'hello-world' })}
               aria-current={isActive('post') ? 'page' : undefined}
             >
               Blog
             </a>
           </nav>
         </header>
         <main>
           {props.children}
         </main>
       </div>
     );
   }
   ```

   Same-origin link clicks are intercepted through the browser Navigation API, and helpers like [`isActive()`](/api/is-active/) track reactively inside JSX.

3. **Write your page components.** Each route view receives a reactive `props` object carrying loaded data and URL parameters:

   ```jsx title="src/pages.jsx"
   export function Home() {
     return <h1>Recent posts</h1>;
   }

   export function Post(props) {
     return (
       <article>
         <h1>{props.data.post.title}</h1>
         <p class="slug">/{props.params.slug}</p>
         <div>{props.data.post.body}</div>
       </article>
     );
   }
   ```

   Read properties on `props` inside JSX rather than destructuring in the parameter list so Solid updates individual DOM nodes in place.

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/solid/#router) and render [`<RouterView>`](/api/solid/#routerview) inside Solid's `render()`:

   ```jsx title="src/routes.jsx"
   import { createRouter } from '@nav-router/solid';
   import { AppLayout } from './Layout.jsx';
   import { Home, Post } from './pages.jsx';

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

   ```jsx title="src/index.jsx"
   import { RouterView } from '@nav-router/solid';
   import { render } from '@solidjs/web';
   import { router } from './routes.jsx';

   render(() => <RouterView router={router} />, document.getElementById('root'));
   ```

   Mounting `<RouterView>` starts the router and keeps your layout mounted across navigations. `data` can also be `async` and [fetch from your API](/guides/loading-data/).

   If you do not need custom root providers, pass `mount: '#root'` when creating the router and call `router.start()` to mount directly without a wrapper file.
:::

Try this setup live in the [Solid example](/examples/solid/).

## Next steps

- **[Views and props](/guides/solid/views/):** learn how per-key reactive props and named slot props work in Solid views.
- **[Reactive state](/guides/solid/state/):** track Solid signals inside route loaders and guards.
- **[Solid API reference](/api/solid/):** reference for `createRouter()`, `SolidRouter`, and Solid 1 support.
