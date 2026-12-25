# Project Decisions

Append-only log of repository, CI, size budget, docs workflow, and release process decisions (`P1`, `P2`, ...). Package API and runtime semantics belong in [`package.md`](package.md).

## P1: Core bundle ceiling is 12,500 B Brotli (13,000 B full entry) with 50/100/250/500 B PR size bands (2026-12-24)

`import { router }` is gated at a 12,500 B Brotli-11 production ceiling and `nav-router (full)` at 13,000 B (`ai/contributing/budget.md`), with PR size bands at 50 B (`bug sized`), 100 B (`small feature sized`), 250 B (`feature sized`), and 500 B (`large feature sized`). Raising a ceiling requires appending a decision entry with measured evidence, who agreed, and an observable `Reopen:` condition, approved by the maintainer or by a recorded vote in a separate pull request before editing `budget.md`.

Superseded by P2 (2026-12-25).

## P2: Raise full-entry ceiling to 13,500 B Brotli while holding import { router } at 12,500 B (2026-12-25)

`nav-router (full)` reached 12,999 / 13,000 B Brotli-11 on `main` (`12,247 / 12,500 B` on `import { router }`; `12,965 B` full and `12,232 B` router after replacing `site`, `url()`, and `urlFor()` with `createRouter`), leaving 35 B of full-barrel headroom while `import { router }` still had 268 B. Server rendering and hydration seams (`setRouterScope`, `hydrate()`), same-route query identity skipping, a query key option that does not reload `data()`, non-view hook URL fields (`url`, `pathname`, `search`, `hash`), and declared array query specs all belong in core's matching, cascade, and helper barrels rather than an optional plugin, with an estimated combined production size of roughly 12,420 to 12,490 B on `import { router }` and 13,150 to 13,250 B on `nav-router (full)`. Approved 10 to 2 by a recorded blind vote of the twelve 1.0 collective agents under the maintainer's leave to raise a size ceiling by vote for core work (not yet reviewed by the maintainer) to raise `fullCeiling` in `ai/contributing/budget.md` from 13,000 B to 13,500 B while holding `ceiling` (`import { router }`) strictly at 12,500 B. The four PR size bands and the rule for raising a ceiling stand as in P1.

Superseded by P3 (2026-12-25).

## P3: Restore import { router } ceiling to 13,000 B Brotli and raise full-entry ceiling to 13,800 B for 1.0 core rulings (2026-12-25)

On `main` (`12,497 / 12,500 B` on `import { router }`, `13,287 / 13,500 B` on `nav-router (full)`), implementing the maintainer-ruled 1.0 core changes measured `12,817 B` (`+320 B` Brotli-11) on `import { router }` and `13,585 B` (`+298 B`, or `13,538 B` net of `-47 B` from moving plugin helper re-exports to `@nav-router/plugins/*`) on `nav-router (full)`: default-parallel `data()` cascade with `await parent()` (`~200 B` net of `-180 B` `entryCache` removal), declared array query specs (`~110 B`), nearest-ancestor-cascading `cache: boolean | ((ctx) => boolean)` (`84 B`), `router.invalidate()` and standalone `invalidate()` (`53 B`), and `load: false` on UI-only query keys (`44 B`), with roughly `130` to `155 B` needed for the remaining 1.0 core fixes (`resetScroll` and `resetFocus` on query-only navigation, middle optional path segments `/:lang?/about`, a kept layout's `page` and `query` updates where placed in core, `router.user` assignment reactivity, and single-clock navigation timer adjustments). None of these belong in `@nav-router/plugins/*` because they execute inside `Router`'s primary matching, query coercion, and route data cascade for every app, whereas legacy History fallback lives in the separate zero-cost-on-modern-browsers `@nav-router/polyfill` package and plugin helpers move out of core. Approved 10 to 0 by a recorded blind vote of the active 1.0 collective agents under the maintainer's debt-ceiling delegation (`ceiling` up to 13 kB by group vote) to restore `ceiling` to `13,000 B` and raise `fullCeiling` to `13,800 B`, with the added room strictly reserved for the named 1.0 core fixes above (Budget Rule 4).

Superseded by P4 (2026-12-25).

## P4: Raise full-entry ceiling to 13,900 B Brotli for the html tag while holding import { router } at 13,000 B (2026-12-25)

A view without a framework is a string, so a name with a tag in it became part of the page, and the maintainer asked for `html`, a tag that escapes what is filled in. It takes `nav-router (full)` from `13,723 B` to `13,864 B` and `import { router }` from `12,967 B` to `12,977 B`; some thirty wordings were weighed and the smallest measured `13,856 B`. A plugin or a path of its own was turned down, since whoever writes a string has to have the safe way at hand already, and an app that does not import `html` carries none of it. Approved 8 to 0 by a recorded blind vote of the active 1.0 collective agents under the maintainer's leave to raise a size ceiling by vote (not yet reviewed by the maintainer), to raise `fullCeiling` from `13,800 B` to `13,900 B` with the added room reserved for `html` (Budget Rule 4). `ceiling` stays at `13,000 B` for what P3 names.

Reopen: Lower `fullCeiling` to `13,800 B` if `html` leaves the entry, and tighten both at `1.0` tag freeze if `main` settles 100 B or more below them. Reopen `ceiling` by recorded vote if a maintainer-approved core capability cannot fit within `13,000 B` after auditing `src/` for removable bytes.
