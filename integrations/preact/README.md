# @nav-router/preact

Preact integration for [`nav-router`](https://www.npmjs.com/package/nav-router) (Preact 10.28.4 or later). Layouts and views are plain Preact components, and links are plain `<a href>`. Import `@nav-router/preact/signals` when using `@preact/signals` (2.0 or later) so `data()`, guards, titles and component props track signals without `useRouter`.

```sh
npm install nav-router @nav-router/preact preact
```

```jsx
// app.jsx
import { href, isCurrent, lazy, router, useRouter } from '@nav-router/preact';

const NavLink = ({ to, args, children }) => {
  const current = useRouter(() => isCurrent(to, args));
  return <a href={href(to, args)} aria-current={current ? 'page' : undefined}>{children}</a>;
};

const Layout = ({ children, sidebar }) => (
  <>
    <nav>
      <NavLink to="home">Home</NavLink>
      <NavLink to="member" args={{ id: 'ada' }}>Ada</NavLink>
    </nav>
    <aside>{sidebar ?? <p>No sidebar on this page.</p>}</aside>
    <main>{children}</main>
  </>
);

const Home = () => <h1>Home</h1>;
const MemberSidebar = ({ params }) => <p>About {params.id}</p>;

const app = router({
  mount: '#app',
  layout: Layout,
  index: { name: 'home', view: Home },
  routes: {
    member: {
      path: '/members/:id',
      query: { tab: 'profile' },
      async data({ params, signal }) {
        const response = await fetch(`/api/members/${params.id}`, { signal });
        return { member: await response.json() };
      },
      slots: { sidebar: MemberSidebar },
      view: lazy(() => import('./member-page.jsx')),
    },
  },
});

await app.start();
```

```jsx
// member-page.jsx
export default ({ data, query }) => <h1>{data.member.name}: {query.tab}</h1>;
```

In TypeScript an arrow component takes its type on the constant, `const MemberPage: FunctionComponent<ViewContext<'member'>> = ...`, and not on its parameters. **TypeScript** below has both forms and the error the other one gives.

- **Props.** Every layout, view and slot gets `params`, `query`, `data`, `user`, `page`, `route`, `router` and `signal`. List the query keys a view reads in `query`, with their defaults, so a change to one runs the route again.
- **Data side by side.** Every route of a page starts to load at once. A route whose `data` needs its parent's waits for it, `const { team } = await parent()`, and a view reads both as `data.team` and `data.member`. Two requests in one `data` load together when it returns them as an object of promises: `data: ({ params }) => ({ member: loadMember(params.id), posts: loadPosts(params.id) })`.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Routes in their own files.** A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })` takes the route itself.
- **Browsers.** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. In an older browser every link loads a new document.
- **Unknown URLs.** A link to a URL no route matches loads a new document, and what the app held in memory is gone. A route with `path: '/*'` keeps it in the app. Have it answer not found, so that a server sends a 404 for it too: `notFound: { path: '/*', data: ({ notFound }) => notFound() }`, with the page to show in `statusViews: { notFound: NotFound }` on the router. The rest of the path is `params['*']`.
- **Params below a view.** A component under a view says whose params it reads, and takes them from the page on screen: `useRouter((r) => r.page?.params as Params<'member'> | undefined)`. `r.current` is the address, and it moves on to the next page while this page and its data are still showing.
- **Layouts.** The child view is `children`. The layout stays mounted while the views under it change, so it keeps its state, and context it provides reaches everything inside it.
- **Named slots.** A slot is a prop of the layout, `undefined` while nothing fills it. A route fills it with `slots: { sidebar: Menu }`, and the view goes to the nearest layout above it. A route below can clear it with `null`. A section with a layout of its own takes the slot, so a page inside it can't fill the root layout's `sidebar` unless the root gives that slot a default view.
- **`lazy()`** loads a view's code the first time it is needed. Always wrap the import: `lazy(() => import('./page.jsx'))`.
- **`useRouter(read)`** reads the router in any component, and renders it again only when what it read has changed.
- **`@nav-router/preact/signals`** pairs with `@preact/signals` (`npm install @preact/signals`) so signals read inside `data()`, `permission`, `title` or view props update in place.
- **Errors.** A view that throws goes to the router's `onError(error, context)`, and the layouts around it stay.
- **TypeScript** (6.0 or newer). The routes are read as you write them, with nothing generated. A component written inside `router({...})` knows its own `params`, `query` and slots. Say once which router is yours, and `href()`, `navigate()` and `isActive()` take only the names that exist, with the right params. A component in its own file asks for its props by its route's name:

```tsx
declare module 'nav-router' {
  interface Register { router: typeof app }
}

export default function MemberPage({ params, data, query }: ViewContext<'member'>) { ... }
function TeamLayout({ children, sidebar }: LayoutContext<'team'>) { ... }   // a prop for each slot the route lists
```

  Written as an arrow, a component takes its type on the constant, and a layout takes a function type in place of `FunctionComponent`:

```tsx
export const MemberPage: FunctionComponent<ViewContext<'member'>> = ({ params, data, query }) => { ... };
const TeamLayout: (props: LayoutContext<'team'>) => ComponentChildren = ({ children, sidebar }) => { ... };
```

  With the type on the arrow's own parameters, `({ params }: ViewContext<'member'>) => ...`, TypeScript needs the app's type to check them while the app's type still needs the component. It reports that `'app' implicitly has type 'any'`, and that types in the package's `register.d.ts` circularly reference themselves. `FunctionComponent<LayoutContext<'team'>>` on a layout does the same.

  `data` is typed from what the route's `data` function returns, with nothing to add. One case is loose: a component written inside `router({...})`, beside a `data` function that takes its argument as it comes (`data: ({ params }) => ...`), reads that data as `any`. Give the component a function of its own, as above, and its `data` is typed.

  A guard or a redirect written inside `router({...})` reads the user and the router from its argument: `permission: ({ user }) => user?.role === 'admin'`, `redirect: ({ router }) => router.href('home')`. Reading `app` itself there, `() => app.user`, asks TypeScript for the app's type while it is still working it out, and it answers that `app` implicitly has type `any`.

## Inside an app with its own Preact root

`<RouterView router={app} />` shows the router's pages inside your tree (from `@nav-router/preact` or `@nav-router/preact/signals`). Take `mount` and the call to `start()` out of `app.jsx`, export `app` from it, and render:

```jsx
// main.jsx
import { render } from 'preact';
import { RouterView } from '@nav-router/preact';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { ThemeProvider } from './theme.jsx';

render(
  <ThemeProvider>
    <Header />
    <RouterView router={app} />
  </ThemeProvider>,
  document.getElementById('app'),
);
```

- **Starting and stopping.** It starts the router when it mounts and stops it when it is removed. Create the router outside your components.
- **Another shell.** When your app puts the same router in another `<RouterView>`, the router starts again there, and its data loads again.
- **Context** from your providers reaches every layout, slot and page, and the loading, error and not-found views of a first visit too.
- **Components beside it**, like `Header`, can use `href()`, `navigate()` and `useRouter()`. `router.page` is `null` until the first page is ready.
- **Tests.** `render(<RouterView router={app} />)` from `@testing-library/preact` works in a real browser, such as Vitest's browser mode. jsdom has no Navigation API.

## Rendering on a server

Install `preact-render-to-string` on the server (`npm install preact-render-to-string`), and put the router in a function that both sides import, since every request needs a new one:

```jsx
// app.jsx
import { createRouter } from '@nav-router/preact';

export const createAppRouter = () => createRouter({ mount: '#app', layout: Layout, index, routes });
```

`renderPage()` (from `@nav-router/preact/server`, or `@nav-router/preact/signals/server`) answers with the HTML and the data the page was made from:

```js
// server.js
import { createServer } from 'node:http';
import { renderPage } from '@nav-router/preact/server';
import { createAppRouter } from './app.jsx';

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

createServer(async (request, response) => {
  const { status, location, title, html, data } = await renderPage(request.url, createAppRouter);
  if (location) {
    response.writeHead(status, { location }).end();
    return;
  }
  const json = JSON.stringify(data).replaceAll('<', '\\u003c');
  response.writeHead(status, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<!doctype html>
<title>${escape(title)}</title>
<div id="app">${html}</div>
<script type="application/json" id="data">${json}</script>
<script type="module" src="/client.js"></script>`);
}).listen(3000);
```

In the browser, `hydrate()` (from `@nav-router/preact/hydrate`, or `@nav-router/preact/signals/hydrate`) takes the place of `start()`. It keeps the HTML and doesn't load the data again:

```js
// client.js
import { hydrate } from '@nav-router/preact/hydrate';
import { createAppRouter } from './app.jsx';

