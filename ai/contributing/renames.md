---
title: Renames
description: Names that were changed in this repo, what replaced each and why, so the next name is chosen the same way. Local to nav-router. The general lessons are in legibility-lessons.md.
---

# Renames

Names that were changed here, what replaced each, and the reason. Read it before naming anything in `src/` or `integrations/`. The general lessons are in [`legibility-lessons.md`](legibility-lessons.md). These are the cases from this codebase.

Add a row when the maintainer asks for a rename or agrees to one, with the reason in a few words.

## The Lifecycle Has One Word for Each Moment

| Moment | The word | Replaced |
|---|---|---|
| A view exists | created | |
| It was given a new context | updated | told |
| Its framework put it in the document | rendered | drawn, mounted |
| Its framework removed it | destroyed | ended, left, unmounted |
| It threw | errored | `fail` |

"Mount" is the act of attaching to an element, as in the `mount` option. Nothing in the lifecycle is mounted or unmounted.

## 2026-12-27, the View Contract (#204)

| Before | After | Reason |
|---|---|---|
| `router.commitPage(write, event)` | `router.renderPage(write, event)` | "Commit" means the URL is set, as in `beforeCommit`, `afterCommit` and `commitRoute`. This step renders the page, and the app's hook is `onRender` |
| `router.renderPage(page, event)` | `router.renderView(page, event)` | It renders the page's own view, as `route.renderView(page)` does |
| `write`, the function `renderPage` is given | `setPage` | It assigns `router.page`, and `write` read as a write to the document. `set` is the verb for the router's state, as in `setPending` |
| `view.fail(error)` | `view.errored(error)` | It is called after the fact, as `rendered()` and `destroyed()` are |
| `router.top` | `router.rootView` | `top` reads as a position, and is a scroll offset in `navigator.js`. The word here is root, as in `router.root` |
| `created`, a local in `createView` | `viewInstance` | A name in the past tense implies the thing has happened, so `created.create()` reads as creating it twice |
| `rendered`, the argument of `updateView` and `destroyView` | `viewInstance` | The same. The view may not have rendered, and `rendered.isRendered` could be false |
| `view.ended` | `view.isDestroyed` | The lifecycle word is destroyed, and a boolean starts with `is` |
| `router.viewDestroyed(view)` | `router.onViewDestroyed(view)` | `onRouteDestroyed` is beside it |
| `static remade = true` | `static updatesInPlace = false` | A flag is named for the positive case, and `remade` needed a comment to be understood |
| `this.pendingRenders.length`, in a condition | `this.isRendering` | A condition states what is asked, not the list behind it |
| `atMount`, `inShadow`, `hydrating` | `isAtMount`, `isInShadow`, `isHydrating` | A boolean starts with `is` |
| `view.renders` | `view.renderCount` | It holds a count, and `renders` could be a list or a verb |
| `ViewClass`, a local in `prepareServerRouter` | `router.View` | The kind of view already has a name, and a suffix that repeats the type adds nothing |

Names that were replaced before they reached the repo:

| Proposed | Used | Reason |
|---|---|---|
| `router.drawn(number)` | `router.rendered()` | No framework calls a lifecycle moment drawn, and the app's hook is already `onRender`. The number duplicated the navigation's abort signal |
| `router.unmounted()` | `view.destroyed()` | It was the root view's destroyed moment under a second name |
| `fill(name, view)`, `empty(name, view)` | `fillSlot`, `emptySlot` | On `View` the class is the noun, so `create` needs none. A slot is not the class, so its methods name it |

## What They Have in Common

- **Use the word that is already here.** When a thing has a name in this codebase, the next method, field or comment about it uses that name. A second word for the same thing reads as a second thing. Most of the rows above replace a synonym.
- **A name in the past tense implies the thing has happened.** Name an instance for what it is.
- **A boolean starts with `is` or `has`.**
- **A condition states what is asked.** `if (this.isRendering)`, not the length of a list.
- **An instance of `View` is `viewInstance`** wherever `view` already names the app's component.
