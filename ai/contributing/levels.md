---
title: What Each Level Owns
description: Which file a change belongs in. What the navigator, a route, the router, the reactive router, a view, an integration and a plugin each own, and the questions that settle it.
---

# What Each Level Owns

| Level | Owns |
|---|---|
| `Navigator`, `src/navigator.js` | The platform: `window.navigation`, its events, its entries and the scroll position. It decides no route |
| `Route`, `src/route.js` | One route: its path, the types of its params and query, and its views, signal and timers while it's on the page |
| `Router`, `src/router.js` | A navigation: the match, the guards, the data, and the page they lead to. It asks each hook once per navigation |
| `ReactiveRouter`, `src/reactive-router.js` | The time between navigations: the page, params, query, user and data as values a framework can watch, which hook read which of them, and what a later answer does to the page that stands |
| `View`, `src/view.js` | One view in its slot: created, updated, destroyed |
| An integration, `integrations/` | The framework: how a signal is made and read, how a component is drawn, and the components an app imports |
| A plugin, `packages/plugins/` | What only some apps need. It wraps the router, and the router doesn't know it's there |

## Router or ReactiveRouter

**Could an app without signals ever run this line? If not, it's `ReactiveRouter`'s.**

React and Preact extend `Router`, and so does an app with no framework. Solid, Svelte, Vue and Preact with signals extend `ReactiveRouter`. A line in `Router` is loaded by all of them.

- A guard is asked on the way to a page: `Router`.
- The same guard answers again because a signal changed: `ReactiveRouter`, with everything that answer does to the page.

Where `Router` has to leave room, it has a method that `ReactiveRouter` overrides, as `createActiveRoute()` and `settleRoutes()` are.

The hooks are the one place where core carries something it never uses itself: `evaluateData()` and the three beside it take a `changed` that only `ReactiveRouter` hands in. Plugins and the development warnings wrap `Router.prototype`, so a later answer has to pass through `Router` for them to see it. A wrapper passes all four arguments on.

## ReactiveRouter or an Integration

Would a second framework need the same line? Then it's `ReactiveRouter`'s. An integration says how its framework makes a signal and draws a component.

## Core or a Plugin

If nearly every app needs it, it's core. If only some do, it's a plugin. See [`north-star.md`](north-star.md).
