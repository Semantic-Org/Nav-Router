---
title: update()
kind: function
lede: Merges parameter or query changes into the current URL without resetting scroll or focus.
import: import { update } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `update()` :kind[function]

```js signature
update(args?, options?)
```

Replaces the current URL with `args` merged into the active parameters and query string, keeping scroll position and focus in place.

- **Remove a key** — Pass `undefined` to delete a key or reset a declared parameter to its default. Query values set to `null` or matching their default are omitted from the URL.
- **Repeated keys stay** — Undeclared repeated query keys like `?tag=ui&tag=bug` keep existing values unless overwritten in `args`.
- **In-place history** — Replaces the active history entry; to push a new entry instead, call [`navigate()`](/api/router/#navigate) with `keepQuery: true`.
- **Controlled inputs in React** — Bind search fields to `(r.pending ?? r.current)?.query`, as shown in [Binding a search input to the query](/guides/react/components/#binding-a-search-input-to-the-query).

**Parameters**

```params
- name: args
  type: object
  default: "{}"
  description: Path parameters and query values to merge into the current route. Set a key to `undefined` to remove it.
- name: options
  type: object
  default: "{}"
  description: Optional navigation metadata forwarded to [`navigate()`](/api/router/#navigate).
  options:
    - name: state
      type: unknown
      description: Structured-cloneable history entry state. Preserves existing entry state when omitted.
    - name: info
      type: unknown
      description: Ephemeral value passed on `NavigateEvent.info`.
    - name: hash
      type: string
      description: URL fragment without the leading `#`.
    - name: absolute
      type: boolean
      default: "false"
      description: Prepends `location.origin` to the target URL.
```

**Returns**

```returns
type: "PromiseLike<void> & { committed: Promise<void>, finished: Promise<void> }"
description: "`await` it to go on when the page has settled, or at once while another page is landing. It never throws. `committed` settles with the URL and `finished` with the page. Do not `await update().finished` inside `onRender`, since `onRender` holds the landing navigation open until it returns."
```

```js title="filters.js"
import { update } from 'nav-router';

function onSearchInput(text) {
  update({ q: text || undefined, page: undefined });
}

function onTabSelect(tab) {
  update({ tab });
}

function onPageChange(page) {
  update({ page });
}
```
:::
