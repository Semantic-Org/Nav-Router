---
title: Loading data
lede: This guide covers how to fetch data before a page renders and share it across nested layouts.
updated: 2026-12-24
---

## Page data

Before rendering a page, you often need to fetch data from an API. Add a `data` function to the route, and the object it returns is passed to your view as `data`:

```js for="core" label="routes.js"
import { router } from 'nav-router';

const app = router({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: ({ data }) => `
        <article>
          <h1>${data.post.title}</h1>
          <div>${data.post.body}</div>
        </article>
      `,
    },
  ],
});

await app.start();
```

```jsx for="react" label="routes.jsx"
import { router } from '@nav-router/react';

function Post({ data }) {
  return (
    <article>
      <h1>{data.post.title}</h1>
      <div>{data.post.body}</div>
    </article>
  );
}

const app = router({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: Post,
    },
  ],
});

await app.start();
```

```tsx for="solid" label="routes.tsx"
import { router } from '@nav-router/solid';

function Post(props) {
  return (
    <article>
      <h1>{props.data.post.title}</h1>
      <div>{props.data.post.body}</div>
    </article>
  );
}

const app = router({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: Post,
    },
  ],
});

await app.start();
```

`data` resolves before `Post` renders, so your view can read `data.post` directly without its own loading state or null checks. Fast responses swap cleanly once ready; slower loads can show a loading view (see [Loading states](/guides/loading-states/)).

:::tip[Reading props in Solid]{for="solid"}
`props` properties are reactive getters in `@nav-router/solid`. Read `props.data.post` inside JSX or reactive expressions rather than destructuring `props` at the top of the component.
:::

## Using URL parameters

Path segments and query parameters arrive on the `data` argument with any defaults and type conversions already applied:

```js title="routes.js"
{
  name: 'issues',
  path: '/projects/:org/issues',
  query: {
    status: { default: 'open', allowed: ['open', 'closed'] },
    page: { type: Number, default: 1 },
  },
  async data({ params, query, signal }) {
    const search = new URLSearchParams({ status: query.status, page: query.page });
    const res = await fetch(`/api/orgs/${params.org}/issues?${search}`, { signal });
    return { issues: await res.json() };
  },
}
```

A query key that the URL may repeat, such as `?tag=ui&tag=bug`, is declared as a list and reads as one:

```js
query: {
  tag: [String], // ['ui', 'bug'], and [] when the URL has none
},
```

