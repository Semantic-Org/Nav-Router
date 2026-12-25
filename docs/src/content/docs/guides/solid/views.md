---
title: Views and props
lede: Update Solid views through fine-grained reactive props and named layout slots.
updated: 2026-12-25
---

## Fine-grained view props

A Solid view function runs once when its route activates and stays mounted across parameter and query changes. View `props` use per-key signal getters so only expressions reading a changed key re-run:

```jsx title="MemberPage.jsx"
import { createEffect, Show } from 'solid-js';

export function MemberPage(props) {
  createEffect(
    () => props.query.tab,
    (tab) => console.log('Active tab:', tab),
  );

  return (
    <article>
      <h1>{props.data.member.name}</h1>
      <p>Team: {props.params.org}</p>
      <Show when={props.user?.role === 'admin'}>
        <button type="button">Manage access</button>
      </Show>
    </article>
  );
}
```

Changing the query string updates `props.query.tab` in place while DOM nodes reading member data or team parameters stay untouched.

Every view, layout, slot component, and status view receives:

- **`props.params` and `props.query`:** per-key reactive proxies for URL path parameters and query values.
- **`props.data`:** merged route and ancestor data behind per-key getters.
- **`props.user` and `props.page`:** reactive getters for the active user and rendered page snapshot.
- **`props.route` and `props.signal`:** the active [`Route`](/api/route/) instance and an abort signal tied to the route lifetime.

## Avoid destructuring props

Destructuring `props` in parameters or at the top of a component reads its getters once outside a tracked scope and freezes their initial values:

```jsx
// Don't: reads props.data.post once on mount
function BrokenPost({ data }) {
  return <h1>{data.post.title}</h1>;
}

// Do: reads props.data.post inside JSX or a thunk
function Post(props) {
  const heading = () => `${props.data.post.title} · ${props.params.slug}`;
  return <h1>{heading()}</h1>;
}
```

Wrap derived reads outside JSX in a thunk or `createMemo()`.

## Layouts and named slots

A layout renders `props.children` for the active child view and a matching prop for each [named slot](/guides/layouts-and-slots/):

```jsx title="TeamLayout.jsx"
export function TeamLayout(props) {
  return (
    <div class="workspace">
      <header>
        <h2>Team {props.params.org}</h2>
      </header>
      <aside>
        {props.sidebar ?? <p>No sidebar on this page.</p>}
      </aside>
      <section>
        {props.children}
      </section>
    </div>
  );
}
```

```jsx title="routes.jsx"
import { createRouter } from '@nav-router/solid';
import { MemberPage, PrintPage, TeamSidebar } from './pages.jsx';
import { TeamLayout } from './TeamLayout.jsx';

export const router = createRouter({ mount: '#app' });

router.section({
  path: '/teams/:org',
  layout: TeamLayout,
  slots: { sidebar: TeamSidebar },
  routes: {
    member: { path: '/teams/:org/members/:id', view: MemberPage },
    print: { path: '/teams/:org/print', slots: { sidebar: null }, view: PrintPage },
  },
});
```

Unfilled slot props read as `undefined`, so nullish coalescing renders fallback markup. Visiting the print route clears the sidebar while keeping the layout mounted.

## Cleaning up on route exit

Solid disposes a view component when its route leaves the page. Register teardown logic with `onCleanup()`, or pass the route abort signal to async requests and listeners:

```jsx title="ProjectStream.jsx"
import { onCleanup, untrack } from 'solid-js';

export function ProjectStream(props) {
  const id = untrack(() => props.params.id);
  const socket = new WebSocket(`wss://example.com/projects/${id}`);
  onCleanup(() => socket.close());

  return <section>Streaming project {props.params.id}</section>;
}
```
