---
title: Reactive state
lede: Track Solid signals inside route hooks and read live router state in JSX.
updated: 2026-12-25
---

## Signals inside route hooks

[SolidRouter](/api/solid/#solidrouter) extends [ReactiveRouter](/api/reactive-router/) and runs route hooks inside Solid computations. Reading a Solid signal or store inside a loader, guard, or title function subscribes that hook to updates:

```jsx title="routes.jsx"
import { createRouter } from '@nav-router/solid';
import { createSignal, For } from 'solid-js';

const [showArchived, setShowArchived] = createSignal(false);

export const router = createRouter({
  mount: '#app',
  routes: {
    issues: {
      path: '/projects/:org/issues',
      async data({ params, signal }) {
        const archived = showArchived();
        const res = await fetch(`/api/orgs/${params.org}/issues?archived=${archived}`, { signal });
        return { issues: await res.json() };
      },
      title: ({ data }) => `${data.issues.length} issues`,
      view: (props) => (
        <section>
          <label>
            <input
              type="checkbox"
              checked={showArchived()}
              onChange={(e) => setShowArchived(e.currentTarget.checked)}
            />
            Include archived
          </label>
          <ul>
            <For each={props.data.issues}>{(issue) => <li>{issue.title}</li>}</For>
          </ul>
        </section>
      ),
    },
  },
});
```

Toggling the checkbox re-runs the loader in place without resetting scroll or focus, updating the rendered list and page title once resolved:

- **`data`:** updates changed keys, or renders `statusViews.notFound` when returning `notFound()`.
- **`permission`:** re-checks access and redirects to `signInRoute` or renders the forbidden view when revoked.
- **`redirect`:** replaces the current URL when a matched redirect target changes.
- **`title`:** updates `page.title` and `document.title`.

:::tip[Read signals before awaiting]
Solid tracks reactive reads synchronously up to the first `await`. Read signals at the top of an async hook before awaiting network requests.
:::

## Reading router state in JSX

Router state fields are signal-backed. Render [`<NavLink>`](/api/solid/#navlink) for menu links, or call [isActive()](/api/is-active/) and read `router.pending` directly in JSX:

```jsx title="TopBar.jsx"
import { back, NavLink } from '@nav-router/solid';
import { Show } from 'solid-js';
import { router } from './routes.jsx';

export function TopBar() {
  return (
    <header>
      <button type="button" disabled={!router.canGoBack} onClick={() => back()}>
        Back
      </button>
      <nav>
        <NavLink to="team" args={{ org: 'acme' }}>Acme</NavLink>
        <NavLink to="issues" args={{ org: 'acme' }}>Issues</NavLink>
      </nav>
      <Show when={router.pending?.loading}>
        <span class="badge">Loading…</span>
      </Show>
    </header>
  );
}
```

Because `router.current` updates on every navigation including query filters, wrap single field reads in a memo when an effect only cares about one property:

```js
const pathname = createMemo(() => router.current?.pathname);
```

## Updating the current user

Assigning `router.user` writes to a Solid signal, waking active [guards](/guides/guards/), loaders, and views that read the user:

```jsx title="auth.jsx"
import { createRouter } from '@nav-router/solid';
import { BillingPage, SignInPage } from './pages.jsx';

export const router = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  routes: {
    'sign-in': { path: '/sign-in', view: SignInPage },
    billing: {
      path: '/teams/:org/billing',
      permission: ({ user }) => user?.role === 'admin',
      view: BillingPage,
    },
  },
});

export function signInAs(currentUser) {
  router.user = currentUser;
}

export function signOut() {
  router.user = null;
}
```

Signing out on a protected page re-runs permission checks in place and redirects to your sign-in route. When auth state already lives in a Solid signal, pass a getter to `identity`.
