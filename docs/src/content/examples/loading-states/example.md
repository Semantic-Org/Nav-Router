---
title: Loading states
description: 'Three routes load at different speeds to show how `loadingDelay` and `loadingMin` time the loading view.'
tabs: [routes.js, app.js]
try:
  - 'Click **Fast** to see a response finish within `loadingDelay` so the URL and page swap together.'
  - 'Click **Medium** to see the loading view appear after 200ms and hold for `loadingMin` before the report renders.'
  - "Change `loadingDelay` to `'500ms'` in `app.js` and click **Medium** again."
related:
  - { title: Router settings, href: /api/router/#settings }
---

| Setting | Default | What it does |
|---|---|---|
| `loadingDelay` | `200ms` | Wait after a click before showing `statusViews.loading`. The URL commits when data settles or this delay expires. |
| `loadingMin` | `100ms` | Minimum time `statusViews.loading` stays visible once shown. |

Responses ready within `loadingDelay` swap directly without flashing a loader; slower navigations cancel immediately if the user clicks elsewhere or presses Back.
