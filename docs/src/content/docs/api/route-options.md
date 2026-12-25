---
title: Route options
lede: Configures URL matching and page rendering for any route or section in your route tree.
updated: 2026-12-25
---

Pass these options when defining a route or section in [`createRouter()`](/api/router/#router) or [`route()`](/api/route/#route). Top-level route options configure the root route alongside [router settings](/api/router/#settings).

## Identity and matching

```params
- name: name
  type: string
  description: Unique route name used by navigation and matching helpers. Object keys in `routes` set each route's name automatically unless overridden.
- name: id
  type: string
  default: "name || path"
  description: "Explicit route identifier. Unnamed index routes default to `${parent.id}:index`."
- name: path
  type: string
  default: "parent?.path ?? '/'"
  description: URL pattern starting with `'/'`. Supports named `:param` segments, optional parameters, and a trailing catch-all wildcard; child paths must start with their parent path.
- name: params
  type: object
  default: "{}"
  description: Type coercion, default values, and constraints for `:param` segments, inherited by child routes. Failed validation skips the route so sibling routes can match.
- name: query
  type: object
  default: "{}"
  description: Type coercion, default values, and constraints for search parameters, inherited by child routes. Invalid values reset to their default, and changing a declared key re-runs `data`.
```

### Parameter and query specs

Each entry accepts a type constructor, a default value, or a spec object. Wrapping a query type in brackets like `[String]` collects repeated URL keys into an array, filtering out items that fail validation.

```params
- name: type
  type: "String | Number | Boolean | Date | [String]"
  description: Coerces URL strings before guards, `data`, and views run. Inferred from `default` or the first allowed value when omitted.
- name: default
  type: "string | number | boolean | Date | Array"
  description: Fallback value when an optional parameter or query key is absent, or when a query value fails validation. Array query keys default to `[]`.
- name: allowed
  type: "Array<string | number | boolean | Date>"
  description: List of accepted values. Routes with explicit allowed values rank above bare `:param` segments.
- name: validator
  type: "(value) => boolean"
  description: Predicate called with the coerced value. Returning `false` skips a path match or resets a query key to its default.
- name: load
  type: boolean
  default: "true"
  description: Query keys only. Set `false` for view-only keys like an active tab so changes do not re-run `data` or title hooks.
```

```js title="routes.js"
{
  name: 'issues',
  path: '/projects/:org/issues/:number?',
  params: {
    number: Number,
  },
  query: {
    status: { default: 'open', allowed: ['open', 'closed'] },
    page: { type: Number, default: 1, validator: (n) => n >= 1 },
    archived: false,
    label: [String],
  },
}
```

## Rendering and nesting

Every view option below accepts a component, a DOM render function, a [`lazy()`](/api/lazy/) loader, a Promise, or a module with a default export.

```params
- name: view
  type: "Component | ((context) => Node | string) | Lazy"
  description: Page content rendered when this route is the active leaf. Receives route parameters, query values, loaded `data`, user, and page state.
- name: layout
  type: "Component | ((context) => Node | string) | Lazy"
  description: Persistent wrapper rendered while this route or any child route beneath it is active. Child views render into its default `<slot>` or framework `children` prop.
- name: slots
  type: "Record<string, View | null | false>"
  description: Named views projected into matching ancestor layout slots. Deeper active routes override ancestor slots, while `null` or `false` restores fallback content.
- name: statusViews
  type: object
  description: Fallback views inherited down the route tree, where `null` clears an inherited view. Status views receive the route that stopped navigation.
  options:
    - name: loading
      type: View
      description: Shown `loadingDelay` after a click while slow route data loads, inside active ancestor layouts. A page that loads again, after a change of its query or a save, stays on screen instead.
    - name: notFound
      type: View
      description: Shown when no route matches the URL or when a data loader returns `notFound()`.
    - name: forbidden
      type: View
      description: Shown when a permission guard denies access and `signInRoute` does not redirect.
    - name: error
      type: View
      description: Shown when data loading or view rendering throws an uncaught error.
- name: index
  type: RouteOptions
  description: Child leaf route matched when the URL equals this node's own `path`.
- name: routes
  type: "RouteOptions[] | Record<string, RouteOptions>"
  description: Nested child routes and sections, passed as an array or a named object. Entries with child routes, an index, or a `layout` alone become sections.
- name: title
  type: "string | ((context) => string | null | Promise<string | null>)"
  description: Sets the active page title and `document.title`. Functions run after data loads and receive resolved ancestor `titles`, nearest first.
```

## Data and guards

```params
- name: data
  type: "object | ((context) => object | Promise<object>)"
  description: Loads route data in parallel before rendering, with ancestor data available via `await context.parent()`. Return `context.notFound()` to show the not-found view; see [Loading data](/guides/loading-data/).
- name: cache
  type: "boolean | ((context) => boolean)"
  description: Controls data reuse across navigations. Omit to reuse while active with unchanged inputs, set `true` to keep across history visits, or see [Keeping data longer](/guides/loading-data/#keeping-data-longer).
  options:
    - name: changed
      type: boolean
      description: True when the route's parameters, declared query keys, or `user` changed since the last load.
    - name: changes
      type: "{ params, query, user }"
      description: Object of boolean flags indicating whether parameters, query keys, or `user` changed.
    - name: previous
      type: "{ params, query, data, user, url, at }"
      description: Snapshot from the last load, including `data`, inputs, URL, and the `at` timestamp.
    - name: active
      type: boolean
      description: True when the route is currently mounted on the rendered page.
    - name: navigationType
      type: "'push' | 'replace' | 'traverse'"
      description: History movement type. Cache functions also receive route parameters, query values, `url`, and `user`, and do not run on explicit reloads.
- name: redirect
  type: "string | Route | ((context) => string | Route | null | undefined | Promise<string | Route | null | undefined>)"
  description: Redirects to a route name, `Route`, or path before permission checks and data loaders run, forwarding matching path parameters. Return `null` to continue.
- name: permission
  type: "boolean | ((context) => boolean | Promise<boolean>)"
  description: Access guard evaluated top-down after redirects. Returning `false` sends signed-out users to `signInRoute` or renders the forbidden status view.
```

## Lifecycle callbacks

Each callback receives route parameters, query values, loaded route data, the previous page, a route abort signal, and route-scoped timer helpers.

```params
- name: onCreated
  type: "(context) => void"
  description: Called after the route enters the active page and mounts its views.
- name: onUpdated
  type: "(context) => void"
  description: Called when an active route updates after its parameters, declared query keys, user, or `data` change.
- name: onDestroyed
  type: "(context) => void"
  description: Called in leaf-to-ancestor order right before the route unmounts its views and aborts `abortSignal`.
```

```js title="routes.js"
{
  name: 'deployments',
  path: '/projects/:org/deployments',
  onCreated({ router, interval }) {
    interval(() => router.reload(), 15_000);
  },
}
```

Custom properties on a route options object, such as `meta` for the [head plugin](/plugins/head/), are copied directly onto the [`Route`](/api/route/) instance.
