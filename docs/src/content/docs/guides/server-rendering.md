---
title: Server rendering
lede: This guide covers how to render the first page on a server with the routes you already have, and take it over in the browser without loading its data again.
updated: 2026-12-25
---

The server renders the one document a person arrives at, by a link or a reload. Every navigation after that is the browser's, as in an app with no server. Two imports do it: `renderPage()` from `nav-router/server` and `hydrate()` from `nav-router/hydrate`. Neither is in the bundle of an app that doesn't import it.

:::for[react]
`@nav-router/react` has the same pair, at `@nav-router/react/server` and `@nav-router/react/hydrate`. The page is rendered with React's own `renderToString`, and taken over with its `hydrateRoot`.
:::

:::for[preact]
`@nav-router/preact` has the same pair, at `@nav-router/preact/server` and `@nav-router/preact/hydrate`, and an app on signals takes them from `@nav-router/preact/signals/server` and `@nav-router/preact/signals/hydrate`. The server needs `preact-render-to-string` installed.
:::

:::for[solid]
`@nav-router/solid` has the same pair, at `@nav-router/solid/server` and `@nav-router/solid/hydrate`. An app on Solid 1 takes them from `@nav-router/solid/1/server` and `@nav-router/solid/1/hydrate`, with `solid-js` 1.9.16 or later on the server. Compile both sides with `solid({ ssr: true })` in your Vite config.

The server waits for the async memos a page reads, and the browser is handed their values, so nothing is asked twice. On Solid 1 put each resource under a `<Suspense>`, or its place stays empty in the browser too.
:::

:::for[svelte]
`@nav-router/svelte` has the same pair, at `@nav-router/svelte/server` and `@nav-router/svelte/hydrate`. The page is rendered with Svelte's own `render`, and taken over with its `hydrate`. Each view is a component in a file of its own:

```svelte
<!-- member.svelte -->
<script>
  let { data } = $props();
</script>

<h1>{data.member.name}</h1>
```
:::

:::for[vue]
`@nav-router/vue` has the same pair, at `@nav-router/vue/server` and `@nav-router/vue/hydrate`. The page is rendered with Vue's own `renderToString`, and taken over as an app made with `createSSRApp` takes one over. Each view is a component in a file of its own:

```vue
<!-- member.vue -->
<script setup>
defineProps(['data']);
</script>

<template>
  <h1>{{ data.member.name }}</h1>
</template>
```
:::

## One router for each request

A server answers many people at once, so wrap your routes in a function that makes a new router each time it is called. The browser calls the same function once:

```js for="core" label="Vanilla JS"
// app.js
import { createRouter } from 'nav-router';
import { loadMember } from './members.js';

// a string view writes out whatever it is given, so escape what comes from data or from the address
export const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: () => '<nav><a href="/">Home</a> <a href="/members/7">Ada</a> <a href="/account">Account</a></nav><main><slot></slot></main>',
    statusViews: {
      notFound: () => '<h1>No such page</h1>',
      forbidden: () => '<h1>Sign in to see this</h1>',
      error: () => '<h1>Something went wrong</h1>',
    },
    index: { name: 'home', view: () => '<h1>Home</h1>' },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: ({ data }) => `<h1>${text(data.member.name)}</h1>`,
      },
      account: {
        path: '/account',
        permission: ({ user }) => Boolean(user),
        view: ({ user }) => `<h1>Account of ${text(user.name)}</h1>`,
      },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

```jsx for="react" label="React"
// app.jsx
import { createRouter } from '@nav-router/react';
import { loadMember } from './members.js';

const Layout = ({ children }) => (
  <>
    <nav>
      <a href="/">Home</a> <a href="/members/7">Ada</a> <a href="/account">Account</a>
    </nav>
    <main>{children}</main>
  </>
);

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: Layout,
    statusViews: {
      notFound: () => <h1>No such page</h1>,
      forbidden: () => <h1>Sign in to see this</h1>,
      error: () => <h1>Something went wrong</h1>,
    },
    index: { name: 'home', view: () => <h1>Home</h1> },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: ({ data }) => <h1>{data.member.name}</h1>,
      },
      account: {
        path: '/account',
        permission: ({ user }) => Boolean(user),
        view: ({ user }) => <h1>Account of {user.name}</h1>,
      },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

