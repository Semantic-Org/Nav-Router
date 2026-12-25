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
  slots: { sidebar: null },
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

- **Props.** Every layout, view and slot gets `params`, `query`, `data`, `user`, `page`, `route`, `router` and `signal`. List the query keys a view reads in `query`, with their defaults, so a change to one runs the route again.
- **Paths.** Child routes write their full path, so any URL can be found with one search.
- **Layouts.** The child view is `children`. The layout stays mounted while the views under it change, so it keeps its state, and context it provides reaches everything inside it.
- **Named slots.** A slot is a prop of the layout, `undefined` while nothing fills it. The route with the layout lists the slot, with `null` when there is no default, and any route below can fill it or clear it with `null`. Filling a name that no route lists is an error. A name is one place on the page, so nested layouts need different names.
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

  Write such a component as a `function`, or give the constant a type (`const Page: FunctionComponent<ViewContext<'member'>> = ...`).

  `data` is typed from what the route's `data` function returns, with nothing to add. One case is loose: a component written inside `router({...})`, beside a `data` function that takes its argument as it comes (`data: ({ params }) => ...`), reads that data as `any`. Give the component a function of its own, as above, and its `data` is typed.

  A guard or a redirect written inside `router({...})` reads the user and the router from its argument: `permission: ({ user }) => user?.role === 'admin'`, `redirect: ({ router }) => router.href('home')`. Reading `app` itself there, `() => app.user`, asks TypeScript for the app's type while it is still working it out, and it answers that `app` implicitly has type `any`.
