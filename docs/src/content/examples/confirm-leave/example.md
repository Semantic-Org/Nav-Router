---
title: Unsaved changes
description: Prompt before leaving an unsaved editor when clicking links or navigating browser history.
tabs: [routes.js, app.js]
try:
  - 'Open **Edit**, type into the text field, and click **Note** to trigger the confirmation prompt.'
  - 'Choose **Cancel** in the dialog to abort the navigation and keep your draft text.'
  - 'Click **Save**, then click **Note** to leave immediately once the draft matches saved state.'
related:
  - { title: confirm-leave, href: /plugins/confirm-leave/ }
  - { title: Guards and redirects, href: /guides/guards/ }
---

`confirmLeavePlugin` adds a `canLeave` route hook and a `block()` helper, attaching `beforeunload` only while an edit is dirty so clean pages stay eligible for bfcache.

Returning a prompt string invokes `confirm` before the URL commits on link clicks, and rolls cancelled Back or Forward steps back to the editor entry.
