---
title: Query params
description: 'Filter a task list with coerced query parameters and toggle view options in place with `update()`.'
tabs: [routes.js, app.js]
try:
  - 'Click **Done** and **All** to switch `?status=` and filter the task list.'
  - 'Click **Compact** to add `&compact` in place with `update()` and switch the layout density.'
  - 'Click **Show details** to clear the boolean flag from the URL.'
related:
  - { title: Routes and params, href: /guides/routes-and-params/#typed-params-and-query-specs }
---

A route's `query` schema coerces types, applies defaults, and validates `allowed` values before views or loaders read them.

`update()` replaces query parameters on the current history entry in place while preserving scroll position and input focus, omitting keys equal to their default.
