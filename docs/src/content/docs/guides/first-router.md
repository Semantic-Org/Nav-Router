---
title: Your first router
lede: This guide walks through mounting a router with a shared layout and linking between parameterized routes.
updated: 2026-12-25
---

## Build a two-route app

You will build the team directory from the [Your first router](/examples/first-router/) playground: a shared navigation header wrapping a home page at `/` and profile pages at `/people/:userId`.

:::for[react preact solid vue svelte]
Mounting `<RouterView>` inside your framework root as in the Quickstart and passing `mount: '#app'` with `router.start()` both work. The shared guides use a mount selector to keep router setup uniform across framework tabs.
:::

::::steps
1. **Add a mount element**

   In a Vite project such as `npm create vite@latest`, make sure `index.html` has a container element where your app will render and loads your entry module:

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

   :::for[react preact solid]
   Point the module script tag at `./app.jsx` when your bundler compiles JSX files.
   :::

2. **Create a shared layout and links**

   Define a layout with navigation links built from route names and an outlet for the active page:

   ```js for="core" label="Vanilla JS"
   // routes.js
   import { href } from 'nav-router';

   export const Layout = () => `
     <header>
       <a href="${href('home')}">Team</a>
       <a href="${href('member', { userId: 'ada' })}">Ada</a>
       <a href="${href('member', { userId: 'mo' })}">Mo</a>
     </header>
     <main><slot></slot></main>
   `;
   ```

   ```jsx for="react" label="React"
   // routes.jsx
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

   ```jsx for="preact" label="Preact"
   // routes.jsx
   import { href } from '@nav-router/preact';

   export function Layout({ children }) {
     return (
       <>
         <header>
           <a href={href('home')}>Team</a>
           <a href={href('member', { userId: 'ada' })}>Ada</a>
           <a href={href('member', { userId: 'mo' })}>Mo</a>
         </header>
         <main>{children}</main>
       </>
     );
   }
   ```

   ```jsx for="solid" label="Solid"
   // routes.jsx
   import { href } from '@nav-router/solid';

   export function Layout(props) {
     return (
       <>
         <header>
           <a href={href('home')}>Team</a>
           <a href={href('member', { userId: 'ada' })}>Ada</a>
           <a href={href('member', { userId: 'mo' })}>Mo</a>
         </header>
         <main>{props.children}</main>
       </>
     );
   }
   ```

   ```vue for="vue" label="Vue"
   <!-- Layout.vue -->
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

   ```svelte for="svelte" label="Svelte"
   <!-- Layout.svelte -->
   <script>
     import { href } from '@nav-router/svelte';

     let { children } = $props();
   </script>

   <header>
     <a href={href('home')}>Team</a>
     <a href={href('member', { userId: 'ada' })}>Ada</a>
     <a href={href('member', { userId: 'mo' })}>Mo</a>
   </header>
   <main>{@render children?.()}</main>
   ```

   Calling [`href()`](/api/router/#href) with a route name builds `'/people/ada'` without hardcoding path strings across templates. Every link renders a standard anchor tag that the router intercepts natively.

   :::for[core]
   Always write an explicit closing tag on `<slot></slot>` in HTML strings so the browser parser does not swallow elements after it.
   :::

   :::for[react]
   In React, [`NavLink`](/api/react/#navlink) builds the URL from the route name and marks active links, while layouts receive the active child view on `children`.
   :::

   :::for[preact]
   In Preact, layouts receive the active child view on the `children` prop.
   :::

   :::for[solid]
   In Solid, layouts render `{props.children}` where the active child component mounts.
   :::

   :::for[vue]
   In Vue, [`NavLink`](/api/vue/#navlink) builds the URL from the route name and marks active links, while layouts place a standard `<slot />` outlet inside their template where child components render.
   :::

   :::for[svelte]
   In Svelte 5, layouts receive a `children` snippet prop and render it with `{@render children?.()}`.
   :::

3. **Define the home and profile routes**

   Export your route tree with an `index` page for the root path and a `member` route for team profiles:

   ```js for="core" label="Vanilla JS"
   // routes.js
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
         view: ({ params }) => `<h1>${PEOPLE[params.userId] ?? 'Unknown member'}</h1>`,
       },
     },
   };
   ```

   ```jsx for="react" label="React"
   // routes.jsx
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

   ```jsx for="preact" label="Preact"
   // routes.jsx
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

   ```jsx for="solid" label="Solid"
   // routes.jsx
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

   ```js for="vue" label="Vue"
   // routes.js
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

   ```js for="svelte" label="Svelte"
   // routes.js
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

   - **`index`** renders inside `Layout` when the URL is `'/'`, and `name: 'home'` is what `href('home')` finds it by.
   - **`routes`** maps each key to a named child route and passes decoded `:userId` segments to your view on `params.userId`.

4. **Mount and start the router**

   Pass your mount selector and route tree to [`createRouter()`](/api/router/#router), then await [`router.start()`](/api/router/#start):

   ```js for="core" label="Vanilla JS"
   // app.js
   import { createRouter } from 'nav-router';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="react" label="React"
   // app.jsx
   import { createRouter } from '@nav-router/react';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="preact" label="Preact"
   // app.jsx
   import { createRouter } from '@nav-router/preact';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```jsx for="solid" label="Solid"
   // app.jsx
   import { createRouter } from '@nav-router/solid';
   import { routes } from './routes.jsx';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```js for="vue" label="Vue"
   // app.js
   import { createRouter } from '@nav-router/vue';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   ```js for="svelte" label="Svelte"
   // app.js
   import { createRouter } from '@nav-router/svelte';
   import { routes } from './routes.js';

   export const router = createRouter({
     mount: '#app',
     ...routes,
   });

   await router.start();
   ```

   Starting the router renders the initial URL into `#app` and begins intercepting same-origin link clicks and browser history navigation.
::::

:::tip[Reading props in Solid]{for="solid"}
Route props in Solid are reactive getters. Read `props.params.userId` inside JSX rather than destructuring props at the top of the component so switching profiles updates the heading in place.
:::

## What happens when you click

Open the app in your browser and click between team members, then press Back:

- **Shared layouts stay mounted** — `<header>` renders once while only the active page outlet swaps between views.
- **Native browser history** — Back and Forward step through `/`, `/people/ada`, and `/people/mo` using session history entries.

Try this app live in the [Your first router](/examples/first-router/) playground, or continue to [Routes and params](/guides/routes-and-params/) to add nested sections and typed parameters.
