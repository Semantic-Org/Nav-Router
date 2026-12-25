---
title: Your first router
lede: Mount a router with a persistent layout and link between parameterized routes.
updated: 2026-12-25
---

## Build a two-route app

Create a two-page app with a shared header for `/` and `/people/:userId`.

::::steps
1. **Add a mount element**

   Point an HTML page with an `#app` container at your entry module:

   ```html title="index.html"
   <!doctype html>
   <html lang="en">
     <head>
       <meta charset="utf-8">
       <title>Team directory</title>
     </head>
     <body>
       <div id="app"></div>
       <script type="module" src="./app.js"></script>
     </body>
   </html>
   ```

2. **Create a shared layout and links**

   Define a layout with links built from route names and an outlet for the active page:

   ```js for="core" title="routes.js"
   import { href, html } from 'nav-router';

   export const Layout = () => `
     <header>
       <a href="${href('home')}">Team</a>
       <a href="${href('member', { userId: 'ada' })}">Ada</a>
       <a href="${href('member', { userId: 'mo' })}">Mo</a>
     </header>
     <main><slot></slot></main>
   `;
   ```

   ```jsx for="react" title="routes.jsx"
   import { NavLink } from '@nav-router/react';

   export function Layout({ children }) {
     return (
       <>
         <header>
           <NavLink to="home">Team</NavLink>
           <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
           <NavLink to="member" args={{ userId: 'mo' }}>Mo</NavLink>
         </header>
         <main>{children}</main>
       </>
     );
   }
   ```

   ```jsx for="preact" title="routes.jsx"
   import { NavLink } from '@nav-router/preact';

   export function Layout({ children }) {
     return (
       <>
         <header>
           <NavLink to="home">Team</NavLink>
           <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
           <NavLink to="member" args={{ userId: 'mo' }}>Mo</NavLink>
         </header>
         <main>{children}</main>
       </>
     );
   }
   ```

   ```jsx for="solid" title="routes.jsx"
   import { NavLink } from '@nav-router/solid';

   export function Layout(props) {
     return (
       <>
         <header>
           <NavLink to="home">Team</NavLink>
           <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
           <NavLink to="member" args={{ userId: 'mo' }}>Mo</NavLink>
         </header>
         <main>{props.children}</main>
       </>
     );
   }
   ```

   ```vue for="vue" title="Layout.vue"
   <script setup>
   import { NavLink } from '@nav-router/vue';
   </script>

   <template>
     <header>
       <NavLink to="home">Team</NavLink>
       <NavLink to="member" :args="{ userId: 'ada' }">Ada</NavLink>
       <NavLink to="member" :args="{ userId: 'mo' }">Mo</NavLink>
     </header>
     <main><slot /></main>
   </template>
   ```

   ```svelte for="svelte" title="Layout.svelte"
   <script>
     import { NavLink } from '@nav-router/svelte';

     let { children } = $props();
   </script>

   <header>
     <NavLink to="home">Team</NavLink>
     <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
     <NavLink to="member" args={{ userId: 'mo' }}>Mo</NavLink>
   </header>
   <main>{@render children?.()}</main>
   ```

   :::for[core]
   [`href()`](/api/router/#href) builds each URL from the route name. Write an explicit closing tag on `<slot></slot>` so the HTML parser does not swallow elements after it.
   :::

   :::for[react preact solid vue svelte]
   `NavLink` builds each anchor's URL from the route name and sets `aria-current="page"` when active.
   :::

3. **Define the home and profile routes**

   Map the root path to an `index` page and `/people/:userId` to a profile view:

   ```js for="core" title="routes.js"
   const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: () => '<h1>Team</h1><p>Pick a team member above.</p>',
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: ({ params }) => html`<h1>${PEOPLE[params.userId] ?? 'Unknown member'}</h1>`,
       },
     },
   };
   ```

   ```jsx for="react" title="routes.jsx"
   const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: () => (
         <>
           <h1>Team</h1>
           <p>Pick a team member above.</p>
         </>
       ),
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: ({ params }) => <h1>{PEOPLE[params.userId]}</h1>,
       },
     },
   };
   ```

   ```jsx for="preact" title="routes.jsx"
   const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: () => (
         <>
           <h1>Team</h1>
           <p>Pick a team member above.</p>
         </>
       ),
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: ({ params }) => <h1>{PEOPLE[params.userId]}</h1>,
       },
     },
   };
   ```

   ```jsx for="solid" title="routes.jsx"
   const PEOPLE = { ada: 'Ada Park', mo: 'Mo Reyes' };

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: () => (
         <>
           <h1>Team</h1>
           <p>Pick a team member above.</p>
         </>
       ),
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: (props) => <h1>{PEOPLE[props.params.userId]}</h1>,
       },
     },
   };
   ```

   ```js for="vue" title="routes.js"
   import HomePage from './HomePage.vue';
   import Layout from './Layout.vue';
   import MemberPage from './MemberPage.vue';

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: HomePage,
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: MemberPage,
       },
     },
   };
   ```

   ```js for="svelte" title="routes.js"
   import HomePage from './HomePage.svelte';
   import Layout from './Layout.svelte';
   import MemberPage from './MemberPage.svelte';

   export const routes = {
     layout: Layout,
     index: {
       name: 'home',
       path: '/',
       view: HomePage,
     },
     routes: {
       member: {
         path: '/people/:userId',
         view: MemberPage,
       },
     },
   };
   ```

4. **Mount and start the router**

   Pass your mount selector and route tree to [`createRouter()`](/api/router/#router), then call [`router.start()`](/api/router/#start):

   ```js for="core" title="app.js"
   import { createRouter } from 'nav-router';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="react" title="app.jsx"
   import { createRouter } from '@nav-router/react';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="preact" title="app.jsx"
   import { createRouter } from '@nav-router/preact';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="solid" title="app.jsx"
   import { createRouter } from '@nav-router/solid';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```js for="vue" title="app.js"
   import { createRouter } from '@nav-router/vue';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```js for="svelte" title="app.js"
   import { createRouter } from '@nav-router/svelte';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```
::::

:::tip[Reading props in Solid]{for="solid"}
Route props in Solid are reactive getters. Read `props.params.userId` inside JSX rather than destructuring at the top of the component so switching profiles updates the heading in place.
:::

## What happens when you click

- **In-place transitions** — clicking a link fires a `navigate` event, keeps `<header>` mounted, and swaps only the outlet view.
- **History and deep reloads** — Back and Forward step through `/`, `/people/ada`, and `/people/mo` in session history. Reloading a profile URL matches that route directly at `router.start()`.

:::for[core]
Try a complete version in the [Vanilla JS](/examples/first-router/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::

:::for[react]
Try a complete version in the [React](/examples/react/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::

:::for[preact]
Try a complete version in the [Preact](/examples/preact/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::

:::for[solid]
Try a complete version in the [Solid](/examples/solid/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::

:::for[vue]
Try a complete version in the [Vue](/examples/vue/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::

:::for[svelte]
Try a complete version in the [Svelte](/examples/svelte/) playground, or continue to [Routes and params](/guides/routes-and-params/).
:::
