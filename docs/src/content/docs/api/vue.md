---
title: '@nav-router/vue'
lede: Renders Vue 3 components as route views and nested layouts, with router state that templates, `computed` and `watch` track.
import: import { router } from '@nav-router/vue'
updated: 2026-12-24
---

```bash
npm install nav-router @nav-router/vue
```

Requires the same version of `nav-router`, and `vue` (`>=3.5`), as peer dependencies.

`@nav-router/vue` re-exports every class and helper from `nav-router`, including [`navigate()`](/api/router/#navigate), [`href()`](/api/router/#href), [`update()`](/api/update/), [`isActive()`](/api/is-active/), [`canAccess()`](/api/can-access/), and [`lazy()`](/api/lazy/), and replaces `router` with `vueRouter`.

## Router

:::entry
### `router()` :kind[function]

```js signature
router(options?)
vueRouter(options?)
```

Creates a [`VueRouter`](#vuerouter) from root [route options](/api/route-options/) and [router settings](/api/router/#settings). Also exported as `vueRouter` when importing alongside core's `router`.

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
  slots: { sidebar: null },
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
### `VueRouter` :kind[class]

```js signature
new VueRouter(options?)
```

[`ReactiveRouter`](/api/reactive-router/) subclass on Vue's reactivity:

- **Live router state:** `router.page`, `router.pending`, `router.user`, or one key of `router.params`, read in a template, a `computed` or a `watch`, is tracked as a ref would be.
- **Reactive route options:** `data`, `permission`, and `title` track the refs they read and run again when one changes.
- **`router.app`:** The Vue app at the mount, from the first page until the router stops.
- **`setupApp`:** A router setting, called with the Vue app before it mounts. Use it for what every view shares: plugins, global components, and `provide`. A layout that is plain DOM gets a Vue app for each of its slots, and `setupApp` is called with each.

Inherits all [`Router`](/api/router/) and [`ReactiveRouter`](/api/reactive-router/) properties and methods.
:::

## View adapter

:::entry
### `VueView` :kind[class]

```js signature
class VueView extends View
```

[`View`](/api/view/) adapter that renders Vue components for `view`, `layout`, `slots`, and `statusViews`:

- **Declared props:** A component is handed the props it declares, from `params`, `query`, `data`, `user`, `page`, `route`, and `router`. Each is live, so a template that reads `params.org` updates when the URL changes. A function component that declares no props is handed all of them.
- **Slots:** A layout places its child view with `<slot />` and each named slot with `<slot name="sidebar" />`. The route with the layout declares each named slot, with `slots: { sidebar: null }` when it has no default.
- **Provide and inject:** What a layout provides reaches the view and the slots inside it.
:::
