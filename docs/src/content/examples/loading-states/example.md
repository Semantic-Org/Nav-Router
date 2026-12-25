---
title: Loading states
description: Three routes load at three speeds, so you can watch `loadingDelay` and `loadingMin` decide what you see.
tabs: [routes.js, app.js]
try:
  - 'Open **Fast**. The URL and the page change together, and no loading view shows: the data was ready before `loadingDelay` was over.'
  - 'Open **Medium**. After 150ms the URL changes and the loading view shows, and at 400ms the report takes its place.'
  - 'Open **Slow**, and press Back while it loads. You are on the page you came from.'
  - "Add `loadingDelay: '500ms'` to `router({ … })` in `app.js` and open **Medium** again."
related:
  - { title: Router settings, href: /api/router/#settings }
---

Each route's `data` waits a different time before it answers. The router's defaults decide what you
see meanwhile:

| Setting | Default | What it does |
|---|---|---|
| `loadingDelay` | `'150ms'` | How long after the click the loading view shows, when the page isn't ready by then. The URL changes with whichever comes first. |
| `loadingMin` | `'200ms'` | Once the loading view shows, how long it stays, so it never flickers. |

The loading view is `statusViews.loading`, shown in the page's place while the data is on its way.
