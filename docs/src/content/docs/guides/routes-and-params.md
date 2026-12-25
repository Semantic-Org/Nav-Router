---
title: Routes and params
lede: This guide covers how to match URL patterns across nested sections and coerce path or query parameters.
updated: 2026-12-25
---

## Path patterns

Map clean URLs to pages in your app using static paths, named parameters, optional segments, or a trailing catch-all:

```js for="core" label="Vanilla JS"
// routes.js
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.js';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="react" label="React"
// routes.jsx
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="preact" label="Preact"
// routes.jsx
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="solid" label="Solid"
// routes.jsx
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```js for="vue" label="Vue"
// routes.js
import AboutPage from './AboutPage.vue';
import ArchivePage from './ArchivePage.vue';
import FileViewer from './FileViewer.vue';
import PostPage from './PostPage.vue';
import PricingPage from './PricingPage.vue';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```js for="svelte" label="Svelte"
// routes.js
import AboutPage from './AboutPage.svelte';
import ArchivePage from './ArchivePage.svelte';
import FileViewer from './FileViewer.svelte';
import PostPage from './PostPage.svelte';
import PricingPage from './PricingPage.svelte';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

- **Static segments** — `/pricing` matches that exact segment text.
- **Dynamic `:param` segments** — `/blog/:slug` matches any single segment, decodes URI escapes, and exposes the value on `params.slug`.
- **Optional `:param?` segments** — match whether present or omitted, at the end of a path like `/blog/archive/:year?` or in the middle before a static segment like `/:lang?/about`, which matches both `/about` and `/en/about`. When omitted, the parameter is `undefined` unless a `default` is set, and [`href()`](/api/router/#href) leaves unset optional segments out of generated URLs.
- **Trailing wildcard `*`** — appears only as the final segment and captures zero or more remaining segments joined by `'/'` on `params['*']`, such as `'docs/setup.md'` at `/files/docs/setup.md` or `''` at `/files`.

Trailing slashes normalize automatically so `'/pricing/'` and `'/pricing'` resolve to the same route.

## Grouping routes and index pages

Related pages often share a layout, an access guard, or loaded data. Nest child routes under a parent section to share those options, and add `index` when the section's own URL should render an overview page:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import { MemberDetail, TeamLayout, TeamMembers, TeamOverview } from './views.js';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter, useView } from '@nav-router/react';
import { TeamLayout, TeamMembers, TeamOverview } from './views.jsx';

function MemberDetail() {
  const { params } = useView('member');
  return <h1>Member {params.id} in {params.org}</h1>;
}

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter } from '@nav-router/preact';
import { MemberDetail, TeamLayout, TeamMembers, TeamOverview } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter } from '@nav-router/solid';
import { MemberDetail, TeamLayout, TeamMembers, TeamOverview } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import MemberDetail from './MemberDetail.vue';
import TeamLayout from './TeamLayout.vue';
import TeamMembers from './TeamMembers.vue';
import TeamOverview from './TeamOverview.vue';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import MemberDetail from './MemberDetail.svelte';
import TeamLayout from './TeamLayout.svelte';
import TeamMembers from './TeamMembers.svelte';
import TeamOverview from './TeamOverview.svelte';

export const router = createRouter({
  mount: '#app',
  routes: {
    team: {
      path: '/teams/:org',
      layout: TeamLayout,
      index: { view: TeamOverview },
      routes: {
        members: { path: '/teams/:org/members', view: TeamMembers },
        member: { path: '/teams/:org/members/:id', view: MemberDetail },
      },
    },
  },
});
```

- **Full child paths** — child routes always declare their complete path starting with the parent prefix, such as `'/teams/:org/members/:id'` rather than `'members/:id'`. Every URL in your codebase stays searchable as one string, and omitting the parent prefix throws at startup.
- **`index` routes** — a section with child `routes` is not a leaf page on its own. Adding `index` renders `TeamOverview` at `/teams/:org` inside `TeamLayout` and lets `href('team', { org: 'acme' })` resolve to `'/teams/acme'`.
- **Object or array syntax** — `routes` accepts either a named map where each key sets the route's `name`, or an array of route objects.

## Routes in files of their own

