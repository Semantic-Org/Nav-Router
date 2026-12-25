---
title: Loading data
lede: This guide covers how to fetch data before a page renders and share it across nested layouts.
updated: 2026-12-25
---

## Page data

Add a `data` function to a route to fetch records from an API before rendering. The object it returns is passed to your view on its props:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import { PostPage } from './views.js';

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter } from '@nav-router/react';

function PostPage({ data }) {
  return (
    <article>
      <h1>{data.post.title}</h1>
      <div>{data.post.body}</div>
    </article>
  );
}

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter } from '@nav-router/preact';

function PostPage({ data }) {
  return (
    <article>
      <h1>{data.post.title}</h1>
      <div>{data.post.body}</div>
    </article>
  );
}

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter } from '@nav-router/solid';

function PostPage(props) {
  return (
    <article>
      <h1>{props.data.post.title}</h1>
      <div>{props.data.post.body}</div>
    </article>
  );
}

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import PostPage from './PostPage.vue';

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import PostPage from './PostPage.svelte';

const app = createRouter({
  mount: '#app',
  routes: [
    {
      name: 'post',
      path: '/blog/:slug',
      async data({ params, signal }) {
        const res = await fetch(`/api/posts/${params.slug}`, { signal });
        return { post: await res.json() };
      },
      view: PostPage,
    },
  ],
});

await app.start();
```

:::for[vue]
Each Vue view is a component that declares the route props it reads:

```vue title="PostPage.vue"
<script setup>
defineProps(['data']);
</script>

<template>
  <article>
    <h1>{{ data.post.title }}</h1>
    <div>{{ data.post.body }}</div>
  </article>
</template>
```
:::

:::for[svelte]
Each Svelte view reads route props through `$props()`:

```svelte title="PostPage.svelte"
<script>
  let { data } = $props();
</script>

<article>
  <h1>{data.post.title}</h1>
  <div>{data.post.body}</div>
</article>
```
:::

The loader resolves before the view mounts, so templates can read `data.post` directly without local loading flags. Fast responses swap in place, while slower loads can show a fallback from [Loading states and errors](/guides/loading-states/).

:::tip[Reading props in Solid]{for="solid"}
Route props in `@nav-router/solid` are reactive getters. Read `props.data` inside JSX rather than destructuring props at the top of your component.
:::

## Using URL parameters

Path segments and query parameters arrive on the loader context with defaults and type conversions already applied:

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

Declare repeated query keys like `?tags=ui&tags=bug` with an array type so they always parse as a list:

```js
query: {
  tags: [String], // ['ui', 'bug'], or [] when omitted
}
```

Passing an array to [`href()`](/api/router/#href) or [`navigate()`](/api/router/#navigate) writes each item back to the query string. Undeclared repeated keys resolve to their last value instead.

Alongside `params` and `query`, the loader context includes four helpers:

- **`signal`** — `AbortSignal` for the active navigation; pass it to `fetch()` so superseded requests cancel
- **`user`** — active user resolved from `identity` or `router.user`
- **`parent()`** — promise resolving to merged ancestor data when a child route [depends on it](#layout-data)
- **`notFound()`** — renders the nearest `statusViews.notFound` view when a record does not exist

## Layout data

When a section and its child pages share a record, attach `data` to the section. Every route [guard](/guides/guards/) in the matched branch completes before any loader starts:

```js for="core" label="Vanilla JS"
// routes.js
import { createRouter } from 'nav-router';
import { MemberPage, TeamLayout } from './views.js';

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

```jsx for="react" label="React"
// routes.jsx
import { createRouter } from '@nav-router/react';

function TeamLayout({ data, children }) {
  return (
    <>
      <header>{data.team.name}</header>
      <main>{children}</main>
    </>
  );
}

function MemberPage({ data }) {
  return <h1>{data.member.name} — {data.team.name}</h1>;
}

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

```jsx for="preact" label="Preact"
// routes.jsx
import { createRouter } from '@nav-router/preact';

function TeamLayout({ data, children }) {
  return (
    <>
      <header>{data.team.name}</header>
      <main>{children}</main>
    </>
  );
}

function MemberPage({ data }) {
  return <h1>{data.member.name} — {data.team.name}</h1>;
}

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

```jsx for="solid" label="Solid"
// routes.jsx
import { createRouter } from '@nav-router/solid';

function TeamLayout(props) {
  return (
    <>
      <header>{props.data.team.name}</header>
      <main>{props.children}</main>
    </>
  );
}

function MemberPage(props) {
  return <h1>{props.data.member.name} — {props.data.team.name}</h1>;
}

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

```js for="vue" label="Vue"
// routes.js
import { createRouter } from '@nav-router/vue';
import MemberPage from './MemberPage.vue';
import TeamLayout from './TeamLayout.vue';

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

