---
title: Guards and sign-in
description: Protect an admin route before URL commit, redirecting signed-out visitors to sign in and blocking unauthorized roles.
tabs: [routes.js, app.js]
try:
  - 'Click **Settings** while signed out to redirect to **Sign in** with a `returnTo` parameter.'
  - 'Click **Sign in as member** to return to Settings and see the forbidden status view.'
  - 'Click **Sign in as admin** to pass the guard and open Settings.'
related:
  - { title: Guards and redirects, href: /guides/guards/ }
  - { title: Router settings, href: /api/router/#settings }
---

`permission` runs before the URL commits, keeping rejected navigations out of browser history.

Signed-out rejections redirect to `signInRoute` with `?returnTo=` so sign-in can resume at the requested URL, while signed-in users without access render `statusViews.forbidden` in place.
