---
title: Search and cancellation
description: 'Submit a GET search form into typed query state and cancel superseded requests with `AbortSignal`.'
tabs: [routes.js, app.js]
try:
  - 'Type `mo` and press Enter to update `/people?q=mo` and filter the list.'
  - 'Click **"a" (900ms)** and immediately click **"ada" (150ms)** to see the slower request abort before the newer result lands.'
  - 'Click **Reset** to clear the query string and show the full directory.'
related:
  - { title: Navigation and links, href: /guides/navigation/ }
  - { title: Loading data, href: /guides/loading-data/ }
---

GET `<form>` submissions fire the browser `navigate` event with form fields serialized into the query string, updating the active route while keeping input focus.

Each `data` call receives an `AbortSignal` that aborts as soon as a newer navigation starts so slow responses never overwrite newer searches.
