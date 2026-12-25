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

Checks whether `target` is anywhere in the committed URL's active route chain, including parent sections around the current page. Use this helper for top-level or section links that stay highlighted on child pages.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Route name or [`Route`](/api/route/) instance to test. Pass a named route or route object rather than a URL path string.
- name: args
  type: "object | null"
  default: "null"
  description: Subset of path parameters or query values that must match `router.current`. Omitted keys are ignored.
```

**Returns**

```returns
type: boolean
description: True when the route is active on the committed URL and every supplied parameter matches.
```
:::

:::entry
### `isCurrent()` :kind[function]

```js signature
isCurrent(target, args?)
```

Checks whether `target` is the exact leaf route for the committed URL, resolving a section name to its index route when present. Use this helper for `aria-current="page"` or sub-navigation links that should not highlight on deeper child routes.

Accepts the same target and parameter arguments as [`isActive()`](#isactive).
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

Both helpers read `router.current`, so active states update as soon as a URL commits, even while slow route data is still loading.

```js for="core" label="nav.js"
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

```jsx for="react" label="nav.jsx"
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

```tsx for="solid" label="nav.tsx"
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

:::for[react]
A React layout re-renders once the next page is ready, and a component beside a [`<RouterView>`](/api/react/#routerview) does not. Wrap matching checks in [`useRouter()`](/api/react/#userouter) so links subscribe to URL updates, or render [`NavLink`](/api/react/#navlink).
:::

:::for[solid]
In Solid, `router.current` is backed by a signal, so calling either helper inside JSX updates the link on navigation. [`NavLink`](/api/solid/#navlink) makes both checks for a menu link.
:::
