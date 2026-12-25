---
title: Components and hooks
lede: This guide covers reading route data with `useView()`, active links, nested layouts with React Context, and live subscriptions.
updated: 2026-12-25
---

## Reading the page with useView

Call [`useView()`](/api/react/#useview) with a route name to read `{ params, query, data }` in a page component or any nested child component without passing props down:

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

Passing a parent section name such as `useView('team')` works inside every child page and slot beneath that section. While the next route loads, `useView()` continues returning the data for the page currently on screen.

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
- **`route` and `signal`:** the active [`Route`](/api/route/) object and an abort signal that cancels when the route leaves.

## Active links with NavLink

Use [`<NavLink>`](/api/react/#navlink) for navigation menus that highlight the current page or section:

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

An exact route match sets `aria-current="page"`, while an active parent section sets `aria-current="true"` so one CSS selector styles both states.

## Saving changes and signing out

After saving a form mutation, call [`invalidate()`](/api/router/#invalidate) so active loaders fetch fresh data in place without resetting scroll position:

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

Keying the form by `params.userId` mounts a fresh form for each member so unsaved input never carries over. See [Saving a form](/guides/saving-a-form/) for pending button state and server validation errors.

Assigning `router.user = null` on sign-out re-runs permission guards on the active page and redirects protected routes to your sign-in page.

## Layouts, slots, and React Context

`@nav-router/react` mounts one React root and renders child views and [named slots](/guides/layouts-and-slots/) inside their parent layout tree:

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

Providers in a layout wrap every child view and named slot, so nested components can call `useTheme()` directly. Navigating between sibling pages updates `{children}` while the layout keeps its local state.

## Reading router state with useRouter

Components outside a page view, such as a global loading bar in your header, can subscribe to live router state with [`useRouter()`](/api/react/#userouter):

```jsx title="LoadingBadge.jsx"
import { useRouter } from '@nav-router/react';

export function LoadingBadge() {
  const loading = useRouter((r) => Boolean(r.pending?.loading));
  return loading ? <span className="badge">Loading…</span> : null;
}
```

Pass a selector function that reads what the component needs from the router. The component re-renders only when the returned value changes.

:::tip[Returning flat objects]
Selectors compare plain object keys and array items one level deep with `Object.is`, so returning `{ loading, canGoBack }` skips re-renders when neither field changed.
:::

### Binding a search input to the query

Controlled React inputs reset to their bound value after every keystroke. Because page props wait for loaders to settle, bind search inputs to the pending or current URL and write changes with [`update()`](/api/update/):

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

Reading `r.pending ?? r.current` reflects every keystroke immediately while route data reloads in the background.

## Per-view error isolation

`@nav-router/react` wraps each rendered view and layout in its own error boundary so a failing page does not unmount your whole app:

- **Parent layouts stay mounted:** if a page throws while rendering, surrounding layouts and navigation links stay interactive.
- **Central error reporting:** uncaught render errors forward to `router.onError` alongside the active route context.
- **Automatic recovery:** clicking another link clears the failed outlet and renders the next route without reloading the browser.
