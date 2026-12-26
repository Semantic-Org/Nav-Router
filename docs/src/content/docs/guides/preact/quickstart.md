---
title: Quickstart
lede: "Install `@nav-router/preact` and render your first layout and page routes."
updated: 2026-12-25
---

:::steps
1. **Install the packages** alongside Preact 10.28.4 or later:

   ```sh
   npm install nav-router @nav-router/preact preact
   ```

2. **Write a root layout.** Render `{children}` where the active page mounts, and use [`<NavLink>`](/api/preact/#navlink) for menu items that mark the active route:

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

   For regular content links, render standard anchors built with [`href()`](/api/router/#href).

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

   ```jsx title="src/main.jsx"
   import { RouterView } from '@nav-router/preact';
   import { render } from 'preact';
   import { router } from './routes.jsx';

   render(<RouterView router={router} />, document.getElementById('app'));
   ```

   Mounting `<RouterView>` starts the router, and route [data loaders](/guides/loading-data/) can be async. Without custom root providers, set `mount: '#app'` on the router and call `router.start()` directly.
:::

Try this setup live in the [Preact example](/examples/preact/).

## Reactive state with Preact Signals

Import from [`@nav-router/preact/signals`](/api/preact/#signals) so route loaders, guards, and view props track Preact Signals reads:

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

Updating `showArchived.value` re-runs the active loader in place.

## Next steps

- **[Layouts and slots](/guides/layouts-and-slots/):** nest layouts and fill named slots from child routes.
- **[Loading data](/guides/loading-data/):** share parent layout data with child routes and handle missing records.
- **[Saving a form](/guides/saving-a-form/):** save with `fetch()` and load the page's data again.
- **[Preact API reference](/api/preact/):** reference for `NavLink`, `useRouter()`, `RouterView`, and the signals entry point.
