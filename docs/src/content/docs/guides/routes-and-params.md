---
title: Routes and params
lede: Match URL patterns across nested sections and coerce path or query parameters.
updated: 2026-12-25
---

## Path patterns

Match URLs with static segments, named parameters, optional segments, or a trailing catch-all:

```js for="core" title="routes.js"
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.js';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="react" title="routes.jsx"
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="preact" title="routes.jsx"
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```jsx for="solid" title="routes.jsx"
import { AboutPage, ArchivePage, FileViewer, PostPage, PricingPage } from './views.jsx';

export const routes = {
  pricing: { path: '/pricing', view: PricingPage },
  post: { path: '/blog/:slug', view: PostPage },
  about: { path: '/:lang?/about', view: AboutPage },
  archive: { path: '/blog/archive/:year?', view: ArchivePage },
  files: { path: '/files/*', view: FileViewer },
};
```

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

- **Static** — `/pricing` matches that exact segment.
- **Dynamic `:param`** — `/blog/:slug` decodes one segment onto `params.slug`.
- **Optional `:param?`** — matches when present or omitted at the end of `/blog/archive/:year?` or in the middle of `/:lang?/about`. A segment left out takes its `default`, which [`href()`](/api/router/#href) writes into the URL, and with no default it is `undefined` and stays out of the URL.
- **Wildcard `*`** — captures zero or more trailing segments joined by `'/'` on `params['*']`, or `''` at `/files`.

## Grouping routes and index pages

Nest related routes under a parent section to share a layout, guard, or data loader. Add `index` when the section URL itself should render an overview page:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

- **Full child paths** — write complete paths from the root like `'/teams/:org/members/:id'` so URLs stay searchable; omitting the parent prefix throws at startup.
- **`index` routes** — renders at `/teams/:org` inside `TeamLayout` and lets `href('team', { org: 'acme' })` build `'/teams/acme'`.
- **Map or array** — `routes` accepts a named object map or an array of route objects.

## Routes in files of their own

Split large route trees across feature folders with [`section()`](/api/router/#section) and [`route()`](/api/router/#route):

```js for="core" title="router.js"
import { createRouter } from 'nav-router';
import { AppLayout, HomePage } from './views.js';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

```jsx for="react" title="router.jsx"
import { createRouter } from '@nav-router/react';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

```jsx for="preact" title="router.jsx"
import { createRouter } from '@nav-router/preact';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

```jsx for="solid" title="router.jsx"
import { createRouter } from '@nav-router/solid';
import { AppLayout, HomePage } from './views.jsx';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

```js for="vue" title="router.js"
import { createRouter } from '@nav-router/vue';
import AppLayout from './AppLayout.vue';
import HomePage from './HomePage.vue';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

```js for="svelte" title="router.js"
import { createRouter } from '@nav-router/svelte';
import AppLayout from './AppLayout.svelte';
import HomePage from './HomePage.svelte';

export const router = createRouter({
  mount: '#app',
  layout: AppLayout,
});

router.index({ name: 'home', path: '/', view: HomePage });
```

Each feature module attaches its routes to the shared router and exports any `Route` handles that other modules link to:

```js for="core" title="team/routes.js"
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

```jsx for="react" title="team/routes.jsx"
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

```jsx for="preact" title="team/routes.jsx"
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

```jsx for="solid" title="team/routes.jsx"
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

```js for="vue" title="team/routes.js"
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

```js for="svelte" title="team/routes.js"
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

Import feature route files before calling `router.start()`. Pass an exported `Route` handle to `href()` for TypeScript checks across split files:

```js title="app.js"
import { href } from 'nav-router';
import { router } from './router.js';
import { member } from './team/routes.js';

await router.start();

href(member, { org: 'acme', id: 'ada' }); // '/team/acme/members/ada'
```

## Typed params and query specs

Declare `params` and `query` specs on a route to coerce raw URL strings, validate values, and apply defaults before loaders or views run:

```js for="core" title="routes.js"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="react" title="routes.jsx"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="preact" title="routes.jsx"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```jsx for="solid" title="routes.jsx"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```js for="vue" title="routes.js"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

```js for="svelte" title="routes.js"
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
    assignees: [Number],
    archived: false,
    since: Date,
  },
  view: IssuesList,
};
```

- **Constructors** — `String`, `Number`, `Boolean`, or `Date` coerces raw text like `'42'` or ISO dates.
- **Defaults** — a literal like `archived: false` sets `default` and infers its type.
- **Repeated keys** — `[String]` or `[Number]` collects repeated query keys like `?tags=ui&tags=bug` into an array and defaults to `[]`.
- **Spec objects** — set `type`, `default`, `allowed`, and `validator(value)`, or `load: false` to [skip re-running `data`](/guides/loading-data/#when-data-re-runs).

Child routes inherit parent specs, and undeclared query keys pass through as strings. [`href()`](/api/router/#href) omits default query values and writes true booleans as `?archived`; try it in the [Query params](/examples/query-params/) playground.

:::note[Invalid params vs. invalid query values]
An invalid path parameter rejects the route match so another route or `notFound` view can handle the URL. An invalid query value keeps the match and falls back to its declared default.
:::

## Match priority

Routes compare segment by segment from left to right regardless of registration order. Static and typed segments outrank plain parameters at the same depth:

```js for="core" title="routes.js"
import { CreateTeam, TeamById, TeamBySlug } from './views.js';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="react" title="routes.jsx"
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="preact" title="routes.jsx"
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```jsx for="solid" title="routes.jsx"
import { CreateTeam, TeamById, TeamBySlug } from './views.jsx';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```js for="vue" title="routes.js"
import CreateTeam from './CreateTeam.vue';
import TeamById from './TeamById.vue';
import TeamBySlug from './TeamBySlug.vue';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

```js for="svelte" title="routes.js"
import CreateTeam from './CreateTeam.svelte';
import TeamById from './TeamById.svelte';
import TeamBySlug from './TeamBySlug.svelte';

export const routes = {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
};
```

Visiting `/teams/new` matches the static route, `/teams/42` matches the numeric route, and `/teams/acme` falls through to the slug route.

:::details[Segment ranking rules]
At the first segment where two candidate routes differ, the higher-ranked rule wins:

1. **Static segment** — `/teams/new`
2. **Allowed list** — `:tab` with `allowed: ['members', 'billing']`
3. **Typed or validated parameter** — `:id` with `Number` or `validator`
4. **Plain parameter** — `:slug`
5. **Wildcard or omitted optional** — `/files/*`, with an omitted `:param?` or empty `*` last

Routes with identical specificity at every segment resolve in registration order.
:::

## Testing routes in Node

Test matching, link generation, and guards in Node without a browser by binding an instance with `setRouter()`:

```js title="routes.test.js"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canAccess, createRouter, href, setRouter } from 'nav-router';

const router = createRouter({
  routes: {
    home: { path: '/' },
    member: {
      path: '/members/:id',
      params: { id: Number },
      query: { tab: 'profile' },
    },
    admin: {
      path: '/admin',
      permission: ({ user }) => user?.role === 'admin',
    },
  },
});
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

Await `canAccess()` when a matched route uses an async guard. See [Testing](/guides/react/testing/) for DOM tests, or continue to [Loading data](/guides/loading-data/).
