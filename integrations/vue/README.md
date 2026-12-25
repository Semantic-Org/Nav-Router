# @nav-router/vue

Vue integration for [`nav-router`](https://www.npmjs.com/package/nav-router), for Vue 3.5 and later. It re-exports everything in `nav-router`, with a `router` whose layouts, pages and slots are Vue components.

```js
import { router } from '@nav-router/vue';
import Layout from './layout.vue'; // a <slot /> for the page, and a <slot name="sidebar" />
import Home from './home.vue';
import Member from './member.vue'; // defineProps(['data'])

const app = router({
  mount: '#app',
  layout: Layout,
  index: { path: '/', view: Home },
  routes: {
    member: {
      path: '/members/:id',
      data: ({ params, signal }) => fetch(`/api/members/${params.id}`, { signal }).then((response) => response.json()),
      view: Member,
    },
  },
});

app.start();
```

## Inside a Vue app of your own

`<RouterView :router="app" />` shows the router's pages in your app. Take `mount` and the call to `start()` out of the example, export `app` from it, and write:

```vue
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

- **Starting and stopping.** It starts the router when it mounts and stops it when it is removed. Create the router outside your components.
- **Your app reaches every view.** Its plugins, its global components and what it provides are there in each layout, slot and page.
- **Components beside it**, like `Header`, can use `href()`, `navigate()` and `getRouter()`. `router.page` is `null` until the first page is ready.
- **It isn't vue-router's.** It goes in your app once, and takes your router. Layouts write `<slot />`. It has no element of its own, so put a class on an element around it.

## Good to know

- A view is handed the props it declares: `params`, `query`, `data`, `user`, `page`, `route` and `router`.
- `provide` in a layout reaches the page and the slots inside it.
- Plugins go in `setupApp: (app) => app.use(pinia)`. Create the store outside it: a layout that is plain DOM gets a Vue app for each of its slots.
- Load a page on demand with `view: lazy(() => import('./page.vue'))`.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Routes in their own files.** A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })` takes the route itself.
- **Browsers.** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. In an older browser every link loads a new document.
- **Unknown URLs.** A link to a URL no route matches loads a new document, and what the app held in memory is gone. A route with `path: '/*'` keeps it in the app: `notFound: { path: '/*', view: NotFound }`. The rest of the path is `params['*']`.
- **No server rendering yet.** It renders in the browser only for now.
- **TypeScript** (6.0 or newer). The routes are read as you write them, with nothing generated. Say once which router is yours, and `href()`, `navigate()` and `isActive()` take only the names that exist, with the right params. A page asks for the props it reads by its route's name:

```ts
// routes.ts, beside the router. always 'nav-router', whichever package you import from
declare module 'nav-router' {
  interface Register { router: typeof app }
}
```

```vue
<script setup lang="ts">
import type { Data, Params } from '@nav-router/vue';

defineProps<{ params: Params<'member'>; data: Data<'member'> }>();
</script>
```

  With `defineComponent()`, a prop typed by a route's name needs a type on the constant, `const Page: Component = defineComponent({ ... })`, or the types go round in a circle. `<script setup>` doesn't.
