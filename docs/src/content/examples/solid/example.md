---
title: Solid
description: 'A team directory in Solid 2: `<RouterView>`, `<NavLink>`, fine-grained reactive view props, persistent layout signals, and route data that refreshes after a save.'
tabs: [router.jsx, Layout.jsx, pages.jsx, main.jsx, api.js]
try:
  - 'Click **Acme**, then **Ada Park** and **Mo Reyes**. The sidebar list stays, and only the member page beside it changes.'
  - 'Tick **Show roles** and keep clicking between members. It stays ticked because `TeamLayout` stays mounted.'
  - 'Press **Follow**. The follower count refreshes from the server without reloading the team list.'
  - 'Add someone to `members` in `api.js`. The preview rebuilds and keeps you on the same page.'
related:
  - { title: Solid quickstart, href: /guides/solid/quickstart/ }
  - { title: Views and props, href: /guides/solid/views/ }
  - { title: Reactive state, href: /guides/solid/state/ }
---

`router.jsx` maps the whole app, pairing each path with its data loader and Solid 2 component.

`<NavLink>` marks active menu items and parent sections automatically. Regular links on the page use plain anchor elements, intercepted natively through the browser Navigation API.

View `props` are fine-grained reactive getters carrying both page and parent team data, so switching members updates text nodes in place. Calling `invalidate('member')` after saving reloads only that member route, and `<RouterView>` renders inside a standard Solid root.
