# Package Decisions

Append-only design log for `nav-router`, its plugins, and its framework integrations. Read [`README.md`](README.md) before adding or reopening an entry, and run `npm run decisions:index` after editing.

## D1: Build directly on the Navigation API with no History fallback or polyfill (2026-11-02)

Source: `52f4ca5` (2026-11-02), `ai/nav-api-reference.md` ("No polyfills or History API fallbacks"), and `docs/src/content/docs/guides/installation.md`.

`nav-router` intercepts navigations directly through `window.navigation` with no History API fallback and no polyfill; where the Navigation API is absent, links perform document loads and `navigate()` degrades to `location.assign`. What lost: a History API router (cannot claim stable per-entry identity, per-entry state surviving reloads, or `dispose` events, and forces `<Link>` wrappers plus custom scroll/focus/cancellation machinery) and a polyfill (fragile single-release packages). The browser floor belongs in the first paragraph of docs so evaluators on pinned browsers know up front.

Superseded by D7 (2026-12-25).

## D2: Plugins patch Router.prototype moments on import instead of router.use() (2026-11-09)

Source: PR #17 (`500db48`, merged in `7201fa3`).

Optional features (`@nav-router/plugins/*`) wrap one lifecycle method on `Router.prototype` and call through when imported, rather than requiring a plugin registry or `router.use()` pipeline. Callers pay zero core dispatch bytes for plugins they do not import, and each plugin adds ~0.1–1.1 kB Brotli only when imported.

Reopen: apps routinely run multiple routers in one document with conflicting plugin sets that cannot be configured through per-instance options.

## D3: Framework layouts use native slots while DOM and Web Components use <slot> (Proposed 2026-12-24, awaiting maintainer review)

Each framework integration mounts child views and named slots through that framework's own slot/children mechanism so layout context (React Context, Solid Context, Vue provide/inject, Svelte context) crosses into nested views without workarounds. Plain DOM and Web Component views continue to project into `<slot>` and `<slot name="...">` elements.

Reopen: a target framework cannot express named route slots or fallback content cleanly without DOM `<slot>` projection.

## D4: Late view errors report through View.fail() and defer teardown until recovery (Proposed 2026-12-24, awaiting maintainer review)

`View.fail(error)` records failure once and forwards the view's saved `context` to `router.onError`, leaving the rest of the page standing and treating the failed view as an empty slot so its fallback shows. Calling `destroy()` synchronously inside a framework error handler causes unmount-during-render warnings in React 19 and secondary errors in Vue and Solid, so teardown waits until `updateView()` remakes the view on the next page (while `start()` still destroys immediately on initial mount throws).

Reopen: a framework requires immediate disposal inside its error handler to prevent leaked subscriptions or DOM corruption.

## D5: Commit page writes, view updates, and subscribers in one batch before onRender and scroll (Proposed 2026-12-24, awaiting maintainer review)

`Router.prototype.commitPage()` runs the page write, view rendering, and `notify()` inside `batch()`, awaits `batch()`, stops if overtaken, and only then runs `onRender` and `restoreScroll`. Running `onRender` or scroll restoration inside `batch()` or before `notify()` caused React `flushSync`, Preact signals, and async-flushing frameworks to read stale DOM and lose scroll positions on traverse.

Reopen: a framework cannot flush subscribers and views inside a single awaited `batch()` call.

## D6: Core and plugins ship zero runtime dependencies with narrowed `@semantic-ui/utils` helpers (2026-12-24)

Source: Maintainer direction (2026-12-24), measured against `@semantic-ui/utils` across core, plugins, and integrations.

Depending on `@semantic-ui/utils` added 872 B Brotli to `import { router }` (992 B with plugins) in unused option branches (`isEqual` options, `createCache` strategies, `configured` coercion globals, `each` context/array-likes) and required Node >=24 on install. `src/internal-helpers/utils.js` (shared with lockstep `@nav-router/plugins` via untyped `nav-router/internal/*` with no semver guarantee) and `packages/plugins/src/helpers/timeline.js` keep upstream names, arguments, and meanings while dropping branches `nav-router` never calls; integrations that already depend on `@semantic-ui/utils` (such as `@nav-router/semantic`) override `Router.prototype.coerceValue` to honor boot-time `.config` vocabularies.

Reopen: `@semantic-ui/utils` ships per-helper tree-shakeable entrypoints with zero unused branch overhead and Semantic UI bundle deduplication outweighs zero-dependency installs.

## D7: Core builds directly on the Navigation API while `@nav-router/polyfill` covers browsers without `window.navigation` and `jsdom` (2026-12-25)

Source: Maintainer direction (2026-12-25), superseding D1's no-polyfill rule while preserving its core architecture.

`nav-router` and its framework integrations continue to target `window.navigation` directly with zero legacy-browser bytes (`0 B`) in core; without a polyfill, links and `navigate()`/`update()` fall back to document loads where `window.navigation` is absent. Apps supporting older browsers import `@nav-router/polyfill` once before starting the router, adding a 59-byte conditional check that dynamically imports the History API implementation only where `window.navigation` is absent (such as Safari before 26.2, Firefox before 147, Chrome before 102, and `jsdom`), while Node, `jsdom`, and `happy-dom` unit tests import `@nav-router/polyfill/sync`. Safari 26.2 and 26.3 ship native `window.navigation` below the supported 26.4 floor (`event.signal` reliability) so the polyfill stays out there, and Chrome 102 to 104 shipped an early `window.navigation` without `intercept()`.

Reopen: baseline mobile and desktop browsers ship native `window.navigation` universally enough that `@nav-router/polyfill` is no longer needed by supported apps, or a native browser gap requires a core workaround on supported versions.
