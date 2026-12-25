---
title: Reactive state
lede: This guide covers tracking Solid signals inside route hooks and reading live router state directly in JSX.
updated: 2026-12-25
---

## Signals inside route hooks

`SolidRouter` extends [`ReactiveRouter`](/api/reactive-router/) and evaluates route hooks inside Solid computations. Reading any Solid signal or store inside a loader, guard, or title function tracks it automatically:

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

Toggling the checkbox re-runs the route loader in place without resetting scroll or focus, updating the rendered list and page title once the request resolves.

Each reactive route option updates the active page when a tracked signal changes:

- **`data`:** updates only the keys whose values changed, or renders `statusViews.notFound` when returning `notFound()`.
- **`permission`:** re-checks access and redirects to `signInRoute` or shows the forbidden view when access is revoked.
- **`redirect`:** replaces the current URL when a matched route redirect target changes.
- **`title`:** updates `page.title` and the browser tab title.

:::tip[Read signals before awaiting]
Solid tracks reactive reads synchronously up to the first `await`. Read your signals at the top of an async hook before awaiting `fetch()`.
:::

## Reading router state in JSX

Live fields on the router such as `router.pending` are backed by Solid signals. Navigation helpers like [`isActive()`](/api/is-active/) read those signals too, so you can call them directly in JSX:

```jsx title="TopBar.jsx"
import { back, href, isActive, isCurrent } from '@nav-router/solid';
import { Show } from 'solid-js';
import { router } from './routes.jsx';

export function TopBar() {
  return (
    <header>
      <button type="button" disabled={!router.canGoBack} onClick={() => back()}>
        Back
      </button>
      <nav>
        <a
          href={href('team', { org: 'acme' })}
          class={{ active: isActive('team', { org: 'acme' }) }}
        >
          Acme
        </a>
        <a
          href={href('issues', { org: 'acme' })}
          aria-current={isCurrent('issues', { org: 'acme' }) ? 'page' : undefined}
        >
          Issues
        </a>
      </nav>
      <Show when={router.pending?.loading}>
        <span class="badge">Loading…</span>
      </Show>
    </header>
  );
}
```

No wrapper hook is required because Solid subscribes only the DOM attribute or conditional branch that reads each signal.

Because `router.current` updates as one signal on every navigation, query filter updates wake any effect reading it directly. Wrap single field reads in `createMemo()` when an effect only cares about the pathname:

```js
const pathname = createMemo(() => router.current?.pathname);
```

## Updating the current user

Assigning `router.user` writes to a Solid signal, waking active [guards](/guides/guards/), loaders, and views that read the current user:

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

Signing out on a protected page re-runs permission checks in place and redirects to your sign-in route automatically. When auth state already lives in a Solid signal, pass a getter function to `identity` so the router stays in sync.
