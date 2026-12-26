# @nav-router/solid

Solid integration for [`nav-router`](https://www.npmjs.com/package/nav-router), for Solid 2 and, [from an import of its own](#solid-1), Solid 1. Layouts, views and slots are plain Solid components, links are plain `<a href>`, and whatever a component reads of the router stays current.

```sh
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

```jsx
// app.jsx
import { NavLink, router } from '@nav-router/solid';
import { createContext, createMemo, createSignal, Loading, useContext } from 'solid-js';

const [user, setUser] = createSignal(null);
const Theme = createContext('light');

const Layout = (props) => (
  <Theme value='dark'>
    <nav>
      <NavLink to='home'>Home</NavLink>
      <NavLink to='member' args={{ id: 'ada' }}>Ada</NavLink>
      <NavLink to='settings'>Settings</NavLink>
      <button onClick={() => setUser(user() ? null : { name: 'Ada' })}>{user() ? 'Sign out' : 'Sign in'}</button>
    </nav>
    <aside>{props.sidebar ?? <p>No sidebar on this page.</p>}</aside>
    <main>{props.children}</main>
  </Theme>
);

const Member = (props) => {
  // this view loads something of its own, and shows its fallback until it has loaded
  const posts = createMemo(() => fetchPosts(props.params.id));
  return (
    <>
      <h1>{props.data.name}</h1>
      <Loading fallback={<p>Loading posts</p>}>
        <p>{posts().length} posts</p>
      </Loading>
    </>
  );
};
const MemberSidebar = (props) => <p>About {props.params.id}, in the {useContext(Theme)} theme</p>;

const fetchPosts = (id) => new Promise((resolve) => setTimeout(resolve, 300, [`Hello from ${id}`]));

export const app = router({
  mount: '#app',
  layout: Layout,
  index: { name: 'home', path: '/', view: () => <h1>Home</h1> },
  routes: {
    member: {
      path: '/members/:id',
      data: ({ params }) => ({ name: params.id === 'ada' ? 'Ada Lovelace' : params.id }),
      slots: { sidebar: MemberSidebar },
      view: Member,
    },
    settings: {
      path: '/settings',
      permission: () => user() !== null, // runs again when the signal changes, and the page follows
      statusViews: { forbidden: () => <h1>Sign in to see your settings</h1> },
      view: () => <h1>Settings</h1>,
    },
  },
});

app.start();
```

In TypeScript an arrow component takes its type on the constant, `const MemberPage: Component<ViewContext<'member'>> = ...`, and not on its parameters. **TypeScript** below has both forms and the error the other one gives.

- **Solid 2.** It needs `solid-js` and `@solidjs/web` 2.0 or later, and JSX compiled by `@solidjs/vite-plugin`. An app on Solid 1 imports from [`@nav-router/solid/1`](#solid-1).
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Routes in their own files.** A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })` takes the route itself.
- **Browsers.** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. For older browsers add `@nav-router/polyfill`, which only browsers without `window.navigation` download (and `@nav-router/polyfill/sync` for `jsdom` tests); without it every link loads a new document there.
- **Unknown URLs.** A link to a URL no route matches loads a new document, and what the app held in memory is gone. A route with `path: '/*'` keeps it in the app. Have it answer not found, so that a server sends a 404 for it too: `notFound: { path: '/*', data: ({ notFound }) => notFound() }`, with the page to show in `statusViews: { notFound: NotFound }` on the router. The rest of the path is `params['*']`.
- **Links.** A link is an `<a>` with `href()`. In a menu, `<NavLink to='member' args={{ id: 'ada' }}>` is one that has `aria-current="page"` on its page, and `aria-current="true"` on a page inside its section. `a[aria-current]` styles both.
- **Props.** Every component is handed `params`, `query`, `data`, `user`, `page`, `route` and `router`, and they are live. Read them where you use them, as `props.params.id`, and don't destructure them. `({ data }) => ...` keeps the data it first had, and a layout written `({ children }) => ...` never shows the next page.
- **Layouts.** The view is `props.children`. The layout stays mounted while the views under it change, so it keeps its state, and context it provides reaches everything inside it.
- **Named slots.** A slot is a prop of the layout, `undefined` while nothing fills it. A route fills it with `slots: { sidebar: Menu }`, and the view goes to the nearest layout above it. A route below can clear it with `null`. A section with a layout of its own takes the slot, so a page inside it can't fill the root layout's `sidebar` unless the root names that slot, with a default view or `null`. Reading a slot twice makes it twice, so use Solid's `children()` if you test it and then show it. Read it in JSX: read in an event handler, or copied there with `{ ...props }`, it is made once more with nothing to dispose of it, and Solid says `NO_OWNER_BOUNDARY`.
- **Signals.** `data`, `permission`, `redirect`, `title` and `identity` can read signals, and run again when one changes.
- **Async memos.** To wait for a memo that is still loading, read it in a plain function and pass its value to the async one: `data: ({ params }) => loadTeam(params.id, session())`. Solid can run a plain function again once the memo has loaded, and can't do that for an async one, so `data: async () => loadTeam(session())` is an error while `session` loads.
- **A view's own data.** A view that reads an async memo with no `<Loading>` around it leaves the previous page on screen until the memo has loaded.
- **`lazy()`** loads a view's code the first time it is needed. Always wrap the import: `lazy(() => import('./page.jsx'))`.
- **The router in a component.** `getRouter()`, `isCurrent()` and `isActive()` stay current in JSX, a memo or an effect.
- **Errors.** A view that throws goes to the router's `onError(error, context)`, and the layout around it stays. An effect of your own outside the router's views that throws stops Solid itself, with no router too, and the page with it. Put an `<Errored>` around it.
- **TypeScript** (5.9 or newer). The routes are read as you write them, with nothing generated. A component written inside `router({...})` knows its own `params`, `query` and slots. Say once which router is yours, and `href()`, `navigate()` and `isActive()` take only the names that exist, with the right params. A component in its own file asks for its props by its route's name:

```tsx
declare module 'nav-router' {
  interface Register { router: typeof app }
}

export default function MemberPage(props: ViewContext<'member'>) { ... }
function TeamLayout(props: LayoutContext<'team'>) { ... }   // a prop for each slot the route lists
```

  Written as an arrow, a component takes its type on the constant, and a layout takes a function type in place of `Component` (`Component` is from `solid-js`, and `JSX` from `@solidjs/web`, or from `solid-js` on Solid 1):

```tsx
export const MemberPage: Component<ViewContext<'member'>> = (props) => { ... };
const TeamLayout: (props: LayoutContext<'team'>) => JSX.Element = (props) => { ... };
```

  With the type on the arrow's own parameters, `(props: ViewContext<'member'>) => ...`, TypeScript needs the app's type to check them while the app's type still needs the component. It reports that `'app' implicitly has type 'any'`, and that types in the package's `register.d.ts` circularly reference themselves. `Component<LayoutContext<'team'>>` on a layout does the same.

  `data` is typed from what the route's `data` function returns, with nothing to add. One case is loose: a component written inside `router({...})`, beside a `data` function that takes its argument as it comes (`data: ({ params }) => ...`), reads that data as `any`. Give the component a function of its own, as above, and its `data` is typed.

  A guard or a redirect written inside `router({...})` reads the router from its argument: `redirect: ({ router }) => router.href('home')`. Reading `app` itself there asks TypeScript for the app's type while it is still working it out, and it answers that `app` implicitly has type `any`.

- **The `loading` view on a first visit** is drawn before the layout, so it can't read a context the layout provides.

## Inside a Solid app of your own

`<RouterView router={app} />` shows the router's pages in your app. Take `mount` and the call to `start()` out of `app.jsx`, and render:

```jsx
// main.jsx
import { render } from '@solidjs/web';
import { RouterView } from '@nav-router/solid';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { Theme } from './theme.jsx';

render(
  () => (
    <Theme value='dark'>
      <Header />
      <RouterView router={app} />
    </Theme>
  ),
  document.getElementById('app'),
);
```

- **Context** you provide around it reaches every layout, slot and page.
- **Starting and stopping.** It starts the router before the `onSettled` of any component beside it, and stops it when it is removed. Put back, it shows the page of the address then.
- **A header beside it** can use `href()`, `navigate()` and `isActive()` from its first render. `app.page` is `null` until the first page is ready.

## Rendering on a server

Every request needs a router of its own, so put yours in a function that both sides import, and compile with `solid({ ssr: true })` in your Vite config:

```jsx
// app.jsx
import { createRouter } from '@nav-router/solid';

export const createApp = ({ user = null } = {}) =>
  createRouter({ mount: '#app', identity: user, layout: Layout, index, routes });
```

`renderPage()` answers with the HTML, the data it was made from, and what belongs in the `<head>`:

```js
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/solid/server';
import { createApp } from './app.jsx';
import { readSession } from './session.js';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

createServer(async (request, response) => {
  const user = readSession(request);
  const { status, location, title, head, html, data } = await renderPage(request.url, () => createApp({ user }));
  if (location) {
    response.writeHead(status, { location }).end();
    return;
  }
  // a < in the data could end the script it is in
  const page = JSON.stringify({ data, user }).replaceAll('<', '\\u003c');
  // the page and its data are this person's, so no cache may hand them to another
  response.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' });
  response.end(`<!doctype html>
<head>${head}<title>${escape(title)}</title></head>
<body>
<div id="app">${html}</div>
<script type="application/json" id="page">${page}</script>
<script type="module" src="/client.js"></script>
</body>`);
}).listen(3000);
```

In the browser `hydrate()` takes the place of `start()`. Solid keeps the HTML, and the data isn't loaded again:

```js
// client.js
import { hydrate } from '@nav-router/solid/hydrate';
import { createApp } from './app.jsx';

const { data, user } = JSON.parse(document.getElementById('page').textContent);
await hydrate(createApp({ user }), { data });
```

- **With an app around the `<RouterView>`.** Give both sides the same function for it. It goes in the router's `mount`, and `app.stop()` takes it away:

```jsx
const shell = (app) => <Shell app={app} />;

// server.js
await renderPage(url, () => createApp({ user }), { shell });

// client.js
await hydrate(createApp({ user }), { data, shell });
```

- **`head`** goes in every page, before the HTML. It is Solid's hydration script, and any tag a page wrote with `useHead()`.
- **Async memos.** The server waits for what a page reads, under a `<Loading>` or not, and the browser is handed the value and doesn't ask again.
- **Solid's own `lazy()`** inside a page needs Solid's asset manifest: `import manifest from 'virtual:solid-manifest'`, and `renderPage(url, createApp, { manifest })`. A route's view with the router's `lazy()` needs nothing.
- **Give both sides the same user**, as above. Solid doesn't compare a page with the HTML it takes over. If the browser finds nobody signed in, a page with a `permission` or a `redirect` is replaced by the right one. A page with no guard keeps what the server drew, `<Show when={props.user}>` and `Hello {props.user.name}` alike.
- **Errors.** A view that throws goes to `onError` whole, and Solid takes the message out of what it sends. `status` is `500`, the error view is in the HTML, and the browser renders the page new. Solid 2.0.4 and before say nothing of an error under a `<Loading>`, and `status` stays `200`.
- **Hooks.** `onCreated`, `onUpdated`, `onDestroyed` and `onRender` wait for the browser, and so does `onSettled`. A component's own body runs on both sides.
- **Data goes through JSON.** A `Date` that `data()` returns is a string in the browser. A signal read only in `data()` isn't followed until that route loads in the browser.

## Solid 1

Import from `@nav-router/solid/1`, on Solid 1.8.6 or later. Routes, layouts, slots and links are written as above.

```sh
npm install nav-router @nav-router/solid solid-js@1
```

```jsx
import { router } from '@nav-router/solid/1';
import { createContext, createResource, Suspense } from 'solid-js';

const Theme = createContext('light');

const Layout = (props) => (
  <Theme.Provider value='dark'>
    <aside>{props.sidebar ?? <p>No sidebar on this page.</p>}</aside>
    <main>{props.children}</main>
  </Theme.Provider>
);

const Member = (props) => {
  const [posts] = createResource(() => props.params.id, fetchPosts);
  return (
    <>
      <h1>{props.data.name}</h1>
      <Suspense fallback={<p>Loading posts</p>}>
        <p>{posts()?.length} posts</p>
      </Suspense>
    </>
  );
};
```

What differs from Solid 2:

- **`RouterView`** and **`NavLink`** come from `@nav-router/solid/1` too, `render` from `solid-js/web`, and `RouterView` starts the router before any `onMount`.
- **On a server** it needs Solid 1.9.16 or later, and `renderPage()` stops with an error on an older one. Import from `@nav-router/solid/1/server` and `@nav-router/solid/1/hydrate`. Put every resource under a `<Suspense>`. Solid 1 doesn't wait for one that has none, and leaves its place empty in the browser too. An error's message is in what it sends when a resource fails.
- **The build.** JSX is compiled by `vite-plugin-solid`. If the build stops with an error about `@solidjs/web`, an import is missing its `/1`.
- **A resource that is still loading** reads as `undefined`. A guard or a `data` function that reads one runs with `undefined` first, and again once it has loaded. For a session, return its promise from `identity`: `identity: () => fetchSession()`. Every guard waits for it.
- **A view's own data.** The new page shows at once, with `undefined` where the resource goes. Put a `<Suspense>` around it to show a fallback.
- **Layouts.** A layout written `({ children }) => ...` shows no page at all.
- **Errors.** A view that throws goes to `onError`, and the layout around it stays. An effect, a memo or JSX of your own outside the router's views goes to `onError` too, but Solid 1 then drops whatever else that update had left to do: a page's `onMount` may not run, an effect may never run again, or the page may stop changing. Solid 1 does the same with no router. Put an `<ErrorBoundary>` around what can throw.
- **Moving to Solid 2.** Take the `/1` off the import.
