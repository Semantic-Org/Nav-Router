---
title: '@nav-router/vue'
lede: Renders Vue 3 components as route views and nested layouts, with router state that templates, `computed` and `watch` track.
import: import { router } from '@nav-router/vue'
updated: 2026-12-25
---

```bash
npm install nav-router @nav-router/vue
```

Requires the same version of `nav-router`, and `vue` (`>=3.5`), as peer dependencies.

`@nav-router/vue` re-exports every class and helper from `nav-router`, including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/), and replaces `router` and `createRouter` with `vueRouter`.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
vueRouter(options?)
```

Creates a [`VueRouter`](#vuerouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `createRouter` (for modules exporting their own `router`) and `vueRouter`.

**Example**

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

```vue title="team-sidebar.vue"
<script setup>
import { href } from '@nav-router/vue';

defineProps(['params']);
</script>

<template>
  <a :href="href('team', { org: params.org })">Overview</a>
</template>
```

```js title="app.js"
import { router } from '@nav-router/vue';
import Layout from './layout.vue';
import TeamSidebar from './team-sidebar.vue';
import Team from './team.vue';

const app = router({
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
### `RouterView` :kind[component]

```vue signature
<RouterView :router="app" />
```

Shows a router's pages inside a Vue app of your own, in place of `mount`. It starts the router when it mounts and stops it when it is removed, so the app never calls `start()`. Create the router outside your components, without `mount`, and export it.

**Example**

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

- **Your app reaches every view:** Its plugins, its global components and what it provides are there in each layout, slot and page, and in the loading, error and not-found views of a first visit too. `setupApp` isn't called for it.
- **Components beside it:** A component like `Header` can use `href()`, `navigate()` and `getRouter()`. `router.page` is `null` until the first page is ready. With more than one router, import the one it should read, since `getRouter()` answers with one of them.
- **One place for each router:** A second `RouterView` with the same router takes the page over, and the first shows nothing. The router goes on, so `data` isn't loaded again. What the page's components keep in state starts over.
- **Not vue-router's:** `vue-router` has a component of the same name that goes in every layout. This one goes in your app once and takes your router, and layouts write `<slot />`. It has no element of its own, so put a class on an element around it.
- **Errors:** A page that throws shows its error view and is told to `onError`. An error in a hook, a watcher or a handler goes to your app's `errorHandler` if it has one, and to `onError` if it doesn't.
:::

:::entry
### `VueRouter` :kind[class]

```js signature
new VueRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass on Vue's reactivity:

- **Live router state:** `router.page`, `router.pending`, `router.user`, or one key of `router.params`, read in a template, a `computed` or a `watch`, is tracked as a ref would be.
- **One part of `current`:** `router.current` is one value, set again on every navigation. A filter or a tab that writes the query wakes whatever reads `current`, a `watchEffect` that reads only `current.pathname` included. Read the part through a `computed` and the effect runs only when that part changes: `const pathname = computed(() => router.current?.pathname)`.
- **Reactive route options:** `data`, `permission`, and `title` track the refs they read and run again when one changes.
- **`router.app`:** The Vue app at the mount, from the first page until the router stops: the one the router made, or the `shell` given to [`hydrate()`](#hydrate). It stays `null` where you mount an app with a [`RouterView`](#routerview) yourself.
- **`setupApp`:** A router setting, called with the Vue app before it mounts. Use it for what every view shares: plugins, global components, and `provide`. A layout that is plain DOM gets a Vue app for each of its slots, and `setupApp` is called with each.

Inherits all [`Router`](/api/router/) and [`ReactiveRouter`](/api/reactive-router/) properties and methods.
:::

## Server

:::entry
### `renderPage()` :kind[function]

```js signature
import { renderPage } from '@nav-router/vue/server';

renderPage(url, createRouter, options?)
```

Renders the page at `url` to HTML on a server, with its layouts, its slots and its data. `createRouter` is a function that makes the router, since each request needs a new one. The router is stopped once the page is rendered.

**Returns** a promise of:

- **`status`:** `200`, `302`, `403`, `404`, or `500` when a page failed to load or threw as it rendered.
- **`location`:** Where a redirect goes, or `null`. A redirect has no `html`.
- **`html`** and **`title`:** The page and its title. Escape the title before you put it in a `<title>`.
- **`data`:** What the page's `data()` functions returned, for [`hydrate()`](#hydrate).
- **`router`:** The router that rendered it, stopped.

**Options**

- **`shell`:** A function from the router to a Vue app with a [`RouterView`](#routerview) in it, for a page inside an app of your own. When the app itself throws, outside the `RouterView`, `status` is `500` and `html` is empty.

**Example**

```js title="server.js"
import { renderPage } from '@nav-router/vue/server';
import { createAppRouter } from './app.js';

const { status, location, title, html, data } = await renderPage(request.url, createAppRouter);
```

- **Helpers:** `href()`, `isCurrent()` and `getRouter()` read the router of their own request, also after an `await`.
- **Hooks:** `onCreated`, `onUpdated`, `onDestroyed` and `onRender` don't run on a server. `setup()` does, so code that needs `window` belongs in `onMounted`.
- **`<Teleport>`:** Its content isn't in the HTML, and appears in the browser.
:::

:::entry
### `hydrate()` :kind[function]

```js signature
import { hydrate } from '@nav-router/vue/hydrate';

hydrate(router, options?)
```

Starts the router in the browser on a page that [`renderPage()`](#renderpage) made, in place of `start()`. Vue takes over the HTML that is there, and `data()` isn't called again for the routes in `data`.

**Options**

- **`data`:** The `data` that `renderPage()` returned.
- **`shell`:** The function you give [`renderPage()`](#renderpage), from the router to a Vue app with a [`RouterView`](#routerview) in it. `hydrate()` mounts that app at the router's `mount`, and `router.stop()` unmounts it.

**Example**

```js title="client.js"
import { hydrate } from '@nav-router/vue/hydrate';
import { createAppRouter } from './app.js';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createAppRouter(), { data });
```

```js title="client.js, with an app of your own"
import { createSSRApp } from 'vue';
import Shell from './shell.vue';

const shell = (router) => createSSRApp(Shell, { router }).use(createPinia());
await hydrate(createAppRouter(), { data, shell });
```

- **A different answer in the browser:** When a guard refuses here, or a page that failed on the server loads, the browser's own page takes the place of the server's.
- **Private content needs a guard:** Somebody can be signed in on the server and signed out by the time the browser takes over. A page with a `permission` or a `redirect` is replaced then. A `v-if="user"` isn't enough, because in production Vue doesn't compare fixed text with the HTML it takes over.
- **Data goes through JSON:** A `Date` that `data()` returns is a string in the browser.
- **Refs read in `data()`:** They aren't watched on the page the server sent, and are once that route loads in the browser.
:::

## View adapter

:::entry
### `VueView` :kind[class]

```js signature
class VueView extends View
```

[`View`](/api/view/) adapter that renders Vue components for `view`, `layout`, `slots`, and `statusViews`:

- **Declared props:** A component is handed the props it declares, from `params`, `query`, `data`, `user`, `page`, `route`, and `router`. Each is live, so a template that reads `params.org` updates when the URL changes. A function component that declares no props is handed all of them.
- **Slots:** A layout places its child view with `<slot />` and each named slot with `<slot name="sidebar" />`. A filled slot goes to the nearest layout above the route that fills it.
- **Provide and inject:** What a layout provides reaches the view and the slots inside it.
:::
