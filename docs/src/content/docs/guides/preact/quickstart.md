---
title: Quickstart
lede: This guide walks through installing `@nav-router/preact` and rendering your first layout and page routes.
updated: 2026-12-25
---

`@nav-router/preact` renders your routes as Preact components inside a standard Preact root.

:::steps
1. **Install the packages.** In a standard Vite project such as `npm create vite@latest`, install `nav-router` and `@nav-router/preact` alongside Preact 10.28.4 or later:

   ```sh
   npm install nav-router @nav-router/preact preact
   ```

2. **Write a root layout.** A layout is a Preact component that renders `{children}` where the active page belongs. Use [`<NavLink>`](/api/preact/#navlink) for menu items that mark the active route:

   ```jsx title="src/Layout.jsx"
   import { NavLink } from '@nav-router/preact';

   export function AppLayout({ children }) {
     return (
       <div class="app">
         <header>
           <nav>
             <NavLink to="home">Home</NavLink>
             <NavLink to="post" args={{ slug: 'hello-world' }}>Hello World</NavLink>
           </nav>
         </header>
         <main>{children}</main>
       </div>
     );
   }
   ```

   Standard anchors built with [`href()`](/api/router/#href) work everywhere else on the page because the browser Navigation API intercepts same-origin clicks.

3. **Write your page components.** Each route view receives its loaded data and URL parameters as props:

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

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/preact/#router) and render [`<RouterView>`](/api/preact/#routerview) inside Preact's `render()`:

   ```jsx title="src/routes.jsx"
   import { createRouter } from '@nav-router/preact';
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

   ```jsx title="src/main.jsx"
   import { RouterView } from '@nav-router/preact';
   import { render } from 'preact';
   import { router } from './routes.jsx';

   render(<RouterView router={router} />, document.getElementById('app'));
   ```

   Mounting `<RouterView>` starts the router and keeps your layout mounted across page navigations. `data` can also be async and [fetch from your API](/guides/loading-data/).

   If you do not need custom root providers, pass `mount: '#app'` when creating the router and call `router.start()` to mount directly without a wrapper file.
:::

Try this setup live in the [Preact example](/examples/preact/).

## Reactive state with Preact Signals

Apps using Preact Signals can import from [`@nav-router/preact/signals`](/api/preact/#signals) so route loaders, guards, and view props track signal reads:

```jsx title="src/signals-app.jsx"
import { createRouter, RouterView } from '@nav-router/preact/signals';
import { signal } from '@preact/signals';
import { render } from 'preact';

export const showArchived = signal(false);

export const router = createRouter({
  routes: {
    issues: {
      path: '/issues',
      async data({ signal: abortSignal }) {
        const res = await fetch(`/api/issues?archived=${showArchived.value}`, { signal: abortSignal });
        return { issues: await res.json() };
      },
      view: ({ data }) => <ul>{data.issues.map((item) => <li key={item.id}>{item.title}</li>)}</ul>,
    },
  },
});

render(<RouterView router={router} />, document.getElementById('app'));
```

Updating `showArchived.value` re-runs the active loader in place without calling [`reload()`](/api/router/#reload).

## Next steps

- **[Layouts and slots](/guides/layouts-and-slots/):** nest layouts and fill named slots from child routes.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle missing records.
- **[Preact API reference](/api/preact/):** reference for `NavLink`, `useRouter()`, `RouterView`, and the signals entry point.
