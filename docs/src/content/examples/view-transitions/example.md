---
title: View transitions
description: 'Wrap route swaps in `document.startViewTransition()` so shared elements morph across pages.'
tabs: [routes.js, style.css, app.js]
try:
  - 'Click **Coral**, **Amber**, or **Sky** to morph the swatch tile into the detail banner.'
  - 'Click **← All swatches** or press **Back** in the preview bar to animate the banner back into the grid.'
related:
  - { title: view-transitions, href: /plugins/view-transitions/ }
  - { title: Writing a plugin, href: /guides/writing-a-plugin/ }
---

`viewTransitionsPlugin` wraps route DOM updates in `document.startViewTransition()`, skipping initial load and native browser swipe transitions.

Matching `view-transition-name` styles morph shared elements between routes, and starting a newer navigation aborts any active transition immediately.
