---
title: Guards and redirects
lede: This guide covers how to redirect routes before they commit, protect pages with permissions, and guard unsaved edits.
updated: 2026-12-25
---

## Redirecting routes

Add `redirect` to a route when an old path has moved or a section URL should land on a default child tab. Pass a route name, path, or function:

```js for="core" label="routes.js"
import { href } from 'nav-router';
import { MembersView, ProfileView } from './views.js';

export const routes = [
  // Send '/settings' to its default child tab
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfileView },

  // Forward matching :params automatically to the target route
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersView },

  // Pick a destination dynamically
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

```jsx for="react" label="routes.jsx"
import { href } from '@nav-router/react';
import { MembersPage, ProfilePage } from './pages.jsx';

export const routes = [
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfilePage },
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersPage },
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

```jsx for="preact" label="routes.jsx"
import { href } from '@nav-router/preact';
import { MembersPage, ProfilePage } from './pages.jsx';

export const routes = [
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfilePage },
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersPage },
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

```jsx for="solid" label="routes.jsx"
import { href } from '@nav-router/solid';
import { MembersPage, ProfilePage } from './pages.jsx';

export const routes = [
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfilePage },
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersPage },
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

```js for="vue" label="routes.js"
import { href } from '@nav-router/vue';
import MembersPage from './MembersPage.vue';
import ProfilePage from './ProfilePage.vue';

export const routes = [
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfilePage },
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersPage },
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

```js for="svelte" label="routes.js"
import { href } from '@nav-router/svelte';
import MembersPage from './MembersPage.svelte';
import ProfilePage from './ProfilePage.svelte';

export const routes = [
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfilePage },
  { path: '/org/:org', redirect: 'team-members' },
  { name: 'team-members', path: '/teams/:org/members', view: MembersPage },
  {
    path: '/dashboard',
    redirect: ({ user }) =>
      user?.defaultOrg ? href('team-members', { org: user.defaultOrg }) : '/onboarding',
  },
];
```

- **Resolves before commit** — redirects run before the browser commits the URL on link clicks and programmatic navigations, keeping intermediate URLs out of session history
- **Conditional redirects** — returning `null` or `undefined` from a function lets navigation enter the route normally
- **Forwards matching parameters** — redirecting to a named route carries over shared `:params` automatically; call [`href()`](/api/router/#href) when adding query keys or renaming parameters
- **Preserves full addresses** — functions receive the full request `url` including `base`, search parameters, and `#hash`
- **Follows chains** — redirects can chain through up to five hops before settling on a final route

## Resolving the current user

Guards, loaders, and views read the active session from `router.user`. Pass an initial user value at startup, or configure `identity` to resolve it before guards run:

```js title="app.js"
import { createRouter } from 'nav-router';

const session = fetch('/api/session').then((res) => (res.ok ? res.json() : null));

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  identity: () => session,
  routes,
});
```

The router resolves `identity` on initial load, when the route or its path parameters change, and on a manual [reload](/api/router/#reload). Query-only filter updates reuse the current user while still running route guards.

When someone signs in or signs out, assign `app.user` directly. Changing that property automatically re-evaluates active guards and reloads the current route across every framework package without calling `reload()`:

```js
async function signOut() {
  await fetch('/api/signout', { method: 'POST' });
  app.user = null;
}
```

If sign-in or sign-out should move to another page immediately, call [`navigate()`](/api/router/#navigate) right after updating the user:

```js
app.user = signedInUser;
app.navigate(app.current?.query.returnTo ?? 'home');
```

## Protecting routes

Add `permission` to any route or section to restrict access. Placing a guard on a section protects every child route beneath it and runs before any loader in that branch:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import {
  BillingView,
  ForbiddenView,
  GeneralView,
  SettingsLayout,
  SignInView,
} from './views.js';

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

```jsx for="react" label="React"
// routes.jsx
import { createRouter } from '@nav-router/react';
import { BillingView, GeneralView, SettingsLayout, SignInView } from './views.jsx';

function ForbiddenView({ user }) {
  return (
    <>
      <h1>Access denied</h1>
      <p>{user.name} does not have billing permissions.</p>
    </>
  );
}

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter } from '@nav-router/preact';
import { BillingView, GeneralView, SettingsLayout, SignInView } from './views.jsx';

function ForbiddenView({ user }) {
  return (
    <>
      <h1>Access denied</h1>
      <p>{user.name} does not have billing permissions.</p>
    </>
  );
}

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter } from '@nav-router/solid';
import { BillingView, GeneralView, SettingsLayout, SignInView } from './views.jsx';

function ForbiddenView(props) {
  return (
    <>
      <h1>Access denied</h1>
      <p>{props.user.name} does not have billing permissions.</p>
    </>
  );
}

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import BillingView from './BillingView.vue';
import ForbiddenView from './ForbiddenView.vue';
import GeneralView from './GeneralView.vue';
import SettingsLayout from './SettingsLayout.vue';
import SignInView from './SignInView.vue';

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import BillingView from './BillingView.svelte';
import ForbiddenView from './ForbiddenView.svelte';
import GeneralView from './GeneralView.svelte';
import SettingsLayout from './SettingsLayout.svelte';
import SignInView from './SignInView.svelte';

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  statusViews: { forbidden: ForbiddenView },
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

When a `permission` function returns a falsy value, the router responds based on session state:

- **Signed out with `signInRoute` configured** — redirects before commit to `signInRoute` with `?returnTo=` carrying the requested path, query, and hash
- **Signed in without permission** — keeps the requested URL, renders loaded parent layouts above the refusing route, and shows the nearest `statusViews.forbidden` view

:::note[Safe return addresses]
The router restricts `query.returnTo` to same-origin paths starting with `/`, so navigating to it after sign-in never redirects to an external domain.
:::

## Hiding unauthorized links

Route guards block direct visits, while [`canAccess()`](/api/can-access/) lets navigation menus hide links the current user cannot open:

```js
import { canAccess, href } from 'nav-router';

if (canAccess('billing', { org: 'acme' })) {
  const billingUrl = href('billing', { org: 'acme' });
}
```

Calling `canAccess()` checks every ancestor guard down to the target route. Keep menu permission checks synchronous so it returns a boolean immediately rather than a promise.

Try switching roles and testing sign-in redirects in the [Guards and sign-in example](/examples/guards/).

## Confirming before leaving

To protect unsaved form edits from accidental clicks, Back navigation, or tab close, import `confirmLeave` from [`@nav-router/plugins/confirm-leave`](/plugins/confirm-leave/):

```js
import { confirmLeave } from '@nav-router/plugins/confirm-leave';

const stop = confirmLeave(() => (hasUnsavedChanges() ? 'Discard unsaved changes?' : true));
```

Return a prompt string to ask for confirmation, `true` to allow leaving, or call the returned cleanup function once changes are saved.
