---
title: Components and hooks
lede: "Read route data with `useView()` and connect React Context and live router state across layouts."
updated: 2026-12-25
---

## Reading the page with useView

Call [`useView()`](/api/react/#useview) with a route name to read parameters, query values, and loaded data in a page component or any nested child without threading props down:

```jsx title="MemberPage.jsx"
import { useView } from '@nav-router/react';

function RoleBadge() {
  const { data, user } = useView('member');
  return (
    <p>
      Role: {data.member.role}
      {user?.role === 'admin' && ' · Editable'}
    </p>
  );
}

export function MemberPage() {
  const { params, query, data } = useView('member');
  return (
    <article>
      <h1>{data.member.name}</h1>
      <p>@{params.userId} · Tab: {query.tab}</p>
      <RoleBadge />
    </article>
  );
}
```

Passing an enclosing section name such as `'team'` works inside every child page and slot beneath that section. While the next route loads, `useView()` continues returning data for the page on screen.

## View and layout props

Route components, layouts, named slots, and status views also receive the active route context as props:

```jsx title="NotFoundView.jsx"
export function NotFoundView({ page }) {
  return <p>Nothing matched {page.url}.</p>;
}
```

- **`children`:** the active child layout or page element inside a layout component.
- **Named slot props:** an element for each filled slot such as `sidebar`, or `undefined` when empty.
- **`page`:** the rendered page snapshot, including status, title, URL, and any thrown error.
- **`route` and `signal`:** the active [`Route`](/api/route/) instance and an abort signal that cancels when the route leaves.

## Active links with NavLink

Use [`<NavLink>`](/api/react/#navlink) for navigation menus that mark the active page or section:

```jsx title="Menu.jsx"
import { NavLink } from '@nav-router/react';

export function Menu() {
  return (
    <nav>
      <NavLink to="home">Team</NavLink>
      <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
    </nav>
  );
}
```

Exact route matches set `aria-current="page"` while active parent sections set `aria-current="true"`, so `nav a[aria-current]` styles both states.

## Saving changes and signing out

After saving a mutation, call [`invalidate()`](/api/router/#invalidate) so active loaders refresh in place without resetting scroll position:

```jsx title="MemberForm.jsx"
import { invalidate, useView } from '@nav-router/react';
import { router } from './routes.jsx';

export function MemberForm() {
  const { params, data } = useView('member');

  async function onSubmit(event) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    await fetch(`/api/people/${params.userId}`, { method: 'PATCH', body });
    invalidate('member');
  }

  async function onSignOut() {
    await fetch('/api/signout', { method: 'POST' });
    router.user = null;
  }

  return (
    <form key={params.userId} onSubmit={onSubmit}>
      <input name="name" defaultValue={data.member.name} />
      <button type="submit">Save</button>
      <button type="button" onClick={onSignOut}>Sign out</button>
    </form>
  );
}
```

Keying the form by `params.userId` mounts a fresh form for each member. See [Saving a form](/guides/saving-a-form/) for pending states and validation errors.

Assigning `router.user = null` re-runs active permission guards and redirects protected pages to `signInRoute`.

## Layouts, slots, and React Context

Child views and [named slots](/guides/layouts-and-slots/) render inside their parent layout tree within a single React root:

```jsx title="TeamLayout.jsx"
import { createContext, useContext, useState } from 'react';

const ThemeContext = createContext('light');
export const useTheme = () => useContext(ThemeContext);

export function TeamLayout({ data, sidebar, children }) {
  const [theme, setTheme] = useState('light');

  return (
    <ThemeContext.Provider value={theme}>
      <div className="workspace" data-theme={theme}>
        <header>
          <h2>{data.team.name}</h2>
          <button type="button" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            Toggle theme
          </button>
        </header>
        <aside>{sidebar ?? <p>No sidebar</p>}</aside>
        <section>{children}</section>
      </div>
    </ThemeContext.Provider>
  );
}
```

```jsx title="routes.jsx"
import { createRouter } from '@nav-router/react';
import { MemberPage } from './MemberPage.jsx';
import { PrintPage, TeamSidebar } from './team-views.jsx';
import { TeamLayout } from './TeamLayout.jsx';

export const router = createRouter({ mount: '#app' });

router.section({
  name: 'team',
  path: '/teams/:org',
  layout: TeamLayout,
  slots: { sidebar: TeamSidebar },
  async data({ params, signal }) {
    const res = await fetch(`/api/teams/${params.org}`, { signal });
    return { team: await res.json() };
  },
  routes: {
    member: {
      path: '/teams/:org/members/:userId',
      query: { tab: 'profile' },
      view: MemberPage,
    },
    print: {
      path: '/teams/:org/print',
      slots: { sidebar: null },
      view: PrintPage,
    },
  },
});
```

Context providers in a layout wrap every child view and slot, and navigating between sibling routes updates `{children}` while preserving layout state.

## Reading router state with useRouter

Subscribe components outside a page view, such as a global loading indicator, to live router state with [`useRouter()`](/api/react/#userouter):

```jsx title="LoadingBadge.jsx"
import { useRouter } from '@nav-router/react';

export function LoadingBadge() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <span className="badge">Loading…</span> : null;
}
```

The component re-renders only when the value returned by your selector changes.

:::tip[Returning flat objects]
Selectors compare plain object keys and array items one level deep with `Object.is`, so returning `{ loading, canGoBack }` skips re-renders when neither value changed.
:::

### Binding a search input to the query

Because page props wait for loaders to settle, bind controlled inputs to the pending or current URL and push updates with [`update()`](/api/update/):

```jsx title="Search.jsx"
import { update, useRouter } from '@nav-router/react';

export function Search() {
  const q = useRouter((r) => (r.pending ?? r.current)?.query.q) ?? '';
  return (
    <input
      type="search"
      value={q}
      onChange={(event) => update({ q: event.target.value || undefined })}
    />
  );
}
```

Reading `r.pending ?? r.current` reflects each keystroke immediately while route data reloads in the background.

## Per-view error isolation

Each rendered view and layout mounts inside its own error boundary:

- **Parent layouts stay mounted:** if a page throws while rendering, surrounding layouts and links remain interactive.
- **Central error reporting:** uncaught render errors forward to `router.onError` with the active route context.
- **Recovery on navigation:** clicking another link clears the failed outlet and renders the next route.
