---
title: React
description: 'A team directory in React: `<RouterView>`, `<NavLink>`, and `useView()`, with a persistent sidebar layout and route data that refreshes after a save.'
tabs: [router.jsx, Layout.jsx, pages.jsx, main.jsx, api.js]
try:
  - 'Click **Acme**, then **Ada Park** and **Mo Reyes**. The sidebar list stays, and only the page beside it changes.'
  - 'Tick **Show roles**, then open another person. The checkbox stays ticked because `TeamLayout` never remounts.'
  - 'Press **Follow**. The line under the menu lights while the member reloads, and the count increases by one.'
  - 'Add someone to `members` in `api.js`. The preview rebuilds and keeps you on the same page.'
related:
  - { title: React quickstart, href: /guides/react/quickstart/ }
  - { title: Components and hooks, href: /guides/react/components/ }
  - { title: useView(), href: /api/react/#useview }
---

`router.jsx` maps the whole app, pairing each path with its data loader and React component. Navigating within a team keeps the sidebar layout mounted and swaps only the active child page.

`<NavLink>` marks active menu items and parent sections automatically. Regular links on the page use plain anchor elements, intercepted natively through the browser Navigation API.

`useView('member')` gives any nested component what that route and its parent routes loaded, so the follow button needs no prop drilling and reads inherited team data directly.

Calling `invalidate('member')` after saving reloads only that member route while the top menu shows a loading bar. `<RouterView>` mounts inside an ordinary React root so surrounding context providers reach every page.
