---
title: Navigation and links
lede: Link between routes with HTML anchors and GET forms alongside typed URL helpers and scroll restoration.
updated: 2026-12-25
---

## Links and GET forms

The router intercepts same-origin clicks on HTML links and GET form submissions that match a declared route:

```html
<a href="/teams/acme/members">Members</a>

<form method="get" action="/projects/acme/issues">
  <input type="search" name="q" placeholder="Search issues" />
  <button type="submit">Search</button>
</form>
```

Other browser navigations pass straight through:

- **New tabs and modifier keys** — `target="_blank"`, middle-clicks, and Cmd/Ctrl/Shift-clicks
- **Downloads and external links** — `download` attributes, `rel="external"`, and cross-origin URLs
- **Unmatched URLs and POST forms** — paths matching no route and `<form method="post">` submissions
- **Same-page hash jumps** — `#hash` links on the current URL scroll without re-running guards or `data`

## Building URLs with href

Call [`href()`](/api/router/#href) with a route name and a flat arguments object to build URLs from your route definitions:

```js
import { href } from 'nav-router';

href('issues', { org: 'acme', status: 'closed', page: 2 });
// => '/projects/acme/issues?status=closed&page=2'

href('issues', { org: 'acme', status: 'open', archived: true });
// => '/projects/acme/issues?archived'
```

- **Path and query splitting** — declared `:params` fill path segments and throw when missing, while remaining keys serialize as query parameters.
- **Default omission** — query values matching their declared `default` are omitted, `Boolean` flags serialize as `?archived`, and `base` is prepended.
- **Carry-over and hashes** — pass `{ keepQuery: true }` as the third argument to preserve current query values, or `{ hash: 'comments' }` to append `#comments`.

## Programmatic navigation

Import navigation helpers from `nav-router` or your framework package:

```js
import { back, navigate, reload, replace, update } from 'nav-router';

await navigate('member', { org: 'acme', id: 42 }); // the new page is on screen
replace('onboarding-complete');
update({ status: 'closed', q: undefined });
await reload();
back('projects', { org: 'acme' });
```

- **Waiting** — `await` goes on when the page has settled, or as soon as the user goes elsewhere, and never throws. `await navigate(...).finished` throws when the page fails or the user leaves.
- **[`update()`](/api/update/)** — merges parameter or query keys into the current URL with `history: 'replace'`, keeping scroll and focus in place; pass `undefined` to remove a key.
- **[`reload()`](/api/router/#reload)** — re-runs `identity`, guards, and `data` for the current URL in place.
- **[`back()`](/api/router/#back)** — steps back when `router.canGoBack` is `true`, or navigates to your fallback route when opened directly in a new tab; try the [Back and forward example](/examples/back-and-forward/).

## Styling active links

Check [`isActive()`](/api/is-active/) to match a route and any child beneath it, or [`isCurrent()`](/api/is-active/#iscurrent) to match only the exact leaf page:

:::truth
| Call | On /settings | On /settings/billing |
| --- | --- | --- |
| `isActive('settings')` | true | true |
| `isCurrent('settings')` | true | false |
| `isCurrent('billing')` | false | true |
:::

Framework packages export `<NavLink>` for navigation menus, setting `aria-current` on exact matches and active parent sections:

```js for="core" title="nav.js"
import { isActive } from 'nav-router';

router.subscribe(() => {
  document.querySelector('[data-nav="settings"]')
    ?.classList.toggle('active', isActive('settings'));
});
```

```jsx for="react" title="Menu.jsx"
import { NavLink } from '@nav-router/react';

export function Menu() {
  return (
    <nav>
      <NavLink to="member" args={{ id: 42 }}>Profile</NavLink>
      <NavLink to="settings">Settings</NavLink>
    </nav>
  );
}
```

```jsx for="preact" title="Menu.jsx"
import { NavLink } from '@nav-router/preact';

export function Menu() {
  return (
    <nav>
      <NavLink to="member" args={{ id: 42 }}>Profile</NavLink>
      <NavLink to="settings">Settings</NavLink>
    </nav>
  );
}
```

```jsx for="solid" title="Menu.jsx"
import { NavLink } from '@nav-router/solid';

export function Menu() {
  return (
    <nav>
      <NavLink to="member" args={{ id: 42 }}>Profile</NavLink>
      <NavLink to="settings">Settings</NavLink>
    </nav>
  );
}
```

```vue for="vue" title="Menu.vue"
<script setup>
import { NavLink } from '@nav-router/vue';
</script>

<template>
  <nav>
    <NavLink to="member" :args="{ id: 42 }">Profile</NavLink>
    <NavLink to="settings">Settings</NavLink>
  </nav>
</template>
```

```svelte for="svelte" title="Menu.svelte"
<script>
  import { NavLink } from '@nav-router/svelte';
</script>

<nav>
  <NavLink to="member" args={{ id: 42 }}>Profile</NavLink>
  <NavLink to="settings">Settings</NavLink>
</nav>
```

In TypeScript, type menu wrappers with `NavLinkProps` or custom link helpers with `LinkTo` so route names and arguments are checked together:

```ts for="core" title="nav-link.ts"
import { href, isActive, type LinkTo } from 'nav-router';

export function navLinkState({ to, args }: LinkTo) {
  return {
    href: href(to, args),
    active: isActive(to, args),
  };
}
```

```tsx for="react" title="Tab.tsx"
import { NavLink, type NavLinkProps } from '@nav-router/react';

export const Tab = (props: NavLinkProps) => (
  <li className="tab">
    <NavLink {...props} />
  </li>
);
```

```tsx for="preact" title="Tab.tsx"
import { NavLink, type NavLinkProps } from '@nav-router/preact';

export const Tab = (props: NavLinkProps) => (
  <li class="tab">
    <NavLink {...props} />
  </li>
);
```

```tsx for="solid" title="Tab.tsx"
import { NavLink, type NavLinkProps } from '@nav-router/solid';

export const Tab = (props: NavLinkProps) => (
  <li class="tab">
    <NavLink {...props} />
  </li>
);
```

```ts for="vue" title="tab.ts"
import { NavLink, type NavLinkProps } from '@nav-router/vue';
import { type FunctionalComponent, h } from 'vue';

export const Tab: FunctionalComponent<NavLinkProps> = (props, { slots }) =>
  h('li', { class: 'tab' }, h(NavLink, props, slots));

Tab.inheritAttrs = false;
```

```svelte for="svelte" title="Tab.svelte"
<script lang="ts">
  import { NavLink, type NavLinkProps } from '@nav-router/svelte';

  let props = $props() as NavLinkProps;
</script>

<li class="tab">
  <NavLink {...props} />
</li>
```

:::for[vue]
The link wrapper is a functional component because Vue's template compiler cannot resolve `NavLinkProps` inside `defineProps()`.
:::

## Scroll and focus

Navigating to a new route scrolls to the top or target hash and resets focus after rendering. Query-only changes keep scroll and focus in place.

Pass `resetScroll` to [`navigate()`](/api/router/#navigate) when a query update should return to the top, such as stepping to the next page:

```js
navigate('members', { page: 2 }, { resetScroll: true });
```

On Back and Forward, the browser restores window scroll position. Pass CSS selectors to `restoreScroll` to save and restore inner scroll containers too:

```js title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';

export const router = createRouter({
  mount: '#app',
  restoreScroll: ['.sidebar', '.main-pane'],
  routes,
});
```

:::details[Waiting for post-mount fetches before restoring scroll]
Loading records in [route loaders](/guides/loading-data/) ensures page height exists before scroll restores. When a view fetches rows after mounting instead, return a readiness promise from `onRender` during history traversal and settle it even on failure:

```js title="app.js"
import { createRouter } from 'nav-router';
import { routes, waitForRows } from './routes.js';

export const router = createRouter({
  mount: '#app',
  restoreScroll: 'html',
  onRender: (page, event) => (event?.navigationType === 'traverse' ? waitForRows() : undefined),
  routes,
});
```
:::
