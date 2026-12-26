---
title: Router
kind: class
lede: Matches URLs against your routes and renders the active page.
import: import { createRouter, Router } from 'nav-router'
size: core
updated: 2026-12-25
---

:::entry
### `router()` :kind[function]

```js signature
router(options?)
createRouter(options?)
new Router(options?)
```

Creates a router from root [route options](/api/route-options/) and the [settings](#settings) below. Also exported as `createRouter` for modules exporting their own router binding.

When using React, Preact, Solid, Vue, or Svelte, import `createRouter` from that framework's package instead.

```js for="core" title="app.js"
import { createRouter } from 'nav-router';

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  layout: () => '<nav><a href="/">Home</a></nav><main><slot></slot></main>',
  index: { view: () => '<h1>Home</h1>' },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: () => '<h1>Sign in</h1>' },
  ],
});

await app.start();
```

```jsx for="react" title="app.jsx"
import { createRouter } from '@nav-router/react';

function AppLayout({ children }) {
  return (
    <>
      <nav><a href="/">Home</a></nav>
      <main>{children}</main>
    </>
  );
}

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  layout: AppLayout,
  index: { view: () => <h1>Home</h1> },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: () => <h1>Sign in</h1> },
  ],
});

await app.start();
```

```tsx for="solid" title="app.tsx"
import { createRouter } from '@nav-router/solid';

function AppLayout(props) {
  return (
    <>
      <nav><a href="/">Home</a></nav>
      <main>{props.children}</main>
    </>
  );
}

const app = createRouter({
  mount: '#app',
  signInRoute: 'sign-in',
  layout: AppLayout,
  index: { view: () => <h1>Home</h1> },
  routes: [
    { name: 'sign-in', path: '/sign-in', view: () => <h1>Sign in</h1> },
  ],
});

await app.start();
```
:::

## Settings

Pass any of these settings when creating a router:

```params
- name: base
  type: string
  default: "''"
  description: Subpath prefix such as `'/docs'` when your app is not served at `'/'`.
- name: mount
  type: "string | Element | false"
  default: "'body'"
  description: Selector or element where the app renders, or `false` when mounted by a framework root.
- name: signInRoute
  type: "string | Route | null"
  default: "null"
  description: Route that signed-out users redirect to with `?returnTo=` when a permission guard denies access.
- name: identity
  type: "unknown | ((navigation) => unknown | Promise<unknown>)"
  default: "null"
  description: Value or async function that resolves `router.user` before guards run. Skipped when only the query string changes.
- name: user
  type: unknown
  default: "null"
  description: Initial value for `router.user`.
- name: loadingDelay
  type: "string | number"
  default: "'200ms'"
  description: Delay after a click before showing `statusViews.loading` on slow navigations. The URL commits as soon as either settles.
- name: loadingMin
  type: "string | number"
  default: "'100ms'"
  description: Minimum duration `statusViews.loading` stays visible once shown to prevent flicker.
- name: restoreScroll
  type: "string | string[] | null"
  default: "null"
  description: Selector or list of selectors for inner scroll containers to restore on Back and Forward. Window scroll restores by default.
- name: attachGlobal
  type: "string | false"
  default: "'router'"
  description: Global `window` property name for the started router, or `false` to disable.
- name: onRender
  type: "(page, event) => void | Promise<void>"
  default: "null"
  description: Called after each page or loading view renders.
- name: onChange
  type: "(router) => void"
  default: "null"
  description: Called whenever router state changes.
- name: onError
  type: "(error, context?) => void"
  default: "console.error"
  description: Called on uncaught errors in `data` loaders or views.
- name: dataChanged
  type: "(previous, next) => boolean"
  default: "!isEqual(next, previous)"
  description: Custom equality check for `user` and reactive `data` updates. By default, a key of `data` is unchanged when its plain objects, arrays and dates hold the same values. An object that a route hands out again when it loads counts as changed, since it may have been edited.
```

## Properties

| Property | Type | Description |
| --- | --- | --- |
| `page` | `object \| null` | Rendered page state, or `null` before the first render. |
| `current` | `object \| null` | Committed URL match. Moves ahead of `page` while slow route data loads. |
| `pending` | `object \| null` | In-flight navigation state, or `null` when idle. |
| `error` | `object \| null` | Last navigation error, cleared once a later navigation succeeds. |
| `user` | `unknown` | Current user read by guards, `data`, and views. Assigning a new value rechecks the active page. |
| `canGoBack` | `boolean` | `true` when the previous history entry matches a route on this router. |
| `canGoForward` | `boolean` | `true` when a forward history entry exists. |
| `entry` | `NavigationHistoryEntry \| null` | Current browser history entry. |
| `entries` | `NavigationHistoryEntry[]` | All session history entries. |
| `activation` | `NavigationActivation \| null` | How the document was initially opened. |
| `transition` | `object \| null` | Active platform navigation while one is in flight. |
| `root` | `Route` | Root [`Route`](/api/route/) of the route tree. |
| `config` | `object` | Resolved router settings. |
| `navigator` | `Navigator` | Underlying [`Navigator`](/api/navigator/) wrapper around `window.navigation`. |

## Lifecycle

:::entry
### `start()` :kind[method]

```js signature
await router.start()
```

Renders the current URL and begins intercepting links and history navigation. Resolves to the router once the initial page renders.
:::

:::entry
### `stop()` :kind[method]

```js signature
router.stop()
```

Unmounts rendered views and detaches navigation listeners.
:::

:::entry
### `subscribe()` :kind[method]

```js signature
const unsubscribe = router.subscribe(listener)
```

Calls `listener(router)` whenever router state changes and returns an unsubscribe function.
:::

## Defining routes

Declare routes in `createRouter()`, or add them dynamically before or after startup.

:::entry
### `index()` :kind[method]

```js signature
router.index(options)
```

Defines the root `'/'` page from [route options](/api/route-options/) and returns the new index [Route](/api/route/).
:::

:::entry
### `section()` :kind[method]

```js signature
router.section(options)
```

Groups child routes under a shared path prefix, layout, guard, or data loader, returning the new section [Route](/api/route/):

```js
const settings = app.section({ path: '/settings', layout: SettingsLayout });
settings.route({ name: 'profile', path: '/settings/profile', view: ProfileView });
settings.route({ name: 'billing', path: '/settings/billing', view: BillingView });
```
:::

:::entry
### `route()` :kind[method]

```js signature
router.route(options)
```

Adds a child route from [route options](/api/route-options/) and returns the new [Route](/api/route/).
:::

## Navigation

Every navigation method below is also exported as a standalone function that reads the active router.

:::entry
### `navigate()` :kind[method]

```js signature
router.navigate(target, args?, options?)
navigate(target, args?, options?)
```

Navigates to a route name, [Route](/api/route/) instance, or path. Keys in `args` fill matching path parameters while remaining keys serialize into the query string.

`await` the call to go on when the page has settled, be it the new page or its error view, or as soon as the user goes elsewhere. It never throws. The result also holds two promises, `committed` for the URL and `finished` for the page, and `finished` rejects when the navigation fails or is overtaken.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Route name, `Route` instance, or URL path.
- name: args
  type: object
  default: "{}"
  description: Path parameters and query values.
- name: options
  type: object
  default: "{}"
  description: Navigation options.
  options:
    - name: history
      type: "'auto' | 'push' | 'replace'"
      default: "'auto'"
      description: "'auto' pushes on a new URL and replaces on the current URL."
    - name: state
      type: unknown
      description: Structured-cloneable state stored on the history entry.
    - name: info
      type: unknown
      description: Ephemeral value passed on `NavigateEvent.info`.
    - name: hash
      type: string
      description: URL fragment without the leading `#`.
    - name: keepQuery
      type: boolean
      default: "false"
      description: Keeps current query parameters unless overridden in `args`.
    - name: absolute
      type: boolean
      default: "false"
      description: Prepends `location.origin` to the target URL.
    - name: resetScroll
      type: boolean
      default: "true, or false when only the query changes"
      description: Scrolls to the top or `#hash` on settle. Pass `true` on paginated query changes to scroll back to the top.
    - name: resetFocus
      type: boolean
      default: "true, or false when only the query changes"
      description: Resets focus once navigation settles.
```

```js
import { navigate } from 'nav-router';

navigate('member', { org: 'acme', id: 42, tab: 'activity' });
await navigate('/settings/profile', {}, { history: 'replace' });
```
:::

:::entry
### `replace()` :kind[function]

```js signature
replace(target, args?, options?)
```

Navigates like [navigate()](#navigate) while replacing the current history entry. To merge parameter or query updates in place without resetting scroll or focus, call [`update()`](/api/update/).
:::

:::entry
### `reload()` :kind[method]

```js signature
router.reload(options?)
reload(options?)
```

Re-runs guards and data loaders for the current URL in place, keeping scroll and focus unchanged.
:::

:::entry
### `invalidate()` :kind[method]

```js signature
router.invalidate(target?)
invalidate(target?)
```

Clears cached data for a route name or [Route](/api/route/) instance—including nested child routes when given a section—and reloads immediately if active. Clears all routes when omitted. `await` it to go on once the fresh data is on screen. While another page is loading, `await` goes on at once, and the data loads again when that page lands. See [Refreshing data after a mutation](/guides/loading-data/#refreshing-data-after-a-mutation).
:::

:::entry
### `back()` :kind[method]

```js signature
router.back(fallback?, args?)
back(fallback?, args?)
```

Steps back when the previous history entry belongs to this router, or navigates to `fallback` when none exists. Defaults to the base path so Back buttons stay within your app.
:::

:::entry
### `forward()` :kind[method]

```js signature
router.forward()
forward()
```

Steps forward one history entry when `canGoForward` is true.
:::

:::entry
### `traverseTo()` :kind[method]

```js signature
router.traverseTo(key, options?)
traverseTo(key, options?)
```

Jumps to a session history entry in `router.entries` by key.
:::

## URLs and matching

:::entry
### `href()` :kind[method]

```js signature
router.href(target, args?, options?)
href(target, args?, options?)
```

Builds a URL from a route name, [Route](/api/route/) instance, or path, omitting default query values. Route names and `Route` instances have `base` prepended; a literal path is used as written, so it must include `base`. Boolean `true` query keys serialize as bare flags.

**Parameters**

```params
- name: target
  type: "string | Route"
  required: true
  description: Route name, `Route` instance, or URL path.
- name: args
  type: object
  default: "{}"
  description: Path parameters and query values. Array values repeat the key for each item.
- name: options
  type: "{ hash?: string, keepQuery?: boolean, absolute?: boolean }"
  default: "{}"
  description: Optional URL fragment, query preservation, or origin prefix settings.
```

```js
import { href } from 'nav-router';

href('member', { org: 'acme', id: 42 });
// => '/teams/acme/members/42'

href('issues', { org: 'acme', status: 'closed', archived: true });
// => '/projects/acme/issues?status=closed&archived'
```
:::

:::entry
### `match()` :kind[method]

```js signature
router.match(url)
match(url)
```

Matches a URL without navigating, returning `{ route, url, params, query }` alongside the active `routes` array, or `null` when unmatched.
:::

## Active instance

:::entry
### `getRouter()` :kind[function]

```js signature
getRouter()
setRouter(instance)
```

Returns the active router registered on startup, or assigns one explicitly with `setRouter()` for unit tests and multi-router pages.
:::
