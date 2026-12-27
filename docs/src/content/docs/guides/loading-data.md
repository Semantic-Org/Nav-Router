---
title: Loading data
lede: Fetch data before a page renders and share records across nested layouts.
updated: 2026-12-27
---

## Page data

Return an object from a route's `data` function to load records before the view renders:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

The loader resolves before the view mounts, while slower requests can show a fallback from [Loading states and errors](/guides/loading-states/).

:::tip[Reading props in Solid]{for="solid"}
Route props in Solid are reactive getters. Read `props.data` inside JSX rather than destructuring at the top of the component.
:::

## Using URL parameters

Path segments and query keys arrive coerced according to your [parameter and query specs](/guides/routes-and-params/#typed-params-and-query-specs):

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

The loader context also provides:

- **`signal`** — `AbortSignal` for the active navigation, cancelling `fetch()` when superseded
- **`user`** — active user from `identity` or `router.user`
- **`parent()`** — promise resolving to merged ancestor data when a child route [depends on it](#layout-data)
- **`notFound()`** — renders the nearest `notFound` status view when a record does not exist

## Layout data

Attach `data` to a section when child pages share a record. Every route [guard](/guides/guards/) in the matched branch finishes before any loader starts:

```js for="core" title="routes.js"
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

```jsx for="react" title="routes.jsx"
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

```jsx for="preact" title="routes.jsx"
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

```jsx for="solid" title="routes.jsx"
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

```js for="vue" title="routes.js"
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

```js for="svelte" title="routes.js"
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

Parent and child loaders run in parallel unless the child awaits `parent()`. Views receive merged ancestor and child records on `data`, with child keys overriding matching parent keys:

- Plain objects like `data: { fullWidth: true }` attach static route metadata.
- Merged data across all active routes is also readable on `router.page.data`.

## Avoiding waterfalls

Return an object of promises to start independent requests in parallel. The view receives the resolved values once every promise settles:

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

In a child loader, start independent requests before awaiting `parent()`:

```js
async data({ params, parent, signal }) {
  const activity = loadActivity(params.id, { signal });
  const { team } = await parent();
  return { activity, member: await loadMember(team.id, params.id, { signal }) };
}
```

## When data re-runs

While a route stays active on screen, it reuses its loaded data until an input changes:

- A path parameter on that route or an ancestor
- A declared `query` key without `load: false`
- `router.user`
- A call to [`reload()`](/api/router/#reload) or [`invalidate()`](#refreshing-data-after-a-mutation)

Mark UI-only query keys with `load: false` so changing tabs or panels updates the URL without re-running the loader:

```js
query: {
  status: 'open',
  tab: { default: 'activity', allowed: ['activity', 'settings'], load: false },
}
```

:::for[solid vue svelte preact]
In Solid, Vue, Svelte, and Preact with signals, `data` functions track reactive signals they read and reload in place when they change.
:::

### Keeping data longer

Leaving a route discards its data by default. Set `cache` to a duration to reuse the latest load on return visits and Back navigation:

```js title="routes.js"
{
  name: 'reports',
  path: '/reports',
  cache: '30m',
  data: ({ signal }) => loadReports({ signal }),
}
```

After 30 minutes, the next visit loads the reports again. Use `cache: true` to keep them with no time limit. Either way, data only gets reused when its parameters, query keys, and `user` still match.

Set `cache` on [`createRouter()`](/api/router/#router) or a section to cover every route inside it. A child route can set its own duration, or `cache: false` to opt out.

For any other rule, pass a function. It receives the last load as `previous`:

```js title="routes.js"
{
  name: 'report',
  path: '/reports/:id',
  // a published report no longer changes
  cache: ({ previous }) => previous.data.report.isPublished,
  async data({ params, signal }) {
    return { report: await loadReport(params.id, { signal }) };
  },
}
```

## Refreshing data after a mutation

Call [`invalidate()`](/api/router/#invalidate) after a write to load a route or section again by name:

```js
await fetch(`/api/people/${id}`, { method: 'PATCH', body });
await invalidate('member'); // the new data is on screen
```

A route on the page loads again in place, and a cached route that isn't loads again at its next visit. [Saving a form](/guides/saving-a-form/) has the whole form, with what the server refused and a dialog to close.

## Missing pages and errors

Return `notFound()` when a matched URL has no backing record:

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

The router renders the nearest not-found view inside active parent layouts, while thrown errors invoke `onError`. Configure both in [Loading states and errors](/guides/loading-states/).
