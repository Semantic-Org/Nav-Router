---
title: '@nav-router/vue'
lede: Renders Vue 3 components as route views and nested layouts with reactive router state tracked across templates and watchers.
import: import { createRouter, NavLink, RouterView } from '@nav-router/vue'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/vue
```

Requires matching versions of `nav-router` alongside Vue 3.5 or later. Re-exports core navigation and matching helpers from [nav-router](/api/router/) alongside Vue's router factory and components.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
vueRouter(options?)
```

Creates a [VueRouter](#vuerouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` for modules exporting their own router binding.

```vue title="layout.vue"
<template>
  <div class="shell">
    <aside><slot name="sidebar" /></aside>
    <main><slot /></main>
  </div>
</template>
```

```vue title="team.vue"
<script setup>
defineProps(['data', 'params']);
</script>

<template>
  <h1>{{ data.team.name }} ({{ params.org }})</h1>
</template>
```

```js title="app.js"
import { createRouter } from '@nav-router/vue';
import Layout from './layout.vue';
import TeamSidebar from './team-sidebar.vue';
import Team from './team.vue';

const app = createRouter({
  mount: '#app',
  layout: Layout,
  routes: [
    {
      name: 'team',
      path: '/teams/:org',
      async data({ params, signal }) {
        const res = await fetch(`/api/teams/${params.org}`, { signal });
        return { team: await res.json() };
      },
      slots: { sidebar: TeamSidebar },
      view: Team,
    },
  ],
});

await app.start();
```
:::

:::entry
### `NavLink` :kind[component]

```vue signature
<NavLink to="member" :args="{ org: 'acme', id: 1 }">Ada</NavLink>
```

Renders an anchor link for navigation menus that sets `aria-current="page"` on exact matches and `aria-current="true"` on active parent sections. For regular content links, render `<a :href="href(...)">`.

**Props**

- `to` — Name of the target route or section.
- `args` — Route parameters and query values, matching [href()](/api/router/#href). When omitted, matches any parameter values on that route.
- Standard anchor attributes and listeners, overriding generated attributes when supplied. A template `ref` resolves to the `<a>` element.

```vue title="menu.vue"
<script setup>
import { NavLink } from '@nav-router/vue';
</script>

<template>
  <nav>
    <NavLink to="home">Home</NavLink>
    <NavLink to="team" :args="{ org: 'acme' }" class="tab">Team</NavLink>
  </nav>
</template>

<style scoped>
a[aria-current] { font-weight: 600; }
</style>
```
:::

:::entry
### `RouterView` :kind[component]

```vue signature
<RouterView :router="app" />
```

Renders a router's pages inside an existing Vue app in place of the `mount` setting. Starts the router on mount and stops it on unmount, so create the router outside your components without calling `start()`.

```vue title="shell.vue"
<script setup>
import { RouterView } from '@nav-router/vue';
import { app } from './app.js';
import Header from './header.vue';
</script>

<template>
  <Header />
  <RouterView :router="app" />
</template>
```

```js title="main.js"
import { createPinia } from 'pinia';
import { createApp } from 'vue';
import Shell from './shell.vue';

createApp(Shell).use(createPinia()).mount('#app');
```

- **Shared app context** — Plugins, global components, and provided values from your Vue app reach every layout, slot, page, and status view.
- **Sibling components** — Components beside [RouterView](#routerview) can render `<NavLink>` and call navigation helpers immediately, while the rendered page stays null until first render.
- **Top-level placement** — Place `RouterView` once at the root of your app; nested route layouts render child views with `<slot />`.
- **Errors** — View render errors show the nearest error view and forward to `onError`, while watcher or event errors use `app.config.errorHandler` when set.
:::

:::entry
### `VueRouter` :kind[class]

```js signature
new VueRouter(options?)
```

[ReactiveRouter](/api/reactive-router/) subclass built on Vue's reactivity system:

- **Live router state** — Reading fields like `router.page` or individual keys on `router.params` inside templates, computed refs, or watchers tracks updates.
- **Narrowing `current` reads** — Wrap single fields like `router.current?.pathname` in `computed()` so watchers skip unrelated query changes.
- **Reactive route options** — Guards, `data`, and `title` track Vue refs they read and re-evaluate in place when one changes.
- **`setupApp` and `router.app`** — Exposes the router-managed Vue app instance, and calls the `setupApp` router setting before mounting so you can register plugins or providers.
:::

## Server

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/vue/server';

renderPage(url, createApp, options?)
```

Renders `url` to HTML on the server using an isolated router per request.

**Returns** a promise resolving to:

- **`status`** — HTTP status code: 200 on match, 302 on redirect, 403 when forbidden, 404 when not found, or 500 on an uncaught error.
- **`location`** — Redirect destination URL, or `null`.
- **`html`** and **`title`** — Rendered page markup and unescaped document title.
- **`data`** — Loaded route data keyed by route ID for [`hydrate()`](#hydrate).
- **`router`** — The stopped per-request router instance.

**Options**

- **`shell`** — Function `(router) => App` returning an outer Vue app containing [`RouterView`](#routerview).

```js title="server.js"
import { renderPage } from '@nav-router/vue/server';
import { createApp } from './app.js';

const { status, location, title, html, data } = await renderPage(request.url, createApp);
```

- **Request isolation** — Helpers like `href()` and `getRouter()` read their own request's router across concurrent renders.
- **Lifecycle hooks** — Route DOM hooks do not run on the server; component `setup()` does, so keep browser-only code inside `onMounted`.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/vue/hydrate';

hydrate(router, options?)
```

Adopts server-rendered HTML and preloaded route data in place of `start()`, skipping initial fetches on hydrated routes.

**Options**

- **`data`** — Serialized route data object returned by [`renderPage()`](#renderpage).
- **`shell`** — Outer app factory `(router) => App` matching `renderPage()`, mounted at the router's mount element and unmounted on stop.

```js title="client.js"
import { createSSRApp } from 'vue';
import { hydrate } from '@nav-router/vue/hydrate';
import { createApp } from './app.js';
import Shell from './shell.vue';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createApp(), { data });

// With an outer Vue app shell
const shell = (router) => createSSRApp(Shell, { router });
await hydrate(createApp(), { data, shell });
```

- **Route mismatches** — When a client guard denies access or recovers from a server failure, the router replaces the server markup.
- **Protected content** — Guard user-specific pages with `permission` or `redirect`, since Vue skips static text comparisons during production hydration.
- **Refs in `data()`** — Refs read inside `data()` begin tracking reactive updates once that route runs in the browser.
:::

## View adapter

:::entry
### `VueView` :kind[class]

```js signature
class VueView extends View
```

[View](/api/view/) adapter that renders Vue components for route views, layouts, named slots, and status views:

- **Declared props** — Passes the props each component declares from route parameters, query values, `data`, `user`, and page state, or all props for stateless functions.
- **Slots and provide** — Layouts render child views with `<slot />`, named slots with `<slot name="sidebar" />`, and share `provide()` values with nested views.
:::