Large apps do not have to keep every route in a single object literal. Methods like [`section()`](/api/router/#section) and [`route()`](/api/router/#route) register routes on an existing router so each feature folder can own its routes beside its views:

```js for="core" label="Vanilla JS"
// router.js
import { createRouter } from 'nav-router';
import { AppLayout, HomePage } from './views.js';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

```jsx for="react" label="React"
// router.jsx
import { createRouter } from '@nav-router/react';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

```jsx for="preact" label="Preact"
// router.jsx
import { createRouter } from '@nav-router/preact';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

```jsx for="solid" label="Solid"
// router.jsx
import { createRouter } from '@nav-router/solid';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

```js for="vue" label="Vue"
// router.js
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import HomePage from './HomePage.vue';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

```js for="svelte" label="Svelte"
// router.js
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import HomePage from './HomePage.svelte';

export const router = createRouter({
  mount: '#app',
  name: 'home',
  layout: AppLayout,
});

router.index({ path: '/', view: HomePage });
```

Each feature module imports the shared router instance, attaches its section and child routes, and exports any `Route` handles that other modules link to:

```js for="core" label="Vanilla JS"
// team/routes.js
import { router } from '../router.js';
import { MemberPage, TeamLayout, TeamOverview } from './views.js';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

```jsx for="react" label="React"
// team/routes.jsx
import { router } from '../router.jsx';
import { MemberPage, TeamLayout, TeamOverview } from './views.jsx';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

```jsx for="preact" label="Preact"
// team/routes.jsx
import { router } from '../router.jsx';
import { MemberPage, TeamLayout, TeamOverview } from './views.jsx';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

```jsx for="solid" label="Solid"
// team/routes.jsx
import { router } from '../router.jsx';
import { MemberPage, TeamLayout, TeamOverview } from './views.jsx';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

```js for="vue" label="Vue"
// team/routes.js
import { router } from '../router.js';
import MemberPage from './MemberPage.vue';
import TeamLayout from './TeamLayout.vue';
import TeamOverview from './TeamOverview.vue';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

```js for="svelte" label="Svelte"
// team/routes.js
import { router } from '../router.js';
import MemberPage from './MemberPage.svelte';
import TeamLayout from './TeamLayout.svelte';
import TeamOverview from './TeamOverview.svelte';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout: TeamLayout,
});

team.index({ view: TeamOverview });

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view: MemberPage,
});
```

Import your feature route files in your entry module before calling `router.start()` so the full tree is registered at startup:

```js title="app.js"
import { href } from 'nav-router';
import { router } from './router.js';
import { member } from './team/routes.js';

await router.start();

href(member, { org: 'acme', id: 'ada' }); // '/team/acme/members/ada'
```

:::tip[Type-safe modular routes]
Pass an exported `Route` object directly to helpers like `href(member, args)` so TypeScript checks parameters across split route files.
:::

## Typed params and query specs

URL segments and query strings arrive from the browser as raw text. Declare `params` and `query` specs on a route to coerce types, validate values, and fill in defaults before your loaders and views run:

```js for="core" label="Vanilla JS"
// routes.js
import { IssuesList } from './views.js';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="react" label="React"
// routes.jsx
import { IssuesList } from './views.jsx';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="preact" label="Preact"
// routes.jsx
import { IssuesList } from './views.jsx';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="solid" label="Solid"
// routes.jsx
import { IssuesList } from './views.jsx';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```js for="vue" label="Vue"
// routes.js
import IssuesList from './IssuesList.vue';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```js for="svelte" label="Svelte"
// routes.js
import IssuesList from './IssuesList.svelte';

export const issuesRoute = {
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    tags: [String],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

Each declared key accepts a constructor, a default value, a list spec, or a full configuration object:

- **Type constructor** — `String`, `Number`, `Boolean`, or `Date` coerces raw text, turning `'42'` into `42` and ISO-8601 strings into `Date` instances.
- **Default shorthand** — passing a literal value such as `archived: false` or `page: 1` sets `default` and infers the type automatically.
- **Spec object** — configure `type`, `default`, `allowed`, and `validator(value)`. On `query` keys, add `load: false` when changing a view-only parameter should [skip re-running `data`](/guides/loading-data/#when-data-re-runs).
- **Array query parameters** — wrap a constructor or default array in brackets such as `query: { tags: [String] }` so repeated keys like `?tags=ui&tags=bug` parse to `['ui', 'bug']` and default to `[]` when omitted.

Child routes inherit parameter and query specs from parent sections. Boolean query keys accept bare flags like `?archived`, and [`href()`](/api/router/#href) omits values equal to their default so generated URLs stay clean.

Undeclared query keys still pass through on `query` as strings. Try typed filters live in the [Query params](/examples/query-params/) playground.

:::note[Invalid params vs. invalid query values]
A path parameter that fails conversion or validation rejects the route match so another route or `notFound` view can handle the URL. An invalid query value keeps the route matched and falls back to its declared default.
:::

## Match priority

When several routes could match the same URL, the router compares them segment by segment from left to right rather than relying on registration order. At the first segment where two candidates differ, the more specific rule wins:

1. **Static segment** — `/teams/new`
2. **`allowed` parameter** — `:tab` with `allowed: ['members', 'billing']`
3. **Typed or validated parameter** — `:id` with `Number` or `validator`
4. **Plain `:param` segment** — `:slug`
5. **Wildcard `*`** — `/files/*`, with an omitted `:param?` or empty `*` ranking last

Because typed parameters outrank plain dynamic segments, sibling routes can share the same path depth cleanly:

```js for="core" label="Vanilla JS"
// routes.js
import { CreateTeam, TeamById, TeamBySlug } from './views.js';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="react" label="React"
// routes.jsx
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="preact" label="Preact"
// routes.jsx
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="solid" label="Solid"
// routes.jsx
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```js for="vue" label="Vue"
// routes.js
import CreateTeam from './CreateTeam.vue';
import TeamById from './TeamById.vue';
import TeamBySlug from './TeamBySlug.vue';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```js for="svelte" label="Svelte"
// routes.js
import CreateTeam from './CreateTeam.svelte';
import TeamById from './TeamById.svelte';
import TeamBySlug from './TeamBySlug.svelte';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

Visiting `/teams/new` matches the static route, `/teams/42` matches the numeric route, and `/teams/acme` falls through to the slug route. Ties with identical specificity at every segment go to the route registered first.

## Testing routes in Node

You can verify URL matching, link generation, and permission rules in a fast Node test suite without launching a browser:

```js for="core" label="Vanilla JS"
// routes.js
import { AdminPage, HomePage, MemberPage } from './views.js';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```jsx for="react" label="React"
// routes.jsx
import { AdminPage, HomePage, MemberPage } from './views.jsx';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```jsx for="preact" label="Preact"
// routes.jsx
import { AdminPage, HomePage, MemberPage } from './views.jsx';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```jsx for="solid" label="Solid"
// routes.jsx
import { AdminPage, HomePage, MemberPage } from './views.jsx';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```js for="vue" label="Vue"
// routes.js
import AdminPage from './AdminPage.vue';
import HomePage from './HomePage.vue';
import MemberPage from './MemberPage.vue';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```js for="svelte" label="Svelte"
// routes.js
import AdminPage from './AdminPage.svelte';
import HomePage from './HomePage.svelte';
import MemberPage from './MemberPage.svelte';

export const routes = {
  home: { path: '/', view: HomePage },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: MemberPage,
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: AdminPage,
  },
};
```

```js title="routes.test.js"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canAccess, createRouter, href, setRouter } from 'nav-router';
import { routes } from './routes.js';

const router = createRouter({ routes });
setRouter(router);

test('matches routes and coerces parameters', () => {
  const found = router.match('https://example.com/members/7?tab=activity');
  assert.equal(found.route.name, 'member');
  assert.equal(found.params.id, 7);
  assert.equal(found.query.tab, 'activity');
  assert.equal(router.match('/members/ada'), null);
});

test('omits default query values from generated links', () => {
  assert.equal(href('member', { id: 7 }), '/members/7');
  assert.equal(href('member', { id: 7, tab: 'activity' }), '/members/7?tab=activity');
});

test('checks permission guards against the current user', () => {
  assert.equal(canAccess('admin'), false);
  router.user = { role: 'admin' };
  assert.equal(canAccess('admin'), true);
});
```

Calling `setRouter(router)` connects imported helpers to your test instance without starting browser listeners. Await `canAccess()` whenever a route along the matched branch uses an async guard.

For full click and history tests, see [Testing](/guides/react/testing/), or continue to [Loading data](/guides/loading-data/) to fetch records with parsed parameters.