Passing a list to [`href()`](/api/router/#href) or [`navigate()`](/api/router/#navigate) writes such a URL: `navigate('issues', { tag: ['ui', 'bug'] })`. A key that isn't declared as a list reads as its last value.

Alongside `params` and `query`, the `data` argument includes:

- **`signal`** — `AbortSignal` tied to this navigation; pass it to `fetch()` so stale requests cancel automatically when a user clicks quickly through links
- **`user`** — the current user from `identity` or `router.user`
- **`parent()`** — a promise of the data that parent routes load, for a route that [needs it](#layout-data)
- **`notFound`** — renders `statusViews.notFound` when a record doesn't exist

## Layout data

When a section and its child pages need the same record, put `data` on the section. Its return value is available to the section's layout as well as every child route beneath it:

```js title="routes.js"
app.section({
  path: '/teams/:org',
  layout: ({ data }) => `
    <header>${data.team.name}</header>
    <main><slot></slot></main>
  `,
  async data({ params, signal }) {
    const res = await fetch(`/api/teams/${params.org}`, { signal });
    return { team: await res.json() };
  },
  routes: [
    {
      name: 'member',
      path: '/teams/:org/members/:id',
      async data({ params, parent, signal }) {
        const { team } = await parent();
        const res = await fetch(`/api/teams/${team.id}/members/${params.id}`, { signal });
        return { member: await res.json() };
      },
      view: ({ data }) => `<h1>${data.member.name} (${data.team.name})</h1>`,
    },
  ],
});
```

A view reads the team as `data.team`, next to its own data. A `data` function runs before all of it is there, so it asks with `await parent()`. Going from one member to the next, the team is already loaded and `parent()` answers at once.

- A route that doesn't call `parent()` doesn't wait for the routes above it.
- If a child route returns the same key as a parent, the child's value wins for that route and anything below it.
- `data` can also be a plain object (such as `data: { fullWidth: true }`) for static route metadata.
- Merged data from every active route on the page is available on `router.page.data`.

## Avoiding waterfalls

The routes of a page load side by side. A section that takes 200 ms and a page inside it that takes 200 ms are both there after 200 ms. Every [guard](/guides/guards/) on the way to the page has answered before any `data` starts.

Inside one `data` function, awaiting two independent requests one after the other forces the second to wait on the first. Return an object of promises instead so both start immediately in parallel:

```js title="routes.js"
{
  name: 'project',
  path: '/projects/:id',
  data({ params, signal }) {
    return {
      project: fetch(`/api/projects/${params.id}`, { signal }).then((r) => r.json()),
      activity: fetch(`/api/projects/${params.id}/activity`, { signal }).then((r) => r.json()),
    };
  },
}
```

Your view receives the resolved `project` and `activity` values once both finish.

A route that calls `parent()` waits for the routes above it. When only one of its requests needs their data, start the others first:

```js
async data({ params, parent, signal }) {
  const activity = loadActivity(params.id, { signal });
  const { team } = await parent();
  return { activity, member: await loadMember(team.id, params.id, { signal }) };
}
```

## When `data` re-runs

Navigating from `/teams/acme/members/1` to `/teams/acme/members/2` stays inside `/teams/acme`, so `/teams/:org` keeps its loaded `team` and only `member` re-runs.

A route that stays on the page keeps its loaded data unless:

- A `:param` on that route (or a parent route) changes
- A `query` key declared on that route (or a parent route) changes
- `router.user` changes
- You call [`reload()`](/api/router/#reload) or [`invalidate()`](#after-a-change)

A route that somebody left loads again when they come back to it, by a link or with Back.

Declare in `query` each key your `data` reads, on the route that reads it. A change to it loads that route again and leaves the routes above alone. When only your views read a key, declare it with `load: false`, and changing it leaves the data alone:

```js
query: {
  status: 'open', // data reads it, so it loads again
  tab: { default: 'activity', allowed: ['activity', 'settings'], load: false },
},
```

:::for[solid vue svelte preact]
In the Solid, Vue and Svelte packages, and in Preact with signals, a signal your `data` reads is followed. When it changes, that route loads again in place.
:::

### Keeping data longer

`cache` on a route says whether what it loaded last time will do. The routes below it take the same answer unless they have a `cache` of their own, and [`createRouter()`](/api/router/#router) takes one for the whole app.

- **`cache: true`** — keeps the data for a later visit too, so Back shows the page at once. The same params, query and user are still needed.
- **`cache: false`** — loads on every navigation.
- **A function** — is asked at each visit after the first, and returns whether to keep the data. `changed` is true when the params, the query or the user changed, and `previous` is what was loaded and when:

```js title="routes.js"
{
  name: 'reports',
  path: '/reports',
  // good for a minute
  cache: ({ changed, previous }) => !changed && Date.now() - previous.at < 60_000,
  data: ({ signal }) => loadReports({ signal }),
}
```

A route keeps one load, its latest. Going from one member to another and back loads the first one again, whatever `cache` says.

:::for[solid vue svelte preact]
In the Solid, Vue, and Svelte packages, and in Preact with signals, a kept route goes on following the signals its `data` read. When one changes while somebody is on another page, the next visit loads again.
:::

### After a change

After saving something, call [`invalidate()`](/api/router/#invalidate) with the name of the route that shows it. That route and those inside it load again, now if they are on the page and otherwise at the next visit:

```js
import { invalidate } from 'nav-router';

await updateMember(memberId, changes);
invalidate('team');
```

Without a name, every route loads again, as with [`reload()`](/api/router/#reload).

## Missing pages and errors

A URL like `/blog/missing-post` still matches `/blog/:slug` until your API returns `404`. Return `notFound()` from `data` to render a not-found view instead:

```js title="routes.js"
{
  name: 'post',
  path: '/blog/:slug',
  async data({ params, signal, notFound }) {
    const res = await fetch(`/api/posts/${params.slug}`, { signal });
    if (res.status === 404) {
      return notFound();
    }
    if (!res.ok) {
      throw new Error(`Failed to load post (${res.status})`);
    }
    return { post: await res.json() };
  },
}
```

- **`notFound()`** renders the nearest `statusViews.notFound` inside any parent layouts that already loaded, keeping your site header and nav on screen.
- **Throwing an error** calls `onError` and renders the nearest `statusViews.error` in place of the page.

See [Loading states](/guides/loading-states/) to configure loading and error views.
