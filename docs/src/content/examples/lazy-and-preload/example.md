---
title: Lazy views and preload
description: 'Split a route view into a separate chunk with `lazy()` and prefetch it on pointer or keyboard intent.'
tabs: [routes.js, report.js, app.js]
try:
  - 'Check the status readout on initial load to verify `report.js` has not been fetched yet.'
  - 'Hover over **Quarterly report** for 300ms to warm `report.js`, then click to open the page immediately.'
related:
  - { title: lazy(), href: /api/lazy/ }
  - { title: preload-intent, href: /plugins/preload-intent/ }
---

`lazy()` defers fetching a route's view chunk until requested and caches the import promise across visits.

`preloadIntentPlugin` warms target lazy chunks on link hover, focus, or touch (skipping external links and Save-Data connections) while leaving `data` loaders until actual navigation.
