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
- **Another shell.** When your app puts the same router in another `<RouterView>`, as one with a shell for phones does, the page moves there and nothing loads again. What its components keep in state starts over.
- **Your app reaches every view.** Its plugins, its global components and what it provides are there in each layout, slot and page.
- **Components beside it**, like `Header`, can use `href()`, `navigate()` and `getRouter()`. `router.page` is `null` until the first page is ready.
- **It isn't vue-router's.** It goes in your app once, and takes your router. Layouts write `<slot />`. It has no element of its own, so put a class on an element around it.

## Rendering on a server

Put the router in a function that both sides import, since every request needs a new one:

```js
// app.js
import { createRouter } from '@nav-router/vue';

export const createAppRouter = () => createRouter({ mount: '#app', layout: Layout, index, routes });
```

`renderPage()` answers with the HTML, and with the data the page was made from:

```js
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/vue/server';
import { createAppRouter } from './app.js';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

createServer(async (request, response) => {
  const { status, location, title, html, data } = await renderPage(request.url, createAppRouter);
  if (location) {
    response.writeHead(status, { location }).end();
    return;
  }
  // a < in the data could end the script it is in
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  response.writeHead(status, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html>
<title>${escape(title)}</title>
<div id="app">${html}</div>
<script type="application/json" id="data">${json}</script>
<script type="module" src="/client.js"></script>`);
}).listen(3000);
```

In the browser `hydrate()` takes the place of `start()`. It keeps the HTML and doesn't load the data again:

```js
// client.js
import { hydrate } from '@nav-router/vue/hydrate';
import { createAppRouter } from './app.js';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createAppRouter(), { data });
```

- **Inside a Vue app of your own.** Make that app in a function too, `shell = (router) => createSSRApp(Shell, { router })`, with a `RouterView` in it, and give it to both sides: `renderPage(url, createAppRouter, { shell })` on the server, `hydrate(createAppRouter(), { data, shell })` in the browser. It's mounted at the router's `mount`.
- **Private content needs a guard.** Somebody can be signed in on the server and signed out when the browser takes over. A page with a `permission` or a `redirect` is replaced then. A `v-if="user"` isn't enough: in production Vue doesn't compare fixed text with the HTML it takes over.
- **Data goes through JSON.** A `Date` that `data()` returns is a string in the browser.
- **Hooks.** `onCreated`, `onUpdated`, `onDestroyed` and `onRender` wait for the browser. `setup()` runs on both sides, as in any Vue app, so code that needs `window` belongs in `onMounted`.
- **A ref read in `data()`** isn't watched on the page the server sent. It is once that route loads in the browser.
- **`<Teleport>`** content isn't in the HTML. It appears in the browser.

## Good to know

- **Links.** A link is an `<a>` with `href()`. In a menu, `<NavLink to="member" :args="{ id: 'ada' }">` is one that has `aria-current="page"` on its page, and `aria-current="true"` on a page inside its section, so `a[aria-current]` styles both. A class, a `title` or a click handler goes on the `<a>`, and a template ref is the `<a>` itself.
- A view is handed the props it declares: `params`, `query`, `data`, `user`, `page`, `route` and `router`.
- `provide` in a layout reaches the page and the slots inside it.
- Plugins go in `setupApp: (app) => app.use(pinia)`. Create the store outside it: a layout that is plain DOM gets a Vue app for each of its slots.
- Load a page on demand with `view: lazy(() => import('./page.vue'))`.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Routes in their own files.** A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })` takes the route itself.
- **Browsers.** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. For older browsers add `@nav-router/polyfill`, which only browsers without `window.navigation` download (and `@nav-router/polyfill/sync` for `jsdom` tests); without it every link loads a new document there.
- **Unknown URLs.** A link to a URL no route matches loads a new document, and what the app held in memory is gone. A route with `path: '/*'` keeps it in the app. Have it answer not found, so that a server sends a 404 for it too: `notFound: { path: '/*', data: ({ notFound }) => notFound() }`, with the page to show in `statusViews: { notFound: NotFound }` on the router. The rest of the path is `params['*']`.
- **TypeScript** (5.9 or newer). The routes are read as you write them, with nothing generated. Say once which router is yours, and `href()`, `navigate()` and `isActive()` take only the names that exist, with the right params. A page asks for the props it reads by its route's name:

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
