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
  description: Unique route name used by navigation and matching helpers. Object keys in `routes` set each route's name unless overridden.
- name: id
  type: string
  default: "name || path"
  description: "Explicit route identifier. Unnamed index routes default to `${parent.id}:index`."
- name: path
  type: string
  default: "parent?.path ?? '/'"
  description: URL pattern starting with `'/'`. Supports `:param` segments, optional parameters, and a trailing wildcard; child paths must start with their parent path.
- name: params
  type: object
  default: "{}"
  description: Coercion, defaults, and constraints for `:param` segments, inherited by child routes. Failed validation skips the route so sibling routes can match.
- name: query
  type: object
  default: "{}"
  description: Coercion, defaults, and constraints for search parameters, inherited by child routes. Invalid values reset to their default, and changing a declared key re-runs `data`.
```

### Parameter and query specs

Each entry accepts a type constructor, a default value, or a spec object. Wrapping a query type in brackets such as `[String]` collects repeated keys into an array and drops invalid items.

```params
- name: type
  type: "String | Number | Boolean | Date | [String]"
  description: Coerces URL strings before guards, `data`, and views run. Inferred from `default` or the first allowed value when omitted.
- name: default
  type: "string | number | boolean | Date | Array"
  description: Fallback value when an optional parameter or query key is absent, or when a query value fails validation. Array query keys default to `[]`.
- name: allowed
  type: "Array<string | number | boolean | Date>"
  description: Accepted values. Routes with explicit allowed values rank above bare `:param` segments.
- name: validator
  type: "(value) => boolean"
  description: Predicate called with the coerced value. Returning `false` skips a path match or resets a query key to its default.
- name: load
  type: boolean
  default: "true"
  description: Query keys only. Set `false` for view-only keys like an active tab so changes skip `data` and title hooks.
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

View options accept a component, DOM render function, [`lazy()`](/api/lazy/) loader, Promise, or module with a default export.

```params
- name: view
  type: "Component | ((context) => Node | string) | Lazy"
  description: Page content rendered when this route is the active leaf. Receives route parameters, query values, loaded `data`, user, and page state.
- name: layout
  type: "Component | ((context) => Node | string) | Lazy"
  description: Persistent wrapper rendered while this route or any nested route is active. Child views mount into its default `<slot>` or `children` prop.
- name: slots
  type: "Record<string, View | null | false>"
  description: Named views projected into matching ancestor layout slots. Deeper active routes override ancestor slots, while `null` or `false` restores fallback content.
- name: statusViews
  type: object
  description: Fallback views inherited down the route tree, where `null` clears an inherited view. Status views receive the route that stopped navigation.
  options:
    - name: loading
      type: View
      description: Shown after `loadingDelay` during slow navigations inside active ancestor layouts. In-place reloads and query updates keep the current page visible instead.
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
  description: Nested child routes and sections, passed as an array or named object. Entries with child routes, an index, or a `layout` alone become sections.
- name: title
  type: "string | ((context) => string | null | Promise<string | null>)"
  description: Sets the active page title and `document.title`. Functions run after data loads and receive resolved ancestor `titles`, nearest first.
```

## Data and guards

```params
- name: data
  type: "object | ((context) => object | Promise<object>)"
  description: Loads route data in parallel before rendering, with ancestor data available via `await context.parent()`. Return `context.notFound()` to render the not-found view; see [Loading data](/guides/loading-data/).
- name: cache
  type: "boolean | ((context) => boolean)"
  description: Controls data reuse across navigations. Omit to reuse while active with unchanged inputs, set `true` to keep across history visits, or see [Keeping data longer](/guides/loading-data/#keeping-data-longer).
  options:
    - name: changed
      type: boolean
      description: True when the route's parameters, declared query keys, or `user` changed since the last load.
    - name: changes
      type: "{ params, query, user }"
      description: Boolean flags indicating whether parameters, query keys, or `user` changed.
    - name: previous
      type: "{ params, query, data, user, url, at }"
      description: Snapshot from the last load, including `data`, inputs, URL, and the `at` timestamp.
    - name: active
      type: boolean
      description: True when the route is mounted on the rendered page.
    - name: navigationType
      type: "'push' | 'replace' | 'traverse'"
      description: History movement type. Cache functions also receive parameters, query values, `url`, and `user`, and are skipped on explicit reloads.
- name: redirect
  type: "string | Route | ((context) => string | Route | null | undefined | Promise<string | Route | null | undefined>)"
  description: Redirects to a route name, `Route`, or path before permission checks and data loaders run, forwarding matching path parameters. Return `null` to continue.
- name: permission
  type: "boolean | ((context) => boolean | Promise<boolean>)"
  description: Access guard evaluated top-down after redirects. Returning `false` sends signed-out users to `signInRoute` or renders the forbidden view.
```

## Lifecycle callbacks

Callbacks receive route parameters, query values, loaded data, the previous page, a route abort signal, and scoped timer helpers.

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

Custom fields such as `meta` for the [head plugin](/plugins/head/) are copied onto the [`Route`](/api/route/) instance.
