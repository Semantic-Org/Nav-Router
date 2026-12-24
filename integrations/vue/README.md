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
  slots: { sidebar: null }, // every named slot a layout has is listed on its route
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

- A view is handed the props it declares: `params`, `query`, `data`, `user`, `page`, `route` and `router`.
- `provide` in a layout reaches the page and the slots inside it.
- Plugins go in `setupApp: (app) => app.use(pinia)`. Create the store outside it: a layout that is plain DOM gets a Vue app for each of its slots.
- Load a page on demand with `view: lazy(() => import('./page.vue'))`.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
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
