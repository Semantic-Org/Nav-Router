# Project Decisions

Append-only log of repository, CI, size budget, docs workflow, and release process decisions (`P1`, `P2`, ...). Package API and runtime semantics belong in [`package.md`](package.md).

## P1: Core bundle ceiling is 12,500 B Brotli (13,000 B full entry) with 50/100/250/500 B PR size bands (2026-12-24)

`import { router }` is gated at a 12,500 B Brotli-11 production ceiling and `nav-router (full)` at 13,000 B (`ai/contributing/budget.md`), with PR size bands at 50 B (`bug sized`), 100 B (`small feature sized`), 250 B (`feature sized`), and 500 B (`large feature sized`). Raising a ceiling requires appending a decision entry with measured evidence, who agreed, and an observable `Reopen:` condition, approved by the maintainer or by a recorded vote in a separate pull request before editing `budget.md`.

Reopen: core stays under 10,000 B after dependency changes or an approved core feature cannot fit under 12,500 B without breaking the common case.
