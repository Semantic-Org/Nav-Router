---
title: Back and forward
description: 'Compare fresh data reloading on history traversal with cached route data using `cache: true`.'
tabs: [routes.js, app.js]
try:
  - 'Click **Reports** and **News** so each page loads its data for the first time.'
  - 'Press **Back** in the preview bar to see **Reports** reuse its cached load count of 1.'
  - 'Press **Forward** to see **News** run its loader again and increment to 2.'
related:
  - { title: Loading data, href: /guides/loading-data/ }
---

Navigating to a route runs its `data` loader again by default, so **News** increments on each visit.

Setting `cache: true` reuses that history entry's loaded data on Back and Forward until params, query values, or `user` change, or until `invalidate()` clears the route.
