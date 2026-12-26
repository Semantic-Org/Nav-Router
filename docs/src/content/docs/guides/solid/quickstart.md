---
title: Quickstart
lede: "Install `@nav-router/solid` and render your first reactive layout and page routes."
updated: 2026-12-25
---

:::steps
1. **Install the packages** alongside Solid 2.0 or later, or use the [Solid 1 entry point](/api/solid/#solid-1) on Solid 1.8+:

   ```sh
   npm install nav-router @nav-router/solid solid-js @solidjs/web
   ```

2. **Write a root layout.** Render `props.children` where child views mount, and use [`<NavLink>`](/api/solid/#navlink) for menu items that mark the active route:

   ```jsx title="src/Layout.jsx"
   import { NavLink } from '@nav-router/solid';

   export function AppLayout(props) {
     return (
       <div class="app">
         <header>
           <nav>
             <NavLink to="home">Home</NavLink>
             <NavLink to="post" args={{ slug: 'hello-world' }}>Blog</NavLink>
           </nav>
         </header>
         <main>{props.children}</main>
       </div>
     );
   }
   ```

   For regular content links, render standard anchors built with [`href()`](/api/router/#href).

3. **Write your page components.** Read properties on `props` inside JSX rather than destructuring them in parameters so Solid updates DOM nodes in place:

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

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/solid/#router) and render [`<RouterView>`](/api/solid/#routerview) inside Solid's `render()`:

   ```jsx title="src/routes.jsx"
   import { createRouter } from '@nav-router/solid';
   import { AppLayout } from './Layout.jsx';
   import { Home, Post } from './pages.jsx';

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

   ```jsx title="src/index.jsx"
   import { RouterView } from '@nav-router/solid';
   import { render } from '@solidjs/web';
   import { router } from './routes.jsx';

   render(() => <RouterView router={router} />, document.getElementById('root'));
   ```

   Mounting `<RouterView>` starts the router, and route [data loaders](/guides/loading-data/) can be async. Without custom root providers, set `mount: '#root'` on the router and call `router.start()` directly.
:::

Try this setup live in the [Solid example](/examples/solid/).

## Next steps

- **[Views and props](/guides/solid/views/):** per-key reactive props and named slot props in Solid views.
- **[Reactive state](/guides/solid/state/):** track Solid signals inside route loaders and guards.
- **[Saving a form](/guides/saving-a-form/):** save with `fetch()` and load the page's data again.
- **[Solid API reference](/api/solid/):** reference for `createRouter()`, `NavLink`, and Solid 1 support.
