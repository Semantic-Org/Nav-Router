# @nav-router/react

React integration for [`nav-router`](https://www.npmjs.com/package/nav-router), for React 18 and 19. Layouts and views are plain React components, and links are plain `<a href>`.

```sh
npm install nav-router @nav-router/react react react-dom
```

```jsx
// app.jsx
import { href, lazy, NavLink, router } from '@nav-router/react';

const Layout = ({ children, sidebar }) => (
  <>
    <nav>
      <NavLink to='home'>Home</NavLink>
      <NavLink to='member' args={{ id: 'ada' }}>Ada</NavLink>
    </nav>
    <aside>{sidebar ?? <p>No sidebar on this page.</p>}</aside>
    <main>{children}</main>
  </>
);

const Home = () => <a href={href('member', { id: 'ada' })}>See Ada</a>;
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

In TypeScript a page written as an arrow asks for the same with a hook, `const { params, data } = useView('member')`, and needs no type of its own. **TypeScript** below has the form with props too.

- **Props.** Every view, layout and slot gets `params`, `query`, `data`, `user`, `page`, `route` and `router`. List the query keys a view reads in `query`, with their defaults, so a change to one re-runs `data` and updates the view.
- **Data side by side.** Every route of a page starts to load at once. A route whose `data` needs its parent's waits for it, `const { team } = await parent()`, and a view reads both as `data.team` and `data.member`. Two requests in one `data` load together when it returns them as an object of promises: `data: ({ params }) => ({ member: loadMember(params.id), posts: loadPosts(params.id) })`.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Routes in their own files.** A section can be added after the router is made: `export const team = app.section({ path: '/team/:org', layout: TeamLayout })`, then `team.route({ name: 'member', path: '/team/:org/members/:id', view: Member })`, each in a file beside its views. `href(member, { org: 'acme', id: 'ada' })`, `<NavLink to={member}>` and `useView(member)` take the route itself. In a layout that links to its own pages, load the page's file first or link by name.
- **Browsers.** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. For older browsers add `@nav-router/polyfill`, which only browsers without `window.navigation` download (and `@nav-router/polyfill/sync` for `jsdom` tests); without it every link loads a new document there.
- **Unknown URLs.** A link to a URL no route matches loads a new document, and what the app held in memory is gone. A route with `path: '/*'` keeps it in the app. Have it answer not found, so that a server sends a 404 for it too: `notFound: { path: '/*', data: ({ notFound }) => notFound() }`, with the page to show in `statusViews: { notFound: NotFound }` on the router. The rest of the path is `params['*']`.
- **Links.** A link is an `<a>` with `href()`. In a menu, `<NavLink to='member' args={{ id: 'ada' }}>` is one that has `aria-current="page"` on its page, and `aria-current="true"` on a page inside its section. `a[aria-current]` styles both.
- **Params below a view.** A component anywhere under a view gets what the view was given: `const { params, data } = useView('member')`. A section's name works too, on every page inside it. While the next page loads, it goes on saying what this one is. With `useRouter`, `r.current` is the address, which moves on first.
- **Layouts.** The child route's view is `children`. The layout stays mounted while the views inside it change, so it keeps its state, and context it provides reaches everything inside it. It renders once at each navigation, with the props of the page on screen.
- **Named slots.** A slot is a prop of the layout, `undefined` while nothing fills it. A route fills it with `slots: { sidebar: Menu }`, and the view goes to the nearest layout above it. A route below can clear it with `null`. A section with a layout of its own takes the slot, so a page inside it can't fill the root layout's `sidebar` unless the root names that slot, with a default view or `null`.
- **`lazy()`** loads a view's code the first time it is needed. Always wrap the import: `lazy(() => import('./member-page.jsx'))`.
- **`useRouter(read)`** reads the router in any component, and renders it again only when what it read has changed.
- **A search field.** Bind it to the address the router is on its way to, and write it with `update()`. The `query` prop waits for `data`, and React would put the old text back between two letters:

```jsx
import { update, useRouter } from '@nav-router/react';

function Search() {
  const q = useRouter((r) => (r.pending ?? r.current)?.query.q) ?? '';
  return <input type="search" value={q} onChange={(event) => update({ q: event.target.value || undefined })} />;
}
```

- **Saving a form.** A route has no form action. Save with your own `fetch()` in the submit handler, then `await invalidate()`. It runs `data` again for that route and the pages inside it while the page stays up, goes on once the new data is on screen, and never throws:

```jsx
import { invalidate } from '@nav-router/react';

async function onSubmit(event) {
  event.preventDefault();
  setSaving(true);
  const errors = await saveMember(member.id, new FormData(event.currentTarget));
  setErrors(errors);
  if (!errors) {
    await invalidate('people');
  }
  setSaving(false);
}
```

  In a `<dialog>`, close it after the `await`: the list behind it is already new. [Saving a form](https://navrouter.dev/guides/saving-a-form/) has the whole component.

- **Errors.** A view that throws goes to the router's `onError(error, context)`, and the layout around it stays.
- **Suspense.** A view that suspends keeps the view before it on screen until it is ready. React 18 can't wait like that and reports an error, so there put a `<Suspense>` around `{children}` in the layout.
- **TypeScript** (5.9 or newer). The routes are read as you write them, with nothing generated. A component written inside `router({...})` knows its own `params`, `query` and slots. Say once which router is yours, and `href()`, `navigate()` and `isActive()` take only the names that exist, with the right params. A component in its own file asks for what it reads by its route's name:

```tsx
declare module 'nav-router' {
  interface Register { router: typeof app }
}

export const MemberPage = () => {
  const { params, data, query } = useView('member');
  ...
};

const TeamLayout = ({ children, sidebar }: { children?: ReactNode; sidebar?: ReactNode }) => {
  const { data } = useView('team');
  ...
};
```

  To take them as props instead, write a function, `function MemberPage({ params, data }: ViewContext<'member'>)`, or put the type on the constant:

```tsx
export const MemberPage: FC<ViewContext<'member'>> = ({ params, data, query }) => { ... };
const TeamLayout: FC<LayoutContext<'team'>> = ({ children, sidebar }) => { ... };
```

  With the type on the arrow's own parameters, `({ params }: ViewContext<'member'>) => ...`, TypeScript needs the app's type to check them while the app's type still needs the component. It reports that `'app' implicitly has type 'any'`, and that types in the package's `register.d.ts` circularly reference themselves.

  `data` is typed from what the route's `data` function returns, with nothing to add. One case is loose: a component written inside `router({...})`, beside a `data` function that takes its argument as it comes (`data: ({ params }) => ...`), reads that data as `any`. Give the component a function of its own, as above, and its `data` is typed.

  A guard or a redirect written inside `router({...})` reads the user and the router from its argument: `permission: ({ user }) => user?.role === 'admin'`, `redirect: ({ router }) => router.href('home')`. Reading `app` itself there, `() => app.user`, asks TypeScript for the app's type while it is still working it out, and it answers that `app` implicitly has type `any`.

  A link component of your own takes `LinkTo` as the type of its `to` and `args`, as `NavLink` does. They are checked together against your routes, so a name that isn't a route, or `to='member'` with no `id`, is an error where the link is written. A component generic over the name, `MyLink<To extends RouteName>`, can't hand its `args` on to `href()`, and TypeScript refuses it with TS2345.

## Inside an app with its own React root

`<RouterView router={app} />` shows the router's pages inside your tree. Take the call to `start()` out of `app.jsx`, export `app` from it, and render:

```jsx
// main.jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterView } from '@nav-router/react';
import { app } from './app.jsx';
import { Header } from './header.jsx';
import { ThemeProvider } from './theme.jsx';

createRoot(document.getElementById('app')).render(
  <StrictMode>
    <ThemeProvider>
      <Header />
      <RouterView router={app} />
    </ThemeProvider>
  </StrictMode>,
);
```

- **Starting and stopping.** It starts the router when it mounts and stops it when it is removed. Create the router outside your components.
- **Another shell.** When your app puts the same router in another `<RouterView>`, as one with a shell for phones does, the page moves there. Nothing loads again and the scroll stays, and what a component keeps for itself starts anew.
- **Context** from your providers reaches every layout, slot and page, and the loading, error and not-found views of a first visit too.
- **Components beside it**, like `Header`, can use `href()`, `navigate()` and `useRouter()`. `router.page` is `null` until the first page is ready.
- **Suspense.** A page that suspends shows the nearest `<Suspense>` in your app. With none, React 19 holds back your whole app until the page is ready, so put one around `{children}` in the layout.
- **Tests.** `render(<RouterView router={app} />)` from React Testing Library works in a real browser, such as Vitest's browser mode. jsdom has no Navigation API.

## Server rendering

Make the router in a function, since each request needs one of its own:

```jsx
// app.jsx
export const createApp = (options) => router({ mount: '#app', layout: Layout, routes: { ... }, ...options });
```

```jsx
// server.jsx
import { renderPage } from '@nav-router/react/server';
import { createApp } from './app.jsx';

export const handle = async (request) => {
  const page = await renderPage(request.url, () => createApp({ identity: () => readSession(request) }));
  if (page.location) {
    return new Response(null, { status: page.status, headers: { location: page.location } });
  }
  // a `<` in somebody's text would end the tag it is in
  const data = JSON.stringify(page.data).replaceAll('<', '\\u003c');
  const html = `<!doctype html>
    <title>${page.title.replaceAll('<', '&lt;')}</title>
    <div id="app">${page.html}</div>
    <script type="application/json" id="data">${data}</script>
    <script type="module" src="/client.js"></script>`;
  return new Response(html, { status: page.status, headers: { 'content-type': 'text/html; charset=utf-8' } });
};
```

```jsx
// client.jsx
import { hydrate } from '@nav-router/react/hydrate';
import { createApp } from './app.jsx';

const app = createApp({ identity: () => fetch('/api/me').then((response) => response.json()) });
await hydrate(app, { data: JSON.parse(document.getElementById('data').textContent) });
```

With a `<RouterView>`, give both sides the app around it, as `shell`. The browser mounts it at the router's `mount`, so keep that setting, and `app.stop()` unmounts it:

```jsx
// server.jsx
const page = await renderPage(request.url, createApp, { shell: (app) => <App router={app} /> });

// client.jsx
await hydrate(app, { data, shell: (app) => <App router={app} /> });
```

- **Status.** `page.status` is 200, 302 with a `location`, 403, 404 or 500, from your guards, `notFound()` and what fails. The not-found, forbidden and error views are in `page.html`.
- **Data.** The `data` functions of the page the server sent don't run again in the browser. What they return is sent as JSON, so a `Date` arrives as a string.
- **Private pages need a guard.** The browser takes a page over as the server drew it. When a guard answers differently there, because a session has ended, the server's page is cleared and the browser's own is drawn.
- **"Hydration failed"**, React's error #418 in production, is a mismatch in your views. A page that is another one in the browser, as after a session has ended, is drawn anew and not reported.
- **React's root options**, `onRecoverableError`, `onCaughtError`, `onUncaughtError` and `identifierPrefix`, go to `hydrate()` beside `data`. Give `renderPage()` the same `identifierPrefix`.
- **Suspense.** The page is rendered in one piece with `renderToString`. A component that suspends inside a `<Suspense>` sends the fallback, and the rest renders in the browser. With no `<Suspense>` it is an error. A view that throws under one is a 500 with its error view. Only a `<Suspense>` inside the view itself keeps its fallback and the 200.
- **Behind a proxy** `request.url` can have another host than the one people see. `page.url` in your views is the URL you pass.
