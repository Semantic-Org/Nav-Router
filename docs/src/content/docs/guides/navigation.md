---
title: Navigation and links
lede: This guide covers how standard HTML links and GET forms work alongside programmatic navigation helpers and scroll restoration.
updated: 2026-12-25
---

## Links and GET forms

Because `nav-router` listens directly to the browser's Navigation API, you write ordinary HTML links and GET forms without custom wrapper components:

```html
<a href="/teams/acme/members">Members</a>

<form method="get" action="/projects/acme/issues">
  <input type="search" name="q" placeholder="Search issues" />
  <button type="submit">Search</button>
</form>
```

Browser-native link and form behaviors pass straight through without router interference. Only same-origin navigations matching a declared route are intercepted:

- **New tabs and modifier keys** — `target="_blank"`, middle-clicks, and Cmd/Ctrl/Shift-clicks open natively in the browser.
- **Downloads and external links** — links with `rel="external"`, a `download` attribute, or a cross-origin URL bypass the router.
- **Unmatched URLs and POST forms** — URLs that match no route and `<form method="post">` submissions fall through to standard browser navigation.
- **Same-page hash jumps** — `#hash` links on the current URL scroll to the target element without re-running guards or `data`.

## Building URLs with href

Hardcoding URL paths scatters route structure across templates and makes refactoring fragile. Call [`href()`](/api/router/#href) with a route name and a flat arguments object so path patterns stay in one place:

```js
import { href } from 'nav-router';

// Path parameters fill segments; remaining keys serialize as query parameters
href('issues', { org: 'acme', status: 'closed', page: 2 });
// => '/projects/acme/issues?status=closed&page=2'

// Default query values are omitted; Boolean flags serialize as bare keys
href('issues', { org: 'acme', status: 'open', archived: true });
// => '/projects/acme/issues?archived'
```

- **Flat argument splitting** — keys declared as `:params` on the target route fill path segments and throw if a required value is missing, while every other key becomes a query parameter.
- **Clean query strings** — values matching their declared `default` are omitted, `Boolean` flags serialize as `?archived`, and `base` is prepended.
- **Query carry-over and hashes** — pass `{ keepQuery: true }` as the third argument to preserve active query values, or `{ hash: 'comments' }` to append `#comments`.

## Programmatic navigation

Import navigation helpers from `nav-router` or your framework package to move between pages from event handlers and form actions:

```js
import { back, navigate, reload, replace, update } from 'nav-router';

// Navigate to a route and optionally wait for data and rendering to finish
await navigate('member', { org: 'acme', id: 42 }).finished;

// Replace the current history entry instead of pushing a new one
replace('onboarding-complete');

// Merge parameter or query changes into the current URL in place
update({ status: 'closed', q: undefined });

// Re-run guards and data after saving changes on the server
await reload().finished;

// Step back inside your app, or fall back when opened directly in a new tab
back('projects', { org: 'acme' });
```

- **[`update()`](/api/update/)** — merges keys into the current route's parameters and query string using `history: 'replace'` while keeping scroll and focus untouched. Pass `undefined` to remove a key.
- **[`reload()`](/api/router/#reload)** — re-runs `identity`, guards, and `data` for the current URL without a full browser refresh.
- **[`back()`](/api/router/#back)** — steps back when `router.canGoBack` is `true`, meaning the previous history entry belongs to this router. When someone opens a deep link in a new tab or arrives from another site, it navigates to your fallback route instead; try it in the [Back and forward](/examples/back-and-forward/) playground.

## Styling active links

Highlight a parent navigation item while any child route beneath it is open with [`isActive()`](/api/is-active/), or match only the exact leaf page with [`isCurrent()`](/api/is-active/#iscurrent):

:::truth
| Call | On /settings | On /settings/billing |
| --- | --- | --- |
| `isActive('settings')` | true | true |
| `isCurrent('settings')` | true | false |
| `isCurrent('billing')` | false | true |
:::

Pass an arguments object as the second parameter when a link should only highlight for specific route values. Each framework updates active link state in its own idiom:

```js for="core" label="Vanilla JS"
// nav.js
import { isActive } from 'nav-router';

router.subscribe(() => {
  document.querySelector('[data-nav="settings"]')
    ?.classList.toggle('active', isActive('settings'));
});
```

```jsx for="react" label="React"
// Menu.jsx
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

```jsx for="preact" label="Preact"
// NavLink.jsx
import { href, isActive, useRouter } from '@nav-router/preact';

export function NavLink({ to, args, children }) {
  const active = useRouter(() => isActive(to, args));
  return (
    <a href={href(to, args)} class={active ? 'active' : undefined}>
      {children}
    </a>
  );
}
```

```jsx for="solid" label="Solid"
// NavLink.jsx
import { href, isActive } from '@nav-router/solid';

export function NavLink(props) {
  return (
    <a href={href(props.to, props.args)} class={isActive(props.to, props.args) ? 'active' : undefined}>
      {props.children}
    </a>
  );
}
```

```vue for="vue" label="Vue"
<!-- Menu.vue -->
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

```svelte for="svelte" label="Svelte"
<!-- Menu.svelte -->
<script>
  import { href, isActive } from '@nav-router/svelte';
</script>

<nav>
  <a href={href('member', { id: 42 })} class:active={isActive('member', { id: 42 })}>
    Profile
  </a>
  <a href={href('settings')} class:active={isActive('settings')}>Settings</a>
</nav>
```

In TypeScript, type custom link components with `LinkTo` so route names and their required `args` are checked together at every call site:

```ts for="core" label="Vanilla JS"
// nav-link.ts
import { href, isActive, type LinkTo } from 'nav-router';

export function navLinkState({ to, args }: LinkTo) {
  return {
    href: href(to, args),
    active: isActive(to, args),
  };
}
```

```tsx for="react" label="React"
// Tab.tsx
import { NavLink, type NavLinkProps } from '@nav-router/react';

export const Tab = (props: NavLinkProps) => (
  <li className="tab">
    <NavLink {...props} />
  </li>
);
```

```tsx for="preact" label="Preact"
// NavLink.tsx
import { href, isActive, useRouter, type LinkTo } from '@nav-router/preact';
import type { ComponentChildren } from 'preact';

export function NavLink({ to, args, children }: LinkTo & { children?: ComponentChildren }) {
  const active = useRouter(() => isActive(to, args));
  return (
    <a href={href(to, args)} class={active ? 'active' : undefined}>
      {children}
    </a>
  );
}
```

```tsx for="solid" label="Solid"
// NavLink.tsx
import { href, isActive, type LinkTo } from '@nav-router/solid';
import type { JSX } from '@solidjs/web';

export function NavLink(props: LinkTo & { children?: JSX.Element }) {
  return (
    <a href={href(props.to, props.args)} class={isActive(props.to, props.args) ? 'active' : undefined}>
      {props.children}
    </a>
  );
}
```

```ts for="vue" label="Vue"
// tab.ts
import { NavLink, type NavLinkProps } from '@nav-router/vue';
import { type FunctionalComponent, h } from 'vue';

export const Tab: FunctionalComponent<NavLinkProps> = (props, { slots }) =>
  h('li', { class: 'tab' }, h(NavLink, props, slots));

Tab.inheritAttrs = false;
```

```svelte for="svelte" label="Svelte"
<!-- NavLink.svelte -->
<script lang="ts">
  import { href, isActive, type LinkTo } from '@nav-router/svelte';
  import type { Snippet } from 'svelte';

  let { to, args, children }: LinkTo & { children?: Snippet } = $props();
</script>

<a href={href(to, args)} class:active={isActive(to, args)}>
  {@render children?.()}
</a>
```

:::for[vue]
The link is a function because Vue's compiler can't read `NavLinkProps` or `LinkTo` inside `defineProps()`.
:::

## Scroll and focus

Moving to a new page scrolls to the top of the window or the target hash and resets focus once the view renders. Changing query parameters on the current route keeps scroll and focus in place so filter inputs never jump.

Pass `resetScroll` or `resetFocus` to [`navigate()`](/api/router/#navigate) when a query change should jump back to the top, such as stepping to the next page of results:

```js
navigate('members', { page: 2 }, { resetScroll: true });
```

On Back and Forward navigation, the browser restores window scroll position automatically. List inner scroll containers in `restoreScroll` so the router saves and restores their scroll offsets too:

```js title="app.js"
import { createRouter } from 'nav-router';
import { routes } from './routes.js';

export const router = createRouter({
  mount: '#app',
  restoreScroll: ['.sidebar', '.main-pane'],
  routes,
});
```

Loading records in your route [`data`](/guides/loading-data/) loader ensures full page height exists before scroll restores. When a view fetches rows after mounting instead, return a readiness promise from `onRender` during history traversal:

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

Settle that promise even if the request fails so the navigation does not stay pending. Clicking another link meanwhile still navigates immediately.
