# Project Decisions

Append-only log of repository, CI, size budget, docs workflow, and release process decisions (`P1`, `P2`, ...). Package API and runtime semantics belong in [`package.md`](package.md).

## P1: Core bundle ceiling is 13,000 B Brotli with 50/100/250/500 B PR size bands (Proposed 2026-12-24, waiting for Jack)

`import { router }` is gated at a 13,000 B Brotli-11 production ceiling (`ai/contributing/budget.md`), with PR size bands at 50 B (`bug sized`), 100 B (`small feature sized`), 250 B (`feature sized`), and 500 B (`large feature sized`). Raising the ceiling requires appending a decision entry with measured evidence, who agreed, and an observable `Reopen:` condition, approved by the maintainer before editing `budget.md`.

Reopen: core stays under 10,000 B after dependency changes or a maintainer-approved core feature cannot fit under 13,000 B without breaking the common case.
