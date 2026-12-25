---
title: Not found
description: Render the not-found view for missing records and unmatched URLs while keeping the requested path in the address bar.
tabs: [routes.js, app.js]
try:
  - 'Click **Zed** to trigger a missing record at `/people/zed` and render the not-found view.'
  - 'Click **Ada**, then press **Back** in the preview bar to return to `/people/zed`.'
  - 'Click **Nowhere** to request an unmatched `/people/ada/nowhere` path and land on the same fallback view.'
related:
  - { title: Router settings, href: /api/router/#settings }
---

Returning `notFound()` from `data` renders `statusViews.notFound` in the active outlet while preserving the requested URL in the address bar.

Clicks to URLs matching no route fall through to normal browser navigation, while initial startup on an unmatched SPA fallback URL renders `statusViews.notFound`.
