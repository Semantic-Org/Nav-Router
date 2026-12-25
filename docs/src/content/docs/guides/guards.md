---
title: Guards and redirects
lede: This guide covers how to redirect routes before they commit and protect pages with user permissions.
updated: 2026-12-24
---

## Redirecting routes

Add `redirect` to a route when an old URL has moved or a bare section path should land on a default child page. Pass a route name or path string (or a [`Route`](/api/route/) instance), or use a function when the target depends on URL parameters or the current user:

```js title="routes.js"
import { href } from 'nav-router';

const routes = [
  // Send '/settings' to its default child tab
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfileView },

  // Forward matching :params automatically to the target route
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersView },

  // Pick a destination dynamically (sync or async)
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

- **Resolves before commit** — on link clicks and programmatic navigations, redirects run before the browser commits the URL. Intermediate URLs never enter session history, so Back skips straight past them.
- **Conditional redirects** — when a `redirect` function returns `null` or `undefined`, the router continues into the route normally instead of redirecting.
- **Carries matching `:params`** — redirecting to a named route forwards any path parameters declared on both routes (such as `:org` above). Call [`href()`](/api/router/#href) when you also need to build query parameters or rename keys.
- **Knows the whole address** — a `redirect` or `permission` function is given `url`, so an old address can keep its query and `#hash`: ``redirect: ({ url }) => `/docs${new URL(url).search}${new URL(url).hash}` ``. With a [`base`](/api/router/#settings), the path in `url` includes it.
- **Follows chains** — a redirect may point to another redirecting route (up to 5 hops) before settling on the final destination.

## Resolving the current user

Route guards and `data` functions read the active user from `router.user` and pass it on to your views. Set `user` when you already have the session synchronously at startup, or pass `identity` to resolve it before guards run:

```js title="app.js"
import { router } from 'nav-router';

const session = fetch('/api/session').then((res) => (res.ok ? res.json() : null));

const app = router({
  mount: '#app',
  signInRoute: 'sign-in',
  identity: () => session,
  routes,
});
```

`identity` is called when the page or one of its `:params` changes, and on [`reload()`](/api/router/#reload). A change to the query alone, such as a filter written with [`update()`](/api/update/), keeps the user it has, while `redirect` and `permission` still run. Return a value you have kept, as `session` is here, and not a new request. Call `reload()` when the user may have changed.

After somebody signs in or out, assign `app.user`. It stands until `identity` answers with another user than it did before, so a kept `session` doesn't sign them in again:

```js
const signOut = async () => {
  await fetch('/api/signout', { method: 'POST' });
  app.user = null;
};
```

If they should go somewhere else as well, navigate right after:

```js
// After sign-in succeeds:
app.user = signedInUser;
app.navigate(app.current?.query.returnTo ?? 'home');

// After sign-out:
app.user = null;
app.navigate('sign-in');
```

The page the user signed out of stays on screen until the next page is ready.

:::for[core react preact]
Without a `navigate()`, assigning another user loads the page on screen again for them, as [`reload()`](/api/router/#reload) does. Its guards run, so a page they may not see gives way to the sign-in page or to `statusViews.forbidden`. An equal user changes nothing. To fetch the user as the app starts, use `identity`: a user your `data` assigns loads the page a second time.
:::

:::for[solid vue svelte preact]
In the Solid, Vue, and Svelte packages, and in Preact with signals, `app.user` is reactive. Setting `app.user = null` re-runs active `permission` guards on the current page immediately, redirecting or showing `statusViews.forbidden` in place.
:::

## Protecting routes with `permission`

Add `permission` to any route or `section` to control access. Putting `permission` on a section protects every child route inside it and runs before any `data` loader in that branch:

```js for="core" label="routes.js"
import { router } from 'nav-router';

const app = router({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: {
    forbidden: ({ user }) => `
      <h1>Access denied</h1>
      <p>${user.name} does not have billing permissions.</p>
    `,
  },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: SignInView },
    {
      path: '/teams/:org/settings',
      permission: ({ user }) => Boolean(user),
      layout: SettingsLayout,
      routes: [
        { name: 'general', path: '/teams/:org/settings/general', view: GeneralView },
        {
          name: 'billing',
          path: '/teams/:org/settings/billing',
          permission: ({ user }) => user?.role === 'admin',
          view: BillingView,
        },
      ],
    },
  ],
});
```

```jsx for="react" label="routes.jsx"
import { router } from '@nav-router/react';

function Forbidden({ user }) {
  return (
    <>
      <h1>Access denied</h1>
      <p>{user.name} does not have billing permissions.</p>
    </>
  );
}

const app = router({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: Forbidden },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: SignInView },
    {
      path: '/teams/:org/settings',
      permission: ({ user }) => Boolean(user),
      layout: SettingsLayout,
      routes: [
        { name: 'general', path: '/teams/:org/settings/general', view: GeneralView },
        {
          name: 'billing',
          path: '/teams/:org/settings/billing',
          permission: ({ user }) => user?.role === 'admin',
          view: BillingView,
        },
      ],
    },
  ],
});
```

```tsx for="solid" label="routes.tsx"
import { router } from '@nav-router/solid';

function Forbidden(props) {
  return (
    <>
      <h1>Access denied</h1>
      <p>{props.user.name} does not have billing permissions.</p>
    </>
  );
}

const app = router({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: Forbidden },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: SignInView },
    {
      path: '/teams/:org/settings',
      permission: ({ user }) => Boolean(user),
      layout: SettingsLayout,
      routes: [
        { name: 'general', path: '/teams/:org/settings/general', view: GeneralView },
        {
          name: 'billing',
          path: '/teams/:org/settings/billing',
          permission: ({ user }) => user?.role === 'admin',
          view: BillingView,
        },
      ],
    },
  ],
});
```

Inside `router({ ... })`, a guard or a redirect reads the user and the router from its argument, as these do. In TypeScript, reading `app` there is an error, because `app` is still being typed.

When a `permission` check returns a falsy value, the outcome depends on whether the user is signed in:

- **Signed out (`!router.user`) with `signInRoute` set** — redirects before commit to `signInRoute` with `?returnTo=` carrying the requested URL (such as `/sign-in?returnTo=%2Fbilling`).
- **Signed in without access** — stays on the requested URL, renders any parent layouts above the refusing route, and shows the nearest `statusViews.forbidden` (or redirects to `signInRoute` if no `forbidden` view is defined).

:::note
`query.returnTo` is automatically restricted to same-origin paths starting with `'/'`, so passing `query.returnTo` to `navigate()` after sign-in cannot redirect to an external site.
:::

## Hiding unauthorized links with `canAccess()`

Guarding a route blocks direct URL visits, while [`canAccess()`](/api/can-access/) lets your UI hide navigation links or buttons the current user cannot open:

```js
import { canAccess, href } from 'nav-router';

if (canAccess('billing', { org: 'acme' })) {
  // Show link to href('billing', { org: 'acme' })
}
```

`canAccess()` checks `permission` on the target route and every ancestor section above it:

- **Synchronous guards** return a `boolean` immediately, so you can call `canAccess()` directly inside templates and JSX conditionals.
- **Async guards** return a `Promise<boolean>` when any `permission` function in the chain returns a promise. A promise is truthy, so an `if` takes it for a yes. Await it, or keep the guards behind menu links synchronous.

Try switching roles and testing `returnTo` redirects in the live [Guards and sign-in example](/examples/guards/).
