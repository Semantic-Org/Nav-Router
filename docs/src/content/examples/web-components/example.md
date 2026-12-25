---
title: Web components
description: Use custom elements for a shadow-DOM layout shell and a property-driven member card view.
tabs: [routes.js, elements.js, app.js]
try:
  - 'Click **Ada** and **Mo** inside `<team-shell>` to navigate from anchors rendered inside an open shadow root.'
  - 'Watch the header right side project `slots.role` into `<slot name="role">` and restore `2 members` on **Team**.'
related:
  - { title: Web components, href: /guides/vanilla/web-components/ }
  - { title: View, href: /api/view/ }
---

Instantiating `<member-card>` in `view` passes `data.member` as a live JavaScript property rather than serializing attributes.

Layouts with an open `shadowRoot` project child views through matching `slot` attributes, and anchors inside shadow trees trigger normal window `navigate` events.
