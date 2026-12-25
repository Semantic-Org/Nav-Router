---
title: Quickstart
lede: This guide walks through installing `@nav-router/react` and rendering your first layout and page routes.
updated: 2026-12-25
---

`@nav-router/react` renders your routes as React 18 and 19 components inside a standard React root.

:::steps
1. **Install the packages.** In a standard Vite project such as `npm create vite@latest`, install `nav-router` and `@nav-router/react` alongside React 18 or later:

   ```sh
   npm install nav-router @nav-router/react
   ```

2. **Write a root layout.** Layouts are React components that render `{children}` where the active page belongs. Use [`<NavLink>`](/api/react/#navlink) for menu items that mark the active route:

   ```jsx title="src/Layout.jsx"
   import { NavLink } from '@nav-router/react';

   export function AppLayout({ children }) {
     return (
       <div className="app">
         <header>
           <nav>
             <NavLink to="home">Team</NavLink>
             <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
           </nav>
         </header>
         <main>{children}</main>
       </div>
     );
   }
   ```

   Standard anchors built with [`href()`](/api/router/#href) work everywhere else on the page because the browser Navigation API intercepts same-origin clicks.

3. **Write your page components.** Call [`useView()`](/api/react/#useview) with a route name to read parameters, query values, and loaded data in a page or any child component:

   ```jsx title="src/pages.jsx"
   import { useView } from '@nav-router/react';

   export function Home() {
     return <h1>Team directory</h1>;
   }

   export function Member() {
     const { params, data } = useView('member');
     return (
       <article>
         <h1>{data.member.name}</h1>
         <p className="handle">@{params.userId}</p>
         <p>{data.member.bio}</p>
       </article>
     );
   }
   ```

   Route components also receive those values as props when you prefer reading from component arguments directly.

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/react/#router) and render [`<RouterView>`](/api/react/#routerview) inside your React root:

   ```jsx title="src/routes.jsx"
   import { createRouter } from '@nav-router/react';
   import { AppLayout } from './Layout.jsx';
   import { Home, Member } from './pages.jsx';

   const people = { ada: { name: 'Ada Park', bio: 'Keeps the build green.' } };

   export const router = createRouter({
     layout: AppLayout,
     index: {
       name: 'home',
       view: Home,
     },
     routes: {
       member: {
         path: '/people/:userId',
         data: ({ params }) => ({ member: people[params.userId] }),
         view: Member,
       },
     },
   });
   ```

   ```jsx title="src/main.jsx"
   import { RouterView } from '@nav-router/react';
   import { StrictMode } from 'react';
   import { createRoot } from 'react-dom/client';
   import { router } from './routes.jsx';

   createRoot(document.getElementById('root')).render(
     <StrictMode>
       <RouterView router={router} />
     </StrictMode>,
   );
   ```

   Mounting `<RouterView>` starts the router and keeps your layout mounted across page navigations. `data` can also be `async` and [fetch from your API](/guides/loading-data/).

   If you do not need custom root providers, pass `mount: '#root'` when creating the router and call `router.start()` to mount directly without a wrapper file.
:::

Try this setup live in the [React example](/examples/react/).

## Next steps

- **[Components and hooks](/guides/react/components/):** read route data with `useView()`, share React Context across layouts, and subscribe with `useRouter()`.
- **[Testing](/guides/react/testing/):** test components and routes in Vitest or in a real browser.
- **[React API reference](/api/react/):** reference for `createRouter()`, `useView()`, and `<NavLink>`.
