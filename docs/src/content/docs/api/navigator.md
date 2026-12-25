---
title: Navigator
kind: class
lede: Connects a router to the browser Navigation API for link interception and history traversal.
import: import { Navigator, createNavigator } from 'nav-router'
updated: 2026-12-25
---

:::entry
### `createNavigator()` :kind[function]

```js signature
new Navigator(router)
createNavigator(router)
```

Wraps `window.navigation` for a router, intercepting matching same-origin navigations and tracking session history entries. Every router creates its own adapter; in application code, call navigation methods on [Router](/api/router/#navigation) instead.

When the Navigation API is unavailable, navigation and reload calls fall back to `window.location`.
:::

## Properties

| Property | Type | Description |
| --- | --- | --- |
| `router` | `Router` | Owning [`Router`](/api/router/) instance. |
| `attached` | `boolean` | `true` while listening to `window.navigation` and `pageshow` events. |
| `entry` | `NavigationHistoryEntry \| null` | Current browser history entry from `navigation.currentEntry`. |
| `entries` | `NavigationHistoryEntry[]` | Session history entries from `navigation.entries()`. |
| `activation` | `NavigationActivation \| null` | How the document was initially opened via `navigation.activation`. |
| `transition` | `object \| null` | Active intercepted navigation state, or `null` when idle. |
| `canGoBack` | `boolean` | `true` when the previous history entry is same-document and matches a route on `router`. |
| `canGoForward` | `boolean` | `true` when a forward history entry exists. |

## Lifecycle

:::entry
### `attach()` :kind[method]

```js signature
navigator.attach()
```

Subscribes to browser navigation events and syncs initial history entries. Called by [router.start()](/api/router/#start).
:::

:::entry
### `detach()` :kind[method]

```js signature
navigator.detach()
```

Removes browser event listeners registered during attachment. Called by [router.stop()](/api/router/#stop).
:::

## Navigation

:::entry
### `navigate()` :kind[method]

```js signature
navigator.navigate(url, options?)
```

Navigates to a formatted URL string and returns `{ committed, finished }` promises. Unlike [router.navigate()](/api/router/#navigate), it does not resolve route names or parameters.

**Parameters**

```params
- name: url
  type: string
  required: true
  description: Destination URL or pathname.
- name: options
  type: object
  default: "{}"
  description: Platform navigation options.
  options:
    - name: history
      type: "'auto' | 'push' | 'replace'"
      default: "'auto'"
      description: "'auto' replaces on the current URL and pushes otherwise. Replacing preserves existing entry state unless `state` is set."
    - name: state
      type: unknown
      description: Structured-cloneable history entry state.
    - name: info
      type: unknown
      description: Ephemeral value exposed on `NavigateEvent.info`.
    - name: resetScroll
      type: boolean
      default: "true, or false when only the query changes"
      description: Scrolls to the top or target `#hash` after navigation settles.
    - name: resetFocus
      type: boolean
      default: "true, or false when only the query changes"
      description: Resets focus after navigation settles.
```
:::

:::entry
### `reload()` :kind[method]

```js signature
navigator.reload(options?)
```

Reloads the current URL in the same document while preserving scroll, focus, and history state unless overridden.
:::

:::entry
### `back()` :kind[method]

```js signature
navigator.back(fallbackUrl?)
```

Steps back one history entry when `canGoBack` is true, or pushes `fallbackUrl` when no prior router entry exists. Defaults to the router's base path.
:::

:::entry
### `forward()` :kind[method]

```js signature
navigator.forward()
```

Steps forward one history entry when `canGoForward` is true.
:::

:::entry
### `traverseTo()` :kind[method]

```js signature
navigator.traverseTo(key, options?)
```

Jumps to the session history entry matching `key`, passing optional metadata to the navigation event.
:::

## Interception

:::entry
### `shouldIntercept()` :kind[method]

```js signature
navigator.shouldIntercept(event)
```

Returns `true` when the router can intercept a `NavigateEvent`, skipping downloads, non-GET forms, cross-origin URLs, browser reloads, and [external links](#isexternallink).
:::

:::entry
### `isExternalLink()` :kind[method]

```js signature
navigator.isExternalLink(event)
```

Returns `true` when the source element carries `rel="external"` so same-origin links can trigger a full browser navigation.
:::
