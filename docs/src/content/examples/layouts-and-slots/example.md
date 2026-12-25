---
title: Layouts and slots
description: Nested layouts and a named aside slot with active link helpers for parent and index routes.
tabs: [routes.js, app.js]
try:
  - 'Type into the header input, then click **Team**, **Ada**, and **Mo** while the header stays mounted.'
  - 'Watch the right-hand panel fill `<slot name="aside">` on member pages and restore its fallback on **Overview**.'
  - 'Compare **Team** in the header with **Overview** in the sub-nav as you move between `/team` and `/team/ada`.'
related:
  - { title: Layouts and slots, href: /guides/layouts-and-slots/ }
  - { title: isActive(), href: /api/is-active/ }
---

Each route renders into the nearest `<slot>` above it while `slots` projects named views into matching named outlets and restores fallback content on leave.

`isActive(team)` matches the section and every child route under it, whereas `isCurrent(team)` matches only the section index URL.