```jsx for="preact" label="Preact"
// app.jsx
import { createRouter } from '@nav-router/preact';
import { loadMember } from './members.js';

const Layout = ({ children }) => (
  <>
    <nav>
      <a href="/">Home</a> <a href="/members/7">Ada</a> <a href="/account">Account</a>
    </nav>
    <main>{children}</main>
  </>
);

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: Layout,
    statusViews: {
      notFound: () => <h1>No such page</h1>,
      forbidden: () => <h1>Sign in to see this</h1>,
      error: () => <h1>Something went wrong</h1>,
    },
    index: { name: 'home', view: () => <h1>Home</h1> },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: ({ data }) => <h1>{data.member.name}</h1>,
      },
      account: {
        path: '/account',
        permission: ({ user }) => Boolean(user),
        view: ({ user }) => <h1>Account of {user.name}</h1>,
      },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

```jsx for="solid" label="Solid"
// app.jsx
import { createRouter } from '@nav-router/solid';
import { loadMember } from './members.js';

const Layout = (props) => (
  <>
    <nav>
      <a href="/">Home</a> <a href="/members/7">Ada</a> <a href="/account">Account</a>
    </nav>
    <main>{props.children}</main>
  </>
);

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: Layout,
    statusViews: {
      notFound: () => <h1>No such page</h1>,
      forbidden: () => <h1>Sign in to see this</h1>,
      error: () => <h1>Something went wrong</h1>,
    },
    index: { name: 'home', view: () => <h1>Home</h1> },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: (props) => <h1>{props.data.member.name}</h1>,
      },
      account: {
        path: '/account',
        permission: ({ user }) => Boolean(user),
        view: (props) => <h1>Account of {props.user.name}</h1>,
      },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

```js for="svelte" label="Svelte"
// app.js
import { createRouter } from '@nav-router/svelte';
import Account from './account.svelte';
import Forbidden from './forbidden.svelte';
import Home from './home.svelte';
import Layout from './layout.svelte';
import Member from './member.svelte';
import { loadMember } from './members.js';
import NotFound from './not-found.svelte';
import Problem from './problem.svelte';

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: Layout,
    statusViews: { notFound: NotFound, forbidden: Forbidden, error: Problem },
    index: { name: 'home', view: Home },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: Member,
      },
      account: { path: '/account', permission: ({ user }) => Boolean(user), view: Account },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

```js for="vue" label="Vue"
// app.js
import { createRouter } from '@nav-router/vue';
import Account from './account.vue';
import Forbidden from './forbidden.vue';
import Home from './home.vue';
import Layout from './layout.vue';
import Member from './member.vue';
import { loadMember } from './members.js';
import NotFound from './not-found.vue';
import Problem from './problem.vue';

export const createApp = ({ user = null } = {}) =>
  createRouter({
    mount: '#app',
    identity: user,
    title: 'Team',
    layout: Layout,
    statusViews: { notFound: NotFound, forbidden: Forbidden, error: Problem },
    index: { name: 'home', view: Home },
    routes: {
      member: {
        path: '/members/:id',
        params: { id: Number },
        async data({ params, notFound }) {
          const member = await loadMember(params.id);
          return member ? { member } : notFound();
        },
        title: ({ data }) => data.member.name,
        view: Member,
      },
      account: { path: '/account', permission: ({ user }) => Boolean(user), view: Account },
      people: { path: '/people/:id', redirect: ({ params }) => `/members/${Number(params.id)}` },
    },
  });
```

## Render a page on the server

`renderPage(url, createApp)` runs the guards and `data` functions for `url`, and returns the page as a string with what the response needs beside it:

```js for="core" label="Vanilla JS"
// server.js
import { createServer } from 'node:http';
import { renderPage } from 'nav-router/server';
import { createApp, text } from './app.js';
import { readSession } from './session.js';

