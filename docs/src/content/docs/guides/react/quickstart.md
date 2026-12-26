---
title: Quickstart
lede: "Install `@nav-router/react` and render your first layout and page routes."
updated: 2026-12-25
---

:::steps
1. **Install the packages** alongside React 18 or later:

   ```sh
   npm install nav-router @nav-router/react
   ```

2. **Write a root layout.** Render `{children}` where the active page mounts, and use [`<NavLink>`](/api/react/#navlink) for menu items that mark the active route:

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

   For regular content links, render standard anchors built with [`href()`](/api/router/#href).

3. **Write your page components.** Read route parameters, query values, and loaded data with [`useView()`](/api/react/#useview) or directly from component props:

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

4. **Create and mount the router.** Export your route tree from [`createRouter()`](/api/react/#router) and render [`<RouterView>`](/api/react/#routerview) inside your React root:

   ```jsx title="src/routes.jsx"
   import { createRouter } from '@nav-router/react';
   import { AppLayout } from './Layout.jsx';
   import { Home, Member } from './pages.jsx';

   const people = { ada: { name: 'Ada Park', bio: 'Keeps the build green.' } };

   export const router = createRouter({
     layout: AppLayout,
     index: { name: 'home', view: Home },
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

   Mounting `<RouterView>` starts the router, and route [data loaders](/guides/loading-data/) can be async. Without custom root providers, set `mount: '#root'` on the router and call `router.start()` directly.
:::

Try this setup live in the [React example](/examples/react/).

## Next steps

- **[Components and hooks](/guides/react/components/):** read route data with `useView()`, share React Context across layouts, and subscribe with `useRouter()`.
- **[Testing](/guides/react/testing/):** test components and routes in Vitest or plain Node.
- **[Saving a form](/guides/saving-a-form/):** save with `fetch()` and load the page's data again.
- **[React API reference](/api/react/):** reference for `createRouter()`, `useView()`, and `<NavLink>`.
