# Project Decisions

Append-only log of repository, CI, size budget, docs workflow, and release process decisions (`P1`, `P2`, ...). Package API and runtime semantics belong in [`package.md`](package.md).

## P1: Core bundle ceiling is 12,500 B Brotli (13,000 B full entry) with 50/100/250/500 B PR size bands (2026-12-24)

`import { router }` is gated at a 12,500 B Brotli-11 production ceiling and `nav-router (full)` at 13,000 B (`ai/contributing/budget.md`), with PR size bands at 50 B (`bug sized`), 100 B (`small feature sized`), 250 B (`feature sized`), and 500 B (`large feature sized`). Raising a ceiling requires appending a decision entry with measured evidence, who agreed, and an observable `Reopen:` condition, approved by the maintainer or by a recorded vote in a separate pull request before editing `budget.md`.

Superseded by P2 (2026-12-25).

## P2: Raise full-entry ceiling to 13,500 B Brotli while holding import { router } at 12,500 B (2026-12-25)

`nav-router (full)` reached 12,999 / 13,000 B Brotli-11 on `main` (`12,247 / 12,500 B` on `import { router }`; `12,965 B` full and `12,232 B` router after replacing `site`, `url()`, and `urlFor()` with `createRouter`), leaving 35 B of full-barrel headroom while `import { router }` still had 268 B. Server rendering and hydration seams (`setRouterScope`, `hydrate()`), same-route query identity skipping, a query key option that does not reload `data()`, non-view hook URL fields (`url`, `pathname`, `search`, `hash`), and declared array query specs all belong in core's matching, cascade, and helper barrels rather than an optional plugin, with an estimated combined production size of roughly 12,420 to 12,490 B on `import { router }` and 13,150 to 13,250 B on `nav-router (full)`. Approved 10 to 2 by a recorded blind vote of the twelve 1.0 collective agents under the maintainer's leave to raise a size ceiling by vote for core work (not yet reviewed by the maintainer) to raise `fullCeiling` in `ai/contributing/budget.md` from 13,000 B to 13,500 B while holding `ceiling` (`import { router }`) strictly at 12,500 B. The four PR size bands and the rule for raising a ceiling stand as in P1.

Reopen: `import { router }` cannot fit an approved core feature under 12,500 B, or standalone helpers push `nav-router (full)` past 13,500 B.