```js for="svelte" label="Svelte"
// routes.js
import { createRouter } from '@nav-router/svelte';
import MemberPage from './MemberPage.svelte';
import TeamLayout from './TeamLayout.svelte';

const app = createRouter({ mount: '#app' });

app.section({
  path: '/teams/:org',
  layout: TeamLayout,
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
      view: MemberPage,
    },
  ],
});
```

Matched parent and child routes run their loaders in parallel by default. Call `await parent()` inside a child loader only when its request depends on values loaded above it.

Views receive merged parent and child records together on `data`. Navigating between sibling pages keeps the parent section active, so `parent()` resolves immediately from memory:

- Child routes that do not call `parent()` never wait on ancestor requests.
- If a child returns the same property name as an ancestor, the child value wins for that route and deeper children.
- `data` also accepts a plain object like `data: { fullWidth: true }` for static route metadata.
- Merged data across all active routes is available on `router.page.data`.

## Avoiding waterfalls

Awaiting two independent requests one after another forces the second fetch to wait on the first. Return an object of promises instead so both requests start together:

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

Your view receives the resolved `project` and `activity` records once both promises settle.

When only one request in a child route depends on parent data, start independent requests before calling `await parent()`:

```js
async data({ params, parent, signal }) {
  const activity = loadActivity(params.id, { signal });
  const { team } = await parent();
  return { activity, member: await loadMember(team.id, params.id, { signal }) };
}
```

## When data re-runs

Navigating between sibling member URLs stays inside `/teams/acme`. The team section keeps its loaded record while only the child member route runs again.

An active route reuses its loaded data until one of its inputs changes:

- A dynamic parameter on that route or an ancestor changes
- A declared `query` key without `load: false` changes
- `router.user` changes
- You call [`reload()`](/api/router/#reload) or [`invalidate()`](#refreshing-data-after-a-mutation)

Declare UI-only query keys such as an active tab with `load: false`. Changing that key updates the URL and views without re-running the loader:

```js
query: {
  status: 'open',
  tab: { default: 'activity', allowed: ['activity', 'settings'], load: false },
}
```

:::for[solid vue svelte preact]
In Solid, Vue, Svelte, and Preact with signals, `data` functions also track reactive signals they read and reload in place when they change.
:::

### Keeping data longer

Leaving a route discards its loaded data by default so returning later fetches fresh records. Set `cache` on [`createRouter()`](/api/router/#router), a section, or a route to control reuse down that branch:

- **`cache: true`** — reuses the route's latest load on return visits and Back navigation when parameters, declared query keys, and `user` match
- **`cache: false`** — fetches fresh data on every navigation
- **Function** — receives `{ changed, changes, previous }` and returns `true` to reuse `previous.data` or `false` to reload

```js title="routes.js"
{
  name: 'reports',
  path: '/reports',
  cache: ({ changed, changes, previous }) =>
    !changed && !changes.user && Date.now() - previous.at < 60_000,
  data: ({ signal }) => loadReports({ signal }),
}
```

Each route stores only its latest load, and child routes inherit `cache` from their nearest ancestor unless they set their own.

## Refreshing data after a mutation

After sending a form submission or write request, call [`invalidate()`](/api/router/#invalidate) with the name of the route or section whose records changed:

```js title="members.js"
import { invalidate } from 'nav-router';

export async function saveMember(id, body) {
  const res = await fetch(`/api/members/${id}`, { method: 'POST', body });
  if (!res.ok) {
    throw new Error(`Save failed: ${res.status}`);
  }
  invalidate('member');
}
```

Active routes matching that target reload fresh data in place without a full document reload, while inactive cached routes refresh on their next visit. Call [`navigate()`](/api/router/#navigate) instead when a mutation moves the user to a new URL. See [Saving a form](/guides/saving-a-form/) for pending button state, field validation errors, and awaiting fresh data.

## Missing pages and errors

Dynamic routes still match the URL when a database record is missing. Return `notFound()` when your API responds with a 404 status:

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
      throw new Error(`Failed to load post: ${res.status}`);
    }
    return { post: await res.json() };
  },
}
```

Returning `notFound()` renders the nearest not-found view inside active parent layouts, while throwing an error invokes `onError`. Configure both fallbacks in [Loading states and errors](/guides/loading-states/).
