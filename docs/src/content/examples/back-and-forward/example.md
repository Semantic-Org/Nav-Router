---
title: Back and forward
description: Two pages count how many times their data loaded. One loads again when you come back to it, and the other keeps what it had.
tabs: [routes.js, app.js]
try:
  - 'Open **Reports**, then **News**. Each says its data loaded once.'
  - 'Press back. **Reports** still says 1, because its route says `cache: true`.'
  - 'Press forward. **News** says 2, since it loaded again.'
related:
  - { title: Loading data, href: /guides/loading-data/ }
---

A page that somebody left loads its data again when they come back to it, by a link or with Back, so
they never look at yesterday's list. A route with `cache: true` keeps what it loaded instead, and is
there at once, until its params, its query or the user is another one.
