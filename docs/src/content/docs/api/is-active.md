---
title: isActive()
kind: function
lede: Checks whether a route matches the committed URL or one of its active parent sections.
import: import { isActive, isCurrent } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `isActive()` :kind[function]

```js signature
isActive(target, args?)
```

Checks whether the target route is anywhere in the committed URL's active route chain, including parent sections. Use it for section links that stay highlighted on child pages.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Named route or [`Route`](/api/route/) instance to test rather than a URL path string.
- name: args
  type: "object | null"
  default: "null"
  description: Subset of path parameters or query values that must match `router.current`. Omitted keys are ignored.
```

**Returns**

```returns
type: boolean
description: True when the route is active on the committed URL and all supplied parameters match.
```
:::

:::entry
### `isCurrent()` :kind[function]

```js signature
isCurrent(target, args?)
```

Checks whether the target route is the exact leaf route for the committed URL, resolving a section name to its index route. Use it for `aria-current="page"` or sub-navigation links that should not highlight on deeper child routes.

Accepts the same target and parameter arguments as [isActive()](#isactive).
:::

## Comparing isActive() and isCurrent()

Suppose a team section at `/teams/:org` has an index page and a nested members route. At `/teams/acme/members`, each helper returns:

:::truth
| Target | Args | isActive | isCurrent |
| --- | --- | --- | --- |
| `'team'` | — | true | false |
| `'team'` | `{ org: 'acme' }` | true | false |
| `'team'` | `{ org: 'globex' }` | false | false |
| `'members'` | — | true | true |
| `'members'` | `{ org: 'acme' }` | true | true |
| `'members'` | `{ org: 'globex' }` | false | false |
:::

## Highlighting navigation links

Both helpers read `router.current`, so active states update as soon as a URL commits while route data loads.

```js for="core" title="nav.js"
import { href, isActive, isCurrent } from 'nav-router';

export function TeamNav({ org }) {
  return `
    <nav>
      <a
        href="${href('team', { org })}"
        class="${isActive('team', { org }) ? 'active' : ''}"
        ${isCurrent('team', { org }) ? 'aria-current="page"' : ''}
      >
        Overview
      </a>
      <a
        href="${href('members', { org })}"
        ${isCurrent('members', { org }) ? 'aria-current="page"' : ''}
      >
        Members
      </a>
    </nav>
  `;
}
```

```jsx for="react" title="nav.jsx"
import { href, isActive, isCurrent, useRouter } from '@nav-router/react';

export function TeamNav({ org }) {
  const inTeam = useRouter(() => isActive('team', { org }));
  const onOverview = useRouter(() => isCurrent('team', { org }));
  const onMembers = useRouter(() => isCurrent('members', { org }));

  return (
    <nav>
      <a
        href={href('team', { org })}
        className={inTeam ? 'active' : undefined}
        aria-current={onOverview ? 'page' : undefined}
      >
        Overview
      </a>
      <a
        href={href('members', { org })}
        aria-current={onMembers ? 'page' : undefined}
      >
        Members
      </a>
    </nav>
  );
}
```

```tsx for="solid" title="nav.tsx"
import { href, isActive, isCurrent } from '@nav-router/solid';

export function TeamNav(props: { org: string }) {
  return (
    <nav>
      <a
        href={href('team', { org: props.org })}
        class={{ active: isActive('team', { org: props.org }) }}
        aria-current={isCurrent('team', { org: props.org }) ? 'page' : undefined}
      >
        Overview
      </a>
      <a
        href={href('members', { org: props.org })}
        aria-current={isCurrent('members', { org: props.org }) ? 'page' : undefined}
      >
        Members
      </a>
    </nav>
  );
}
```

```vue for="vue" title="TeamNav.vue"
<script setup>
import { href, isActive, isCurrent } from '@nav-router/vue';

defineProps(['org']);
</script>

<template>
  <nav>
    <a
      :href="href('team', { org })"
      :class="{ active: isActive('team', { org }) }"
      :aria-current="isCurrent('team', { org }) ? 'page' : undefined"
    >
      Overview
    </a>
    <a
      :href="href('members', { org })"
      :aria-current="isCurrent('members', { org }) ? 'page' : undefined"
    >
      Members
    </a>
  </nav>
</template>
```

```svelte for="svelte" title="TeamNav.svelte"
<script>
  import { href, isActive, isCurrent } from '@nav-router/svelte';

  let { org } = $props();
</script>

<nav>
  <a
    href={href('team', { org })}
    class:active={isActive('team', { org })}
    aria-current={isCurrent('team', { org }) ? 'page' : undefined}
  >
    Overview
  </a>
  <a
    href={href('members', { org })}
    aria-current={isCurrent('members', { org }) ? 'page' : undefined}
  >
    Members
  </a>
</nav>
```

:::for[react]
Wrap active checks in [useRouter()](/api/react/#userouter) so persistent layouts and sibling components subscribe to URL commits, or render [`<NavLink>`](/api/react/#navlink) for menu links.
:::

:::for[preact]
Wrap active checks in [useRouter()](/api/preact/#userouter) so components subscribe to URL commits, or render [`<NavLink>`](/api/preact/#navlink) for menu links. On the [signals entry point](/api/preact/#signals), calling either helper in JSX tracks updates directly.
:::

:::for[solid]
Calling either helper inside JSX tracks signal updates on navigation. For menu links that set `aria-current`, render [`<NavLink>`](/api/solid/#navlink).
:::

:::for[vue]
Calling either helper inside a template or computed ref tracks URL updates. For menu links that set `aria-current`, render [`<NavLink>`](/api/vue/#navlink).
:::

:::for[svelte]
Calling either helper inside markup or a derived value tracks URL updates. For menu links that set `aria-current`, render [`<NavLink>`](/api/svelte/#navlink).
:::