const document = ({ title, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${text(title)}</title>
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

```js for="react" label="React"
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/react/server';
import { createApp } from './app.jsx';
import { readSession } from './session.js';

const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const document = ({ title, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${text(title)}</title>
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

```js for="preact" label="Preact"
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/preact/server';
import { createApp } from './app.jsx';
import { readSession } from './session.js';

const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const document = ({ title, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${text(title)}</title>
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

```js for="solid" label="Solid"
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/solid/server';
import { createApp } from './app.jsx';
import { readSession } from './session.js';

const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const document = ({ title, head, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  ${head}
  <title>${text(title)}</title>
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

```js for="svelte" label="Svelte"
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/svelte/server';
import { createApp } from './app.js';
import { readSession } from './session.js';

const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const document = ({ title, head, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${text(title)}</title>
  ${head}
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

```js for="vue" label="Vue"
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/vue/server';
import { createApp } from './app.js';
import { readSession } from './session.js';

const text = (value) => String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const document = ({ title, html, data }, user) =>
  `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>${text(title)}</title>
</head>
<body>
  <div id="app">${html}</div>
  <script type="application/json" id="page">${JSON.stringify({ data, user }).replace(/</g, '\\u003c')}</script>
  <script type="module" src="/client.js"></script>
</body>
</html>`;

createServer(async (request, response) => {
  const user = readSession(request);
  const page = await renderPage(request.url, () => createApp({ user }));
  if (page.status === 302) {
    response.writeHead(302, { location: page.location }).end();
    return;
  }
  response.writeHead(page.status, {
    'content-type': 'text/html; charset=utf-8',
    // each page is drawn for whoever asked, signed in or not, so no cache may hand it to somebody else
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

| Returned | What it holds |
| --- | --- |
| `status` | `200` for a page. `302` where a `redirect` sent the reader on, or a guard sent them to `signInRoute`. `403` where a guard refused and a `forbidden` view is shown. `404` for an address no route matches, or a `data` that returned `notFound()`. `500` where `data` or a view threw. |
| `location` | Where to send the reader when `status` is `302`, otherwise `null`. |
| `title` | The page's title, as plain text. Escape it as you write it into the document. |
| `html` | The layouts, slots and page for this address, ready to go inside your mount element. Empty for a redirect. |
| `data` | What each route's `data` returned, for `hydrate()` to use in the browser. |

`renderPage()` takes a function and calls it once for the request. Hand it a router made once for everybody and it refuses.

:::for[solid]
Solid's `renderPage()` also returns `head`, and it goes in every page, before the HTML. It holds Solid's hydration script, and Solid can't take the page over without it.
:::

:::for[svelte]
Svelte's `renderPage()` also returns `head`: what your components put in `<svelte:head>`, to go inside the document's `<head>`.
:::

The data goes into the page as JSON, and a `<` in it has to be escaped as above. A member whose name holds `</script>` would otherwise end the tag, and whatever follows the name would run.

## Take the page over in the browser

`hydrate()` starts the router on the HTML that is already there. The `data` functions don't run again for this first page, no loading view shows, and the next click is handled in the browser:

```js for="core" label="Vanilla JS"
// client.js
import { hydrate } from 'nav-router/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="react" label="React"
// client.js
import { hydrate } from '@nav-router/react/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="preact" label="Preact"
// client.js
import { hydrate } from '@nav-router/preact/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="solid" label="Solid"
// client.js
import { hydrate } from '@nav-router/solid/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="svelte" label="Svelte"
// client.js
import { hydrate } from '@nav-router/svelte/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="vue" label="Vue"
// client.js
import { hydrate } from '@nav-router/vue/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

Call `hydrate()` in place of `start()`.

:::for[react]
An app with a root of its own and a `<RouterView>` gives the server the app around it, as `shell`, and takes the page over with its own `hydrateRoot`:

```jsx
// server.js
const page = await renderPage(request.url, () => createApp({ user }), {
  shell: (app) => <App router={app} />,
});

// client.js
const app = createApp({ user });
await hydrate(app, { data, mount: false });
hydrateRoot(document.querySelector('#app'), <App router={app} />);
```

Where the browser's page isn't the server's, as when a session has ended, React reports a hydration error that names `<router-view>`, or error #418 in production. That is how the server's page is cleared in an app with a root of its own, and there is nothing to fix. Without `<router-view>` in it, the error is a real mismatch in your views.
:::

:::for[preact]
An app with a root of its own and a `<RouterView>` gives the server the app around it, as `shell`, and takes the page over with Preact's own `hydrate`. Put the `<RouterView>` in an element of its own:

```jsx
// shell.jsx
export const Shell = ({ app }) => (
  <>
    <header>Team</header>
    <main><RouterView router={app} /></main>
  </>
);

// server.js
const page = await renderPage(request.url, () => createApp({ user }), {
  shell: (app) => <Shell app={app} />,
});

// client.js
const app = createApp({ user });
await hydrate(app, { data, mount: false });
preactHydrate(<Shell app={app} />, document.querySelector('#app'));
```

`preactHydrate` here is `hydrate` from `preact`, under another name beside the router's. The page is rendered in one pass, and a component that suspends on the server is an error, so load a page's code with the route's `lazy()` and its data with `data()`.
:::

:::for[solid]
An app with a root of its own and a `<RouterView>` gives the server the app around it, as `shell`, and takes the page over with Solid's own `hydrate`. Start the router first, and then Solid:

```jsx
// server.js
const page = await renderPage(request.url, () => createApp({ user }), {
  shell: (app) => <Shell app={app} />,
});

// client.js
import { hydrate as hydrateRoot } from '@solidjs/web';

const app = createApp({ user });
await hydrate(app, { data, mount: false });
hydrateRoot(() => <Shell app={app} />, document.querySelector('#app'));
```

A route's view loaded with the router's `lazy()` needs nothing more. Solid's own `lazy()` inside a page needs Solid's asset manifest, `import manifest from 'virtual:solid-manifest'`, passed as `renderPage(url, createApp, { manifest })`. From Solid 2.0.5 a view that throws under a `<Loading>` on the server is a `500`, and on 2.0.4 and before Solid says nothing of it and the status stays `200`.
:::

:::for[svelte]
An app with a root of its own and a `<RouterView>` passes the same `shell` component (and optional `props`) to both `renderPage()` and `hydrate()`. `hydrate()` mounts the shell at the router's `mount` element and unmounts it when `app.stop()` runs:

```js
// server.js
const page = await renderPage(request.url, () => createApp({ user }), {
  shell: App,
});

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell: App });
```
:::

:::for[vue]
An app of your own with a `<RouterView>` in it is a function from the router to that app. Give the same `shell` to both sides. `hydrate()` mounts it at the router's `mount`, and `router.stop()` unmounts it:

```js
// shell.js
export const shell = (router) => createSSRApp(Shell, { router }).use(createPinia());

// server.js
const page = await renderPage(request.url, () => createApp({ user }), { shell });

// client.js
await hydrate(createApp({ user }), { data, shell });
```
:::

## What to know before you ship

- **What `data` returns has to survive JSON.** It crosses to the browser as text. A `Date` arrives as a string, a `Map` as an empty object, and a class instance as a plain one. Return plain values, and build the richer ones in the view.
- **A page is taken over as the server drew it, for whoever the server read.** What only a signed-in person may see belongs on a page with a guard. A view with no guard that shows more to somebody signed in is not drawn again when the browser has nobody: the routes are the same on both sides, so the server's HTML stays. Give the browser the same user the server read, as `client.js` does above, and the guards answer the same way on both sides.
- **A page drawn for one person is not for a shared cache.** `server.js` above sends every page with `cache-control: private, no-store`, since each one says who is signed in, even when that is nobody. A page that a cache keeps and hands to the next person is the first person's HTML before any script runs. And `hydrate()` doesn't ask for the data again, so a guard that lets both people in still leaves the first person's data on the second person's page, until they go to another page or reload. The other way round, a page kept from when nobody was signed in tells a signed-in person's browser that nobody is.
- **Where the two sides disagree, the browser wins.** If a guard lets the reader in on the server and refuses in the browser, or a load that failed on the server works in the browser, the server's HTML is cleared and the page is drawn as `start()` would draw it.
- **A signal read only inside `data` isn't followed until `data` runs in the browser.** In the packages with signals, a `data` function runs again when a signal it read changes. For the first page `data` ran on the server only, so the browser follows none of its signals yet. It starts when that route next loads, for another member say, or on `reload()`. A navigation that keeps the route as it is doesn't run `data`, and the signal still moves nothing. Signals read in a view, a guard or a `title` are followed from the start.
- **A string view writes out whatever it is given.** That is as true on the server as in the browser. Escape text from `data` and from the address, as `text()` does above.

:::for[vue]
In Vue a `v-if="user"` around private text isn't a guard. In a production build Vue doesn't compare fixed text with the HTML it takes over, so that text stays on the screen when the browser has nobody signed in. Put it on a page with a `permission` or a `redirect`.
:::

:::for[solid]
In Solid a `<Show when={props.user}>` isn't a guard. Solid compares nothing with the HTML it takes over, so a page with no guard keeps even `Hello Ada` when the browser has nobody signed in. Put it on a page with a `permission` or a `redirect`.
:::
