# Decisions

> Generated from [`decisions/package.md`](decisions/package.md) by `npm run decisions:index` and checked by `npm run decisions:check`. Do not edit by hand. Read [`decisions/README.md`](decisions/README.md) before adding or reopening an entry (features and bug fixes do not belong here, and repo process calls belong in [`decisions/project.md`](decisions/project.md)).

## By Topic

Active package decisions grouped by area, newest first.

### Layouts, Slots, and Views

- **D5:** Commit page writes, view updates, and subscribers in one batch before onRender and scroll (Proposed 2026-12-24, awaiting maintainer review) [L33-L37](decisions/package.md#d5-commit-page-writes-view-updates-and-subscribers-in-one-batch-before-onrender-and-scroll-proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a framework cannot flush subscribers and views inside a single awaited `batch()` call.
- **D4:** Late view errors report through View.fail() and defer teardown until recovery (Proposed 2026-12-24, awaiting maintainer review) [L27-L31](decisions/package.md#d4-late-view-errors-report-through-viewfail-and-defer-teardown-until-recovery-proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a framework requires immediate disposal inside its error handler to prevent leaked subscriptions or DOM corruption.
- **D3:** Framework layouts use native slots while DOM and Web Components use <slot> (Proposed 2026-12-24, awaiting maintainer review) [L21-L25](decisions/package.md#d3-framework-layouts-use-native-slots-while-dom-and-web-components-use--proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a target framework cannot express named route slots or fallback content cleanly without DOM `<slot>` projection.

### Navigation, Guards, and Commit Order

- **D1:** Build directly on the Navigation API with no History fallback or polyfill (2026-11-02) [L5-L11](decisions/package.md#d1-build-directly-on-the-navigation-api-with-no-history-fallback-or-polyfill-2026-11-02)
  - Reopen: mobile share of browsers supporting the Navigation API measured below a line the maintainer sets.

### Plugins, Errors, and Budget

- **D6:** Core and plugins ship zero runtime dependencies with narrowed `@semantic-ui/utils` helpers (2026-12-24) [L39-L45](decisions/package.md#d6-core-and-plugins-ship-zero-runtime-dependencies-with-narrowed-semantic-uiutils-helpers-2026-12-24)
  - Reopen: `@semantic-ui/utils` ships per-helper tree-shakeable entrypoints with zero unused branch overhead and Semantic UI bundle deduplication outweighs zero-dependency installs.
- **D2:** Plugins patch Router.prototype moments on import instead of router.use() (2026-11-09) [L13-L19](decisions/package.md#d2-plugins-patch-routerprototype-moments-on-import-instead-of-routeruse-2026-11-09)
  - Reopen: apps routinely run multiple routers in one document with conflicting plugin sets that cannot be configured through per-instance options.

## Chronological

Every package decision (`D1`..`Dn`) in file order.

- **D1:** Build directly on the Navigation API with no History fallback or polyfill (2026-11-02) [L5-L11](decisions/package.md#d1-build-directly-on-the-navigation-api-with-no-history-fallback-or-polyfill-2026-11-02)
  - Reopen: mobile share of browsers supporting the Navigation API measured below a line the maintainer sets.
- **D2:** Plugins patch Router.prototype moments on import instead of router.use() (2026-11-09) [L13-L19](decisions/package.md#d2-plugins-patch-routerprototype-moments-on-import-instead-of-routeruse-2026-11-09)
  - Reopen: apps routinely run multiple routers in one document with conflicting plugin sets that cannot be configured through per-instance options.
- **D3:** Framework layouts use native slots while DOM and Web Components use <slot> (Proposed 2026-12-24, awaiting maintainer review) [L21-L25](decisions/package.md#d3-framework-layouts-use-native-slots-while-dom-and-web-components-use--proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a target framework cannot express named route slots or fallback content cleanly without DOM `<slot>` projection.
- **D4:** Late view errors report through View.fail() and defer teardown until recovery (Proposed 2026-12-24, awaiting maintainer review) [L27-L31](decisions/package.md#d4-late-view-errors-report-through-viewfail-and-defer-teardown-until-recovery-proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a framework requires immediate disposal inside its error handler to prevent leaked subscriptions or DOM corruption.
- **D5:** Commit page writes, view updates, and subscribers in one batch before onRender and scroll (Proposed 2026-12-24, awaiting maintainer review) [L33-L37](decisions/package.md#d5-commit-page-writes-view-updates-and-subscribers-in-one-batch-before-onrender-and-scroll-proposed-2026-12-24-awaiting-maintainer-review)
  - Reopen: a framework cannot flush subscribers and views inside a single awaited `batch()` call.
- **D6:** Core and plugins ship zero runtime dependencies with narrowed `@semantic-ui/utils` helpers (2026-12-24) [L39-L45](decisions/package.md#d6-core-and-plugins-ship-zero-runtime-dependencies-with-narrowed-semantic-uiutils-helpers-2026-12-24)
  - Reopen: `@semantic-ui/utils` ships per-helper tree-shakeable entrypoints with zero unused branch overhead and Semantic UI bundle deduplication outweighs zero-dependency installs.
