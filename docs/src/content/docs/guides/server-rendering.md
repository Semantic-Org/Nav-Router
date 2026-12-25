---
title: Server rendering
lede: Render the initial request to HTML on the server and hydrate in the browser without refetching data.
updated: 2026-12-25
---

Server rendering produces HTML for the initial request, while later navigations run in the browser. Import both entry points from separate subpaths so client-only apps never bundle server code:

```js for="core"
import { renderPage } from 'nav-router/server';
import { hydrate } from 'nav-router/hydrate';
```

```js for="react"
import { renderPage } from '@nav-router/react/server';
import { hydrate } from '@nav-router/react/hydrate';
```

```js for="preact"
import { renderPage } from '@nav-router/preact/server';
import { hydrate } from '@nav-router/preact/hydrate';
```

```js for="solid"
import { renderPage } from '@nav-router/solid/server';
import { hydrate } from '@nav-router/solid/hydrate';
```

```js for="vue"
import { renderPage } from '@nav-router/vue/server';
import { hydrate } from '@nav-router/vue/hydrate';
```

```js for="svelte"
import { renderPage } from '@nav-router/svelte/server';
import { hydrate } from '@nav-router/svelte/hydrate';
```

:::for[react]
Compile JSX server modules for Node with `vite build --ssr`, or load them through `vite.ssrLoadModule` during development.
:::

:::for[preact]
Install `preact-render-to-string` on the server. Apps using Preact signals import from the signals server and hydrate subpaths instead.
:::

:::for[solid]
Compile server and client bundles with `solid({ ssr: true })` in Vite. Solid 1 apps import from the `/1` server and hydrate subpaths.
:::

## One router for each request

Export a factory function that builds a fresh router for each server request so concurrent users never share state. The browser calls the same factory once at startup:

```js for="core" title="app.js"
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

```jsx for="react" title="app.jsx"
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

```jsx for="preact" title="app.jsx"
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

```jsx for="solid" title="app.jsx"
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

```js for="vue" title="app.js"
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

```js for="svelte" title="app.js"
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

Call `renderPage()` with the request URL and your router factory to run guards, load matched route data, and render HTML:

```js for="core" title="server.js"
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

```js for="react" title="server.js"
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

```js for="preact" title="server.js"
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

```js for="solid" title="server.js"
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

```js for="vue" title="server.js"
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

```js for="svelte" title="server.js"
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

:::for[solid]
In Solid, `renderPage()` also returns `head` containing Solid's hydration bootstrap script. Include it in the document head on every HTML response.
:::

:::for[svelte]
In Svelte, `renderPage()` also returns `head` containing tags rendered through Svelte head elements.
:::

Escape `<` as `\u003c` when embedding JSON inside an inline script tag so user content cannot close the tag early.

## Take the page over in the browser

Call `hydrate()` in your client entry to adopt server markup and preloaded data without re-running initial loaders:

```js for="core" title="client.js"
import { hydrate } from 'nav-router/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="react" title="client.js"
import { hydrate } from '@nav-router/react/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="preact" title="client.js"
import { hydrate } from '@nav-router/preact/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="solid" title="client.js"
import { hydrate } from '@nav-router/solid/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="vue" title="client.js"
import { hydrate } from '@nav-router/vue/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

```js for="svelte" title="client.js"
import { hydrate } from '@nav-router/svelte/hydrate';
import { createApp } from './app.js';

const { data, user } = JSON.parse(document.querySelector('#page').textContent);

await hydrate(createApp({ user }), { data });
```

:::details[Wrapping the router in an outer app shell]{for="react preact solid vue svelte"}
When an outer component tree wraps `<RouterView>`, pass the same `shell` option on the server and in the browser:

```jsx for="react" title="shell.jsx"
import { RouterView } from '@nav-router/react';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);
```

```jsx for="preact" title="shell.jsx"
import { RouterView } from '@nav-router/preact';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);
```

```jsx for="solid" title="shell.jsx"
import { RouterView } from '@nav-router/solid';

export const shell = (app) => (
  <AppShell>
    <RouterView router={app} />
  </AppShell>
);
```

```js for="vue" title="shell.js"
import { createSSRApp } from 'vue';
import AppShell from './AppShell.vue';

export const shell = (router) => createSSRApp(AppShell, { router });
```

```svelte for="svelte" title="AppShell.svelte"
<script>
  import { RouterView } from '@nav-router/svelte';

  let { router } = $props();
</script>

<div class="shell">
  <RouterView {router} />
</div>
```

Pass that shell to both entry points, using `AppShell` directly in Svelte:

```js
const page = await renderPage(request.url, () => createApp({ user }), { shell });
await hydrate(createApp({ user }), { data, shell });
```
:::

:::for[solid]
Route views split with [`lazy()`](/api/lazy/) hydrate without a manifest. Using Solid's own lazy component wrapper requires passing Vite's asset manifest option on the server.
:::

## What to know before you ship

- **Return JSON-safe values from loaders** — route data crosses to the browser as JSON, turning `Date` instances into strings and dropping class prototypes.
- **Guard private routes** — pass the same `user` to `createApp()` on server and client, and gate private pages behind `permission` or `redirect`.
- **Keep personalized HTML private** — send `cache-control: private, no-store` whenever responses include session state or user-specific data.
- **Client mismatches mount fresh** — if a browser guard denies access or recovers from a server failure, `hydrate()` replaces stale server HTML with the client view.
- **Escape strings in HTML views** — string views output raw markup on server and client, so escape untrusted values and document titles.

:::for[preact solid vue svelte]
Signals read in views, guards, and titles track updates right after hydration. Signals read only inside `data` start tracking once that loader runs in the browser.
:::

:::for[vue]
Vue skips static text comparison inside hydrated markup in production builds. Gate private views behind `permission` rather than conditional branches on an unguarded route.
:::

:::for[solid]
Solid adopts hydrated DOM nodes without comparing text content. Gate private views behind `permission` rather than conditional components on an unguarded route.
:::
