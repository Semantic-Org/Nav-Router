---
title: Vue
description: 'A team directory in Vue 3: `<RouterView>`, `<NavLink>`, `<script setup>` single-file components, a persistent sidebar layout, and route data that refreshes after a save.'
tabs: [router.js, App.vue, TeamLayout.vue, Member.vue, main.js, api.js]
try:
  - 'Click **Acme**, then **Ada Park** and **Mo Reyes**. The sidebar list stays, and only the member page beside it changes.'
  - 'Tick **Show roles** and keep clicking between members. It stays ticked because `TeamLayout` stays mounted.'
  - 'Press **Follow**. The line under the menu lights while the member reloads, and the count increases by one.'
  - 'Add someone to `members` in `api.js`. The preview rebuilds and keeps you on the same page.'
related:
  - { title: Vue quickstart, href: /guides/vue/quickstart/ }
  - { title: Loading data, href: /guides/loading-data/ }
  - { title: RouterView, href: /api/vue/#routerview }
---

`router.js` maps the whole app, pairing each path with its data loader and Vue component. Navigating within a team keeps the sidebar layout mounted and swaps only `<slot />`.

`<NavLink>` marks active menu items and parent sections. Regular links on the page are standard anchors built with `href()`, intercepted natively through the browser Navigation API.

Components declare the props they read, receiving both their own loaded data and parent team data. Calling `invalidate('member')` after saving reloads only that member route, and `<RouterView>` renders inside an ordinary Vue app entry.
