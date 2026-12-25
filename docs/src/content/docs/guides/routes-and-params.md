---
title: Routes and params
lede: This guide covers path patterns, nested route sections, typed URL and query parameters, and match priority.
updated: 2026-12-25
---

## Path patterns

Route paths start with `/` and match slash-separated URL segments (trailing slashes are normalized automatically):

```js title="routes.js"
routes: {
  pricing: { path: '/pricing', view: Pricing },
  post: { path: '/blog/:slug', view: Post },
  archive: { path: '/blog/archive/:year?', view: Archive },
  files: { path: '/files/*', view: FileViewer },
}
```

- **Static segments** (`/pricing`) match that exact segment text.
- **Dynamic `:param` segments** (`/blog/:slug`) match any single segment, decode URI escapes, and pass the value on `params.slug`.
- **Optional `:param?` segments** (`/blog/archive/:year?`) match whether present or omitted, at the end of a path or before a literal segment: `/:lang?/about` matches `/about` and `/en/about`. When omitted, `params.year` is `undefined` unless a `default` is declared, and [`href()`](/api/router/#href) leaves unset optional segments out of the URL.
- **Trailing wildcard `*`** (`/files/*`) appears only as the final segment and captures zero or more remaining segments joined by `'/'` on `params['*']` (`'docs/setup.md'` at `/files/docs/setup.md`, or `''` at `/files`).

## Grouping routes and index pages

`routes` accepts either an object `{ [name]: options }` (where each key sets the route's `name`) or an array of route objects.

To share a layout, access guard, `data` loader, or parameter spec across related pages, nest child routes under `routes` or call [`section()`](/api/router/#section). Add an `index` route when the section's own URL should also render a page:

```js title="routes.js"
routes: {
  team: {
    path: '/teams/:org',
    layout: TeamLayout,
    index: {
      view: TeamOverview,
    },
    routes: {
      members: {
        path: '/teams/:org/members',
        view: TeamMembers,
      },
      member: {
        path: '/teams/:org/members/:id',
        view: MemberDetail,
      },
    },
  },
}
```

- **Full child paths** — child routes always write their complete path starting with the parent's `path` (`'/teams/:org/members/:id'`, not `'members/:id'`). Every URL in your app stays greppable from a single string without piecing parent prefixes together, and `Route` throws an error if a child path omits its parent prefix.
- **`index` routes** — a section with child `routes` is not a leaf page on its own. Defining `index` renders `TeamOverview` at `/teams/:org` inside `TeamLayout`, and `href('team', { org: 'acme' })` links directly to `'/teams/acme'`.
- **Routes added later** — a section's routes can also be added after the router is made, one file at a time. See [Routes in files of their own](#routes-in-files-of-their-own).

## Routes in files of their own

A route tree doesn't have to be one object. [`section()`](/api/router/#section), [`route()`](/api/router/#route) and [`index()`](/api/router/#index) add routes to a router that already exists, so each part of an app can keep its routes in a file beside the views they show:

```js title="router.js"
import { router as defineRouter } from 'nav-router';

export const router = defineRouter({
  mount: '#app',
  name: 'home',
  layout: () => `
    <nav><a href="/">Home</a> <a href="/team/acme">Acme</a></nav>
    <main><slot></slot></main>
  `,
});
```

```js title="team/routes.js"
import { router } from '../router.js';

export const team = router.section({
  name: 'team',
  path: '/team/:org',
  layout({ params }) {
    const heading = document.createElement('h2');
    heading.textContent = `Team ${params.org}`;
    const section = document.createElement('section');
    section.append(document.createElement('slot'));
    return [heading, section];
  },
});

team.index({
  view: () => '<p>Overview</p>',
});

export const member = team.route({
  name: 'member',
  path: '/team/:org/members/:id',
  view({ params }) {
    const p = document.createElement('p');
    p.textContent = `Member ${params.id}`;
    return p;
  },
});
```

```js title="routes.js"
import { router } from './router.js';

import './team/routes.js';

router.index({
  path: '/',
  view: () => '<h1>Home</h1>',
});

export { router };
```

```js title="app.js"
import { href } from 'nav-router';
import { router } from './routes.js';
import { member } from './team/routes.js';

await router.start();

console.log(href(member, { org: 'acme', id: 'ada' })); // '/team/acme/members/ada'
```

- **Each file adds to the router it imports.** `routes.js` imports the section's file, and `app.js` imports `routes.js`, so every route is there before `start()` runs.
- **A route is a value.** `team` and `member` are exported, and `href(member, { org: 'acme', id: 'ada' })` builds the URL from the route itself. The name still works: `href('member', { org: 'acme', id: 'ada' })`.
- **In TypeScript,** a route's params are checked in its own options, and so are the args of `href(member, { ... })`. The router can't know the names of routes added after it was made, so a name written as a string can't be checked against them. Pass the route.

## Typed params and query specs

URL segments and query strings start as raw text. Declare `params` and `query` on a route to coerce values and apply defaults before your route hooks and views read them:

```js title="routes.js"
{
  name: 'issues',
  path: '/projects/:projectId/issues',
  params: {
    projectId: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed', 'all'] },
    page: { type: Number, default: 1, validator: (n) => Number.isInteger(n) && n >= 1 },
    archived: false,
    since: Date,
  },
  view: IssuesList,
}
```

Each key in `params` or `query` accepts any of these forms:

- **Type constructor** — `String`, `Number`, `Boolean`, or `Date` converts the raw value (`'42'` becomes `42`; ISO-8601 dates become `Date` instances).
- **Default shorthand** — passing a literal value such as `archived: false` or `page: 1` sets `default` and infers its type automatically.
- **Spec object** — an object with `type`, `default`, `allowed`, and `validator(value)`. When `type` is omitted, it is inferred from `default` or `allowed[0]`. A `query` key also takes `load: false`, for one that [`data` doesn't read](/guides/loading-data/#when-data-re-runs).
- **List** — in `query`, a type in brackets such as `[String]`, for a key that the URL may repeat. `?tag=ui&tag=bug` reads as `['ui', 'bug']`, and as `[]` with no `tag` in the URL.

Child routes inherit `params` and `query` specs from their parent sections. Boolean query parameters accept bare flags (`?archived` parses as `true`), and [`href()`](/api/router/#href) omits query values equal to their `default` so URLs stay clean. Undeclared query keys in the URL still pass through on `query` as strings — try it live in the [Query params](/examples/query-params/) example.

:::note[Invalid params vs. invalid query values]
A `:param` that fails conversion or validation **rejects the route match** so a fallback route or `notFound` view can handle the URL. A `query` value that fails those checks keeps the route matched and **falls back to `default`** (`undefined` when no default is set).
:::

## Match priority

When multiple routes could match a URL, candidates are compared segment by segment from left to right rather than by registration order. At the first segment where two routes differ, the more specific segment wins:

1. **Static segment** (`/teams/new`)
2. **`allowed` parameter** (`:tab` with `allowed: ['members', 'billing']`)
3. **Typed or validated parameter** (`:id` with `Number` or `validator`)
4. **Plain `:param` segment** (`:slug`)
5. **Wildcard `*`** (`/files/*`), with an omitted `:param?` or empty `*` ranking last

Because constrained parameters outrank plain `:param` segments, sibling routes can share the same path depth cleanly:

```js title="routes.js"
routes: {
  createTeam: { path: '/teams/new', view: CreateTeam },
  teamById: { path: '/teams/:id', params: { id: Number }, view: TeamById },
  teamBySlug: { path: '/teams/:slug', view: TeamBySlug },
}
```

Here `/teams/new` matches `createTeam`, `/teams/42` matches `teamById` with `params.id` set to `42`, and `/teams/acme` skips `teamById` to match `teamBySlug`. When two routes have identical specificity at every segment, the route registered first wins.

## Testing routes in Node

`createRouter()` builds your routes with no browser and no DOM, so a unit test in plain Node can ask where an address leads, what a link says, and who may enter:

```js title="routes.js"
export const routes = {
  home: { path: '/', view: () => '<h1>Home</h1>' },
  member: {
    path: '/members/:id',
    params: { id: Number },
    query: { tab: 'profile' },
    view: () => '<h1>Member</h1>',
  },
  admin: {
    path: '/admin',
    permission: ({ user }) => user?.role === 'admin',
    view: () => '<h1>Admin</h1>',
  },
};
```

```js title="routes.test.js"
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canAccess, createRouter, href, setRouter } from 'nav-router';
import { routes } from './routes.js';

const app = createRouter({ routes });
setRouter(app);

test('an address finds its route, with its params converted', () => {
  const found = app.match('https://example.com/members/7?tab=activity');
  assert.equal(found.route.name, 'member');
  assert.equal(found.params.id, 7);
  assert.equal(found.query.tab, 'activity');
  assert.equal(app.match('/members/ada'), null);
});

test('a link leaves a default out of the address', () => {
  assert.equal(href('member', { id: 7 }), '/members/7');
  assert.equal(href('member', { id: 7, tab: 'activity' }), '/members/7?tab=activity');
});

test('only an admin may open admin', () => {
  assert.equal(canAccess('admin'), false);
  app.user = { role: 'admin' };
  assert.equal(canAccess('admin'), true);
});
```

`app.match()` takes a path or a whole URL. The helpers you import, `href()` and `canAccess()`, read the active router. In a browser `start()` sets it, and in a test you set it yourself with `setRouter(app)`. A guard that returns a promise makes `canAccess()` return one, so `await` it. Anything that navigates needs a browser: see [Testing](/guides/react/testing/) for a navigation in a real one.

Continue to [Loading data](/guides/loading-data/) to fetch records using parsed `params` and `query`.
