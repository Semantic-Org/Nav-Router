---
title: Server rendering
lede: This guide covers how to render the initial request on a server and hydrate it in the browser without refetching data.
updated: 2026-12-25
---

Server rendering produces HTML for the initial request, while subsequent navigations run directly in the browser. Both entry points live in separate subpaths so client-only apps never bundle server code:

```js for="core" label="Vanilla JS"
import { renderPage } from 'nav-router/server';
import { hydrate } from 'nav-router/hydrate';
```

```js for="react" label="React"
import { renderPage } from '@nav-router/react/server';
import { hydrate } from '@nav-router/react/hydrate';
```

```js for="preact" label="Preact"
import { renderPage } from '@nav-router/preact/server';
import { hydrate } from '@nav-router/preact/hydrate';
```

```js for="solid" label="Solid"
import { renderPage } from '@nav-router/solid/server';
import { hydrate } from '@nav-router/solid/hydrate';
```

```js for="vue" label="Vue"
import { renderPage } from '@nav-router/vue/server';
import { hydrate } from '@nav-router/vue/hydrate';
```

```js for="svelte" label="Svelte"
import { renderPage } from '@nav-router/svelte/server';
import { hydrate } from '@nav-router/svelte/hydrate';
```

:::for[react]
Compile JSX server modules like `./app.jsx` for Node with `vite build --ssr`, or load them through `vite.ssrLoadModule` during development.
:::

:::for[preact]
Install `preact-render-to-string` on the server. Apps using Preact signals import from the signals subpaths instead:

```js
import { renderPage } from '@nav-router/preact/signals/server';
import { hydrate } from '@nav-router/preact/signals/hydrate';
```
:::

:::for[solid]
Compile both server and client bundles with `solid({ ssr: true })` in Vite. Apps on Solid 1 import from the `/1` server and hydrate subpaths instead.
:::

:::for[vue]
Views and layouts are standard Vue single-file components declaring the route props they read:

```vue title="member.vue"
<script setup>
defineProps(['data']);
</script>

<template>
  <h1>{{ data.member.name }}</h1>
</template>
```
:::

:::for[svelte]
Views and layouts are standard Svelte 5 components reading route props with `$props()`:

```svelte title="member.svelte"
<script>
  let { data } = $props();
</script>

<h1>{data.member.name}</h1>
```
:::

## One router for each request

Because a server handles concurrent requests for different users, export a factory function that builds a fresh router per request. The browser calls the same factory once at startup:

```js for="core" label="Vanilla JS"
// app.js
import { createRouter } from 'nav-router';
import { loadMember } from './members.js';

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

## Render a page on the server

Call `renderPage()` on each incoming request to run guards, load matched route data, and serialize the active page to HTML:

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
    'cache-control': 'private, no-store',
  }).end(document(page, user));
}).listen(3000);
```

| Property | Description |
| --- | --- |
| `status` | `200` on render, `302` on redirect or `signInRoute`, `403` when forbidden, `404` when missing, or `500` on an uncaught error. |
| `location` | Redirect destination when `status` is `302`, otherwise `null`. |
| `title` | Resolved plain-text page title. Escape HTML characters before writing into `<title>`. |
| `html` | Rendered markup for matched layouts, slots, and views, or `''` on a redirect. |
| `data` | Loaded route data keyed by route ID, ready to serialize for `hydrate()`. |

Always pass a factory function to `renderPage()` rather than a shared router instance so concurrent requests never share user or page state.

:::for[solid]
In Solid, `renderPage()` also returns a `head` string containing Solid's hydration bootstrap script. Include it inside the document head on every response.
:::

:::for[svelte]
In Svelte, `renderPage()` also returns `head` containing any tags rendered through Svelte head elements.
:::

Escape `<` as `\u003c` when embedding JSON inside an inline script tag so user content cannot close the tag early.

## Take the page over in the browser

Call `hydrate()` instead of starting a fresh render in your client entry module. The router adopts existing server markup without re-running initial loaders or flashing a loading state:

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

```js for="vue" label="Vue"
// client.js
import { hydrate } from '@nav-router/vue/hydrate';
import { createApp } from './app.js';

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

:::for[react]
When an outer component tree wraps `<RouterView>`, pass the same shell function to both server rendering and browser hydration:

```jsx
// shell.jsx
import { RouterView } from '@nav-router/react';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);

// server.js
const page = await renderPage(request.url, () => createApp({ user }), { shell });

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell });
```
:::

:::for[preact]
When an outer component tree wraps `<RouterView>`, pass the same shell function to both server rendering and browser hydration:

```jsx
// shell.jsx
import { RouterView } from '@nav-router/preact';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);

// server.js
const page = await renderPage(request.url, () => createApp({ user }), { shell });

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell });
```
:::

:::for[solid]
When an outer component tree wraps `<RouterView>`, pass the same shell function to both server rendering and browser hydration:

```jsx
// shell.jsx
import { RouterView } from '@nav-router/solid';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);

// server.js
const page = await renderPage(request.url, () => createApp({ user }), { shell });

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell });
```

Route views split with [`lazy()`](/api/lazy/) hydrate without a manifest. Using Solid's own component lazy loader requires passing the Vite asset `manifest` option on the server.
:::

:::for[vue]
When an outer Vue app wraps `<RouterView>`, pass the same shell factory to both server rendering and browser hydration:

```js
// shell.js
import { createSSRApp } from 'vue';
import AppShell from './AppShell.vue';

export const shell = (router) => createSSRApp(AppShell, { router });

// server.js
const page = await renderPage(request.url, () => createApp({ user }), { shell });

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell });
```
:::

:::for[svelte]
When an outer Svelte component wraps `<RouterView>`, pass that shell component to both server rendering and browser hydration:

```js
// server.js
import AppShell from './AppShell.svelte';

const page = await renderPage(request.url, () => createApp({ user }), { shell: AppShell });

// client.js
const app = createApp({ user });
await hydrate(app, { data, shell: AppShell });
```
:::

## What to know before you ship

- **Return JSON-safe values from loaders** — route data crosses to the browser as JSON text, turning `Date` instances into strings and dropping class prototypes.
- **Protect private content with route guards** — pass the same `user` to `createApp()` on both server and client, and gate private pages behind `permission` or `redirect`.
- **Do not cache personalized HTML publicly** — send `cache-control: private, no-store` whenever responses include session state or user-specific route data.
- **Client mismatches mount fresh** — if a browser guard denies access or a failed server load succeeds on the client, `hydrate()` clears stale server HTML and renders the client view.
- **Escape untrusted strings in HTML templates** — plain string views output raw markup on both server and client, so escape user values and document titles.

:::for[preact solid vue svelte]
Signals read in views, guards, and titles track updates immediately after hydration. Signals read only inside `data` begin tracking once that loader runs in the browser.
:::

:::for[vue]
In production builds, Vue does not diff static text inside hydrated markup. Gate private views behind `permission` rather than conditional template branches on an unguarded route.
:::

:::for[solid]
Solid adopts hydrated DOM nodes without comparing text content. Gate private views behind `permission` rather than conditional components on an unguarded route.
:::
