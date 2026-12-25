---
title: Svelte
description: 'A team directory in Svelte 5: `<RouterView>`, rune-powered layouts that preserve `$state`, and route data that refreshes after a save.'
tabs: [router.js, TeamLayout.svelte, Member.svelte, main.js, api.js]
try:
  - 'Click **Acme**, then **Ada Park** and **Mo Reyes**. The sidebar stays, and only the member page beside it changes.'
  - 'Tick **Show roles** and switch members. Its `$state` stays ticked because the team layout stays mounted.'
  - 'Press **Follow**. The follower count reloads from the server without reloading the team list.'
  - 'Add someone to `members` in `api.js`. The preview rebuilds and keeps you on the same page.'
related:
  - { title: Svelte quickstart, href: /guides/svelte/quickstart/ }
  - { title: '@nav-router/svelte', href: /api/svelte/ }
  - { title: Loading data, href: /guides/loading-data/ }
---

`router.js` maps the whole app, pairing each path with its data loader and Svelte 5 component.

Links are standard anchors built with `href()`, intercepted natively through the browser Navigation API while `isActive()` tracks route changes reactively.

Layouts and pages read reactive route and parent team data with `$props()`. Calling `invalidate('member')` after saving reloads only the member route, and `<RouterView>` renders inside an ordinary Svelte 5 root.