const data = JSON.parse(document.querySelector('#data').textContent);
await hydrate(createAppRouter(), { data });
```

- **Inside an app of your own.** Leave `mount` out of the router, pass `{ shell: (app) => <Shell app={app} /> }` to `renderPage()`, and in the browser call `await hydrate(app, { data, mount: false })` before `preact.hydrate(<Shell app={app} />, document.getElementById('app'))`. Put `<RouterView router={app} />` in an element of its own, such as `<main><RouterView router={app} /></main>`, when your shell renders elements after it: Preact matches hydrated siblings by tag name, so an element after an unwrapped `RouterView` could otherwise keep attributes from a server page that a guard replaced.
- **Code splitting and data.** `renderPage()` renders in one pass with `renderToString`, where a component that suspends is an error. Load a page's code with the route's `lazy()` and its data with `data()`.
- **Private content needs a guard.** Somebody can be signed in on the server and signed out when the browser takes over. A page with a `permission` or a `redirect` is replaced then. What only a signed-in person may see belongs on a page with a guard.
- **Data goes through JSON.** A `Date` that `data()` returns is a string in the browser.
- **Hooks and signals.** `onCreated`, `onUpdated`, `onDestroyed` and `onRender` wait for the browser, as `useEffect` and `useLayoutEffect` do in Preact. With `@nav-router/preact/signals`, a signal read in `data()` isn't watched on the page the server sent, and is once that route loads in the browser.
