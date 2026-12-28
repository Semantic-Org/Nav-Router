---
title: Renames
description: The verbs this repo uses and what each is for, and the names that were changed here with the reason for each, so the next name is chosen the same way. Local to nav-router. The general lessons are in legibility-lessons.md.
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

## Verbs

Each verb has one job in `src/`. Use the one that fits before choosing another.

| Verb | Used for | Examples |
|---|---|---|
| `is`, `has`, `can`, `should` | A boolean | `isRendered`, `hasSlotBelow`, `canGoBack`, `shouldIntercept` |
| `get` | Returns a value from what the router already holds | `getData`, `getTitles`, `getStatusView` |
| `set` | Assigns the router's own state | `setPending`, `setRouteData`, `setPage` |
| `write` | Writes outside the router: the document or a reactive cell | `writeTitle`, `writeLive` |
| `create`, `update`, `destroy` | The lifecycle: makes a thing, gives it new values, ends it | `createView`, `updateView`, `destroyView` |
| `render` | Puts something on screen | `renderPage`, `renderView`, `renderSlots` |
| `fill`, `empty` | A slot | `fillSlot`, `emptySlot` |
| `find` | Searches for something that may not be there | `findLayout`, `findSlotElement` |
| `resolve` | Turns a lazy, optional or async value into the final one | `resolveView`, `resolveStatusView`, `resolveIdentity` |
| `evaluate` | Calls one of a route's hooks with its context | `evaluateData`, `evaluatePermission` |
| A past participle | Something happened, and the level below calls this to report it | `intercepted`, `settled`, `entryChanged`, `routeAdded`, `rendered`, `destroyed` |
| `on` | A callback run when something happened: the app's, a route's, or an event listener | `onRender`, `onRouteCreated`, `onNavigate` |

## A Report or a Callback

Both are called when something happened. One question separates them: who wrote the code that runs?

**A report.** One level of core calls a method on the level above, and core wrote its body. It is named for what happened, as a past participle, with the subject first when it concerns another object.

| Caller | Report |
|---|---|
| The navigator, on the router | `intercepted(matched, event)`, `settled(event)`, `entryChanged(entry, event)` |
| A route, on the router | `routeAdded()` |
| A view kind, on its view | `rendered()`, `destroyed()`, `errored(error)` |
| A view, on the router | `viewDestroyed(view)` |

**A callback.** Someone else supplied the function, and it is called when something happens. It starts with `on`.

| Supplied by | Callback |
|---|---|
| The app | `onRender`, `onError`, `onChange` |
| A route | `onCreated`, `onUpdated`, `onDestroyed`, which the router calls through `onRouteCreated(route, context)` and the two beside it |
| The navigator, as an event listener | `onNavigate`, `onEntryChange` |

Two checks at the call site:

- **Direction.** A report goes from a lower level of core to a higher one. A callback goes to code the router does not own, or is the function handed to an event source.
- **How it reads.** `router.settled(event)` reads as a statement: the navigation settled. `this.onRender?.(page, event)` calls whoever registered.

`router.onViewDestroyed(view)` was wrong for this reason. `onRouteDestroyed` beside it calls a route's callback. A view calling the router after it was destroyed is a report.

## What a Logged Router Shows

A developer who logs `window.router` reads its own properties, so each one is chosen for that reader.

- **At the top level:** what an app reads. `config`, `current`, `page`, `pending`, `error`, `user`, `root`, `routesByName`, `rootView`, `navigator`, `documentTitle` and the three callbacks.
- **Under `router.raw`:** the router's bookkeeping. `View`, `leaves`, `loads`, `pendingLoads`, `timers`, `listeners`, `initialAbort`, `identityResolved`, `userChanged` and `pendingRenders`, and while they are set `mountView`, `mountPage`, `failing` and `hydrating`. It is one object, so the log shows it as one line.

A `ReactiveRouter` adds `params` and `query` at the top level, and keeps its own bookkeeping under `raw` as well.

A new field goes under `raw` unless an app would read it. This is for the router alone, since it is the object on `window`. A view, a route and the navigator keep their fields where they are.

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
| `static remade = true` | `static updatesInPlace = false` | A flag is named for the positive case, and `remade` needed a comment to be understood |
| `this.pendingRenders.length`, in a condition | `this.isRendering` | A condition states what is asked, not the list behind it |
| `atMount`, `inShadow`, `hydrating` | `isAtMount`, `isInShadow`, `isHydrating` | A boolean starts with `is` |
| `view.renders` | `view.renderCount` | It holds a count, and `renders` could be a list or a verb |
| `ViewClass`, a local in `prepareServerRouter` | `router.View` | The kind of view already has a name, and a suffix that repeats the type adds nothing |

## 2026-12-27, the Router's Bookkeeping (#205)

| Before | After | Reason |
|---|---|---|
| `unanswered`, a set of routers | `router.raw.identityResolved` | It is false while a navigation still has to resolve the identity. "Answered" spoke of the code as if it had been asked a question, and the method is `resolveIdentity` |
| `unseen`, a set of routers | `router.raw.userChanged` | It is true from a change of `user` until guards have run for the new one. The fact that sets it is that the user changed |
| `nextLoads`, a map by router | `router.raw.pendingLoads` | `pending` is the word for the navigation in progress |

Names that were replaced before they reached the repo:

| Proposed | Used | Reason |
|---|---|---|
| `router.drawn(number)` | `router.rendered()` | No framework calls a lifecycle moment drawn, and the app's hook is already `onRender`. The number duplicated the navigation's abort signal |
| `router.onViewDestroyed(view)` | `router.viewDestroyed(view)` | `on` is for a callback. A view reporting to the router is a past participle, as `routeAdded()` and `entryChanged()` are |
| `router.unmounted()` | `view.destroyed()` | It was the root view's destroyed moment under a second name |
| `fill(name, view)`, `empty(name, view)` | `fillSlot`, `emptySlot` | On `View` the class is the noun, so `create` needs none. A slot is not the class, so its methods name it |

## What They Have in Common

- **Use the word that is already here.** When a thing has a name in this codebase, the next method, field or comment about it uses that name. A second word for the same thing reads as a second thing. Most of the rows above replace a synonym.
- **A name in the past tense implies the thing has happened.** Name an instance for what it is.
- **A boolean that describes a state starts with `is`:** `isActive`, `isRendered`. A fact that happened reads better as its subject and a participle: `identityResolved`, `pending.committed`. After applying the rule, read the condition aloud, `if (router.raw.identityResolved)`. If there is a plainer way to say it, use that.
- **A condition states what is asked.** `if (this.isRendering)`, not the length of a list.
- **An instance of `View` is `viewInstance`** wherever `view` already names the app's component.
