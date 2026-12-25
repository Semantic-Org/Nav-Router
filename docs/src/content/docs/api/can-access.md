---
title: canAccess()
kind: function
lede: Evaluates a route's permission guards to decide whether to show or enable navigation links.
import: import { canAccess } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `canAccess()` :kind[function]

```js signature
canAccess(target, args?)
```

Evaluates every permission guard from the root route down to the target route for the current user without navigating. Returns `true` when every guard along the chain allows entry or no guards are defined.

- **Ancestor chain** — Checks parent section guards before the route's own `permission` guard, matching navigation order.
- **Permissions only** — Skips `redirect` rules and route `data` loaders.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Route name or [`Route`](/api/route/) instance to test. Unmatched route names return `false`.
- name: args
  type: object
  default: "{}"
  description: "Path parameters and query values merged with route defaults and passed to each guard."
```

**Returns**

```returns
type: "boolean | Promise<boolean>"
description: A boolean when every guard along the route is synchronous, or a Promise when any guard is async.
```

**Example**

```js for="core" title="nav.js"
import { canAccess, href } from 'nav-router';

// Given a `billing` route with:
// permission: ({ user, params }) => user?.roles?.[params.org] === 'owner'
export function SettingsNav({ org }) {
  return `
    <nav>
      <a href="${href('profile', { org })}">Profile</a>
      ${canAccess('billing', { org })
        ? `<a href="${href('billing', { org })}">Billing</a>`
        : ''}
    </nav>
  `;
}
```

```jsx for="react" title="nav.jsx"
import { canAccess, href, useRouter } from '@nav-router/react';

// Given a `billing` route with:
// permission: ({ user, params }) => user?.roles?.[params.org] === 'owner'
export function SettingsNav({ org }) {
  const showBilling = useRouter(() => canAccess('billing', { org }));

  return (
    <nav>
      <a href={href('profile', { org })}>Profile</a>
      {showBilling && <a href={href('billing', { org })}>Billing</a>}
    </nav>
  );
}
```

```tsx for="solid" title="nav.tsx"
import { canAccess, href } from '@nav-router/solid';
import { Show } from 'solid-js';

// Given a `billing` route with:
// permission: ({ user, params }) => user?.roles?.[params.org] === 'owner'
export function SettingsNav(props: { org: string }) {
  return (
    <nav>
      <a href={href('profile', { org: props.org })}>Profile</a>
      <Show when={canAccess('billing', { org: props.org })}>
        <a href={href('billing', { org: props.org })}>Billing</a>
      </Show>
    </nav>
  );
}
```
:::

:::warning[Async permission guards]
An async guard returns a Promise, which is truthy in synchronous conditionals. Resolve the current user in [`identity`](/api/router/#settings) so permission guards stay synchronous.
:::
