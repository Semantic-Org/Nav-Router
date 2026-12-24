# @nav-router/plugins

Opt-in plugins for [`nav-router`](https://www.npmjs.com/package/nav-router), each activated by importing its subpath:

- `@nav-router/plugins/announcer`: Announces page title changes to screen readers through a polite live region
- `@nav-router/plugins/chunk-reload`: Reloads the document when a lazy view chunk fails to load after a deploy
- `@nav-router/plugins/confirm-leave`: Guards navigations and document unload when a route has unsaved changes
- `@nav-router/plugins/head`: Manages route `meta` tags in `document.head`
- `@nav-router/plugins/preload-intent`: Preloads view chunks on pointer hover, focus, or touch start
- `@nav-router/plugins/sitemap`: Produces a flat list of static routes for sitemap generation
- `@nav-router/plugins/timeline`: Records per-phase navigation timing spans
- `@nav-router/plugins/view-transitions`: Wraps page swaps in `document.startViewTransition`
