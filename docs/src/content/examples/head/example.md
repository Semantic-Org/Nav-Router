---
title: Titles and meta tags
description: Cascade page titles and head metadata down active nested routes with the head plugin.
tabs: [routes.js, app.js]
try:
  - 'Click **Routing** and **Plugins** to inspect how the page title, description, and canonical tag update.'
  - 'Click **Home** to see child tags removed and the root description restored.'
related:
  - { title: head, href: /plugins/head/ }
  - { title: Route options, href: /api/route-options/ }
---

`headPlugin` formats `document.title` from the active route trail via `formatTitle` and manages `<meta>` and canonical `<link>` tags declared on `meta`.

Active routes merge `meta` from root to leaf, and leaving a child route removes or restores only the tags it changed.
