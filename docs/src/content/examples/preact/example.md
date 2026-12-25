---
title: Preact
description: 'A team directory in Preact with `@preact/signals`: `<RouterView>`, `<NavLink>`, persistent signal state in nested layouts, and route data that refreshes after a save.'
tabs: [router.jsx, Layout.jsx, pages.jsx, main.jsx, api.js]
try:
  - 'Click **Acme**, then **Ada Park** and **Mo Reyes**. The sidebar list stays, and only the member page beside it changes.'
  - 'Tick **Show roles** and switch between members or over to **Globex**. It stays ticked because `TeamLayout` stays mounted.'
  - 'Press **Follow**. The line under the menu lights while `invalidate("member")` reloads that member and leaves the team list untouched.'
  - 'Add someone to `members` in `api.js`. The preview rebuilds on the same page.'
related:
  - { title: Preact quickstart, href: /guides/preact/quickstart/ }
  - { title: '@nav-router/preact', href: /api/preact/ }
  - { title: NavLink, href: /api/preact/#navlink }
---

`router.jsx` maps the whole app with `@nav-router/preact/signals`, pairing each path with its data loader and Preact component.

`<NavLink>` marks active menu items and parent sections with `aria-current`. Regular content links use plain anchor elements built with `href()`, intercepted natively through the browser Navigation API.

Layouts and pages receive signal-backed props carrying both their own loaded data and parent team data. Calling `invalidate('member')` after saving refreshes only that member route, and `<RouterView>` mounts inside an ordinary Preact root.
