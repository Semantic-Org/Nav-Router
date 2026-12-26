---
title: Guards and redirects
lede: Redirect routes before commit and restrict access with permission guards.
updated: 2026-12-25
---

## Redirecting routes

Set `redirect` on a route to forward moved paths or send a section URL to a default child. Pass a route name, path, or function:

```js for="core" title="routes.js"
import { href } from 'nav-router';
import { MembersView, ProfileView } from './views.js';

export const routes = [
  // Send '/settings' to its default child tab
  { path: '/settings', redirect: 'profile' },
  { name: 'profile', path: '/settings/profile', view: ProfileView },

  // Forward matching :params to the target route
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

On link clicks and programmatic navigations, redirects resolve before the URL commits so intermediate paths never enter history. On Back and Forward, a guard redirect replaces the refused entry in place, so pressing Back again steps to the previous page rather than looping.

- **Conditional redirects** — return `null` or `undefined` to enter the route normally
- **Shared parameters** — named route targets inherit matching `:params`; call [`href()`](/api/router/#href) to rename parameters or add query keys
- **Redirect chains** — redirects follow up to five hops and preserve `base`
- **Hashes** — a route name or path takes the `#hash` along, so links into a moved page still land on their section; what a function returns is used as it is

## Resolving the current user

Guards, loaders, and views read the active session from `router.user`. Pass an initial user value or configure `identity` to resolve it before guards run:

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

The router runs `identity` on initial load, route or path parameter changes, and [`reload()`](/api/router/#reload). Query-only updates reuse the current user while still running guards.

Assign `app.user` directly on sign-in or sign-out to re-evaluate active guards in place:

```js
async function signOut() {
  await fetch('/api/signout', { method: 'POST' });
  app.user = null;
}
```

Call [`navigate()`](/api/router/#navigate) right after assigning `app.user` when sign-in should move to another route:

```js
app.user = signedInUser;
app.navigate(app.current?.query.returnTo ?? 'home');
```

## Protecting routes

Add `permission` to a route or section to control access. A section guard protects every child route beneath it and runs before any loader in that branch:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

When `permission` returns a falsy value:

- **Signed out with `signInRoute` set** — redirects to `signInRoute` with `?returnTo=` carrying the requested path, query, and hash
- **Signed in without permission** — keeps the URL, renders allowed parent layouts, and mounts the nearest `forbidden` status view

:::note[Safe return addresses]
The router restricts `query.returnTo` to same-origin paths starting with `/`, so navigating to it after sign-in never leaves your origin.
:::

## Hiding unauthorized links

Call [`canAccess()`](/api/can-access/) to check a route and its ancestor guards before rendering a menu link:

```js
import { canAccess, href } from 'nav-router';

if (canAccess('billing', { org: 'acme' })) {
  const billingUrl = href('billing', { org: 'acme' });
}
```

Keep menu guards synchronous so `canAccess()` returns a boolean rather than a promise. Try role switching in the [Guards and sign-in example](/examples/guards/).

## Confirming before leaving

Use `confirmLeave` from [`@nav-router/plugins/confirm-leave`](/plugins/confirm-leave/) to prompt before unsaved edits are lost to a link click, Back navigation, or tab close:

```js
import { confirmLeave } from '@nav-router/plugins/confirm-leave';

const stop = confirmLeave(() => (hasUnsavedChanges() ? 'Discard unsaved changes?' : true));
```

Return a prompt string to ask for confirmation, `true` to allow leaving, or call the returned cleanup function once changes are saved.
