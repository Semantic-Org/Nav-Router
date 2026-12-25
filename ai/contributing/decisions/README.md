# Using and Recording Decisions

Read this guide before appending to or reopening an entry in [`package.md`](package.md) or [`project.md`](project.md). For browsing active decisions by topic, start at [`../decisions.md`](../decisions.md).

## Files

| File | Role |
|---|---|
| [`../decisions.md`](../decisions.md) | Generated topic and chronological index (`npm run decisions:index`). Do not edit by hand |
| [`package.md`](package.md) | Append-only package design log (`D1`, `D2`, ...) |
| [`project.md`](project.md) | Append-only repository, CI, budget, docs workflow, and release process log (`P1`, `P2`, ...) |

## What Belongs Here

Record a decision only when reading `src/`, `integrations/`, `types/`, and `docs/` alone would leave a future contributor guessing why another reasonable option was not taken:

- **Competing mental models:** Choosing one position among overlapping options (Navigation API over History API, native framework slots over DOM `<slot>` inside frameworks, deferred destroy on late `View.fail`).
- **Deliberate omissions and rejected APIs:** Leaving out an API or pattern that contributors would naturally propose (`router.use(plugin)` vs side-effect plugin imports, core catching framework render errors).
- **Bundle ceiling changes:** Raising a ceiling in [`../budget.md`](../budget.md) requires a decision record stating the measured evidence, who agreed, and what would reopen it, with maintainer approval.

## What Does Not Belong Here

- **Routine features and bug fixes** already captured in source, docs, and `git log`.
- **Single-site implementation details** explainable by a one-line comment at the callsite.
- **Unbuilt backlog notes.**

**Gut check:** *If a capable engineer only read the code and docs two years from now, would they reasonably propose the rejected option and reintroduce a bug, ambiguity, or bundle cost?* If no, do not write an entry.

## Entry Format

Append new entries to the bottom of [`package.md`](package.md) (next sequential `D<n>`) or [`project.md`](project.md) (next sequential `P<n>`) with a `YYYY-MM-DD` date on or after the preceding entry, then run `npm run decisions:index` and `npm run decisions:check`:

```markdown
## D6: Plain statement of what the package does (2026-12-24)

2-3 sentences on the tradeoff, failure mode, or measurement that ruled out the alternative. Cite the introducing commit or PR for past decisions, and mark unapproved entries `(Proposed YYYY-MM-DD, awaiting maintainer review)` with who agreed. Skip signatures already readable in source or API docs.

Reopen: observable condition that justifies revisiting this call.
```

- **Confidence line (`*0-100% confident*`):** Optional standalone line immediately below the `##` heading when the maintainer scores the call. Agents must never estimate confidence scores and must omit this line unless given an exact score by the maintainer.
- **Superseding an earlier entry:** Append the new `D<k>` entry at the bottom and replace the earlier entry's `Reopen:` line with `Superseded by D<k> (<YYYY-MM-DD>).`
- **Reopening:** Surface an entry whenever concrete evidence shows its `Reopen:` condition has been met or exposes an unweighed usability hazard.
