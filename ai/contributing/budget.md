---
title: Size Budget
description: The Brotli ceiling on nav-router, the sizes a pull request is read at, and the bundle size rules for this package.
# lowered from 13,000 B after D6 narrowed @semantic-ui/utils (-872 B), restored to 13,000 B in P3, and raised to 13,100 B in P5
ceiling: 13100
fullCeiling: 14150
sizes:
  bug sized: 50
  small feature sized: 100
  feature sized: 250
  large feature sized: 500
prose:
  - text: "Route: path '${…}' must start with parent path '${…}'"
    why: 'runtime route tree validation error in src/route.js'
  - text: "Route: '*' must come last in path '${…}'"
    why: 'runtime route tree validation error in src/route.js'
  - text: "view: nothing on the page matches the mount '${…}'"
    why: 'runtime missing mount error in src/view.js'
  - text: 'view: no layout above has a slot${…}'
    why: 'runtime slot lookup error in src/view.js'
  - text: "Router.href: missing required param '${…}' for '${…}'"
    why: 'runtime href validation error in src/router.js'
  - text: 'Router.confirmLeave: expected a guard function'
    why: 'runtime guard validation error in packages/plugins/src/confirm-leave.js'
---

# Size Budget: Rows, the Ceiling, and Rules

> The YAML frontmatter above is read by `npm run size:check` (`tools/gates/budget.js`) on the checked-out tree (`--base <dir>` compares against another local checkout when given). `ceiling`, `fullCeiling`, `sizes`, and `prose` are updated by the maintainer or by a recorded vote, never inside a feature PR to make its own check pass.

## Package-Specific Thresholds

- **`ceiling`**: Maximum total Brotli-11 bytes allowed for `import { router }` (core with default `DomView` and everything it imports). Set to **13,100 B** (raised from 13,000 B in P5 strictly for `update()` on-open landing scroll preservation and `Navigator` Back-scroll restoration behind `statusViews.loading`, on top of what P3 names; tightens downward at `1.0` tag freeze if `main` settles 100 B or more below 13,100 B).
- **`fullCeiling`**: Maximum total Brotli-11 bytes allowed for `nav-router (full)` (`import *` without plugins), so standalone helpers (`canAccess`, `isActive`, `isCurrent`, `update`, `lazy`, `invalidate`, `html`) cannot drift ungated. Set to **14,150 B** (raised from 13,900 B in P5 strictly for `update()` on-open landing scroll preservation alongside `Navigator` Back-scroll restoration behind `statusViews.loading`, on top of `html` in P4).
- **`sizes`**: The edge of each size band the budget gate names a pull request by, in Brotli bytes added to `import { router }`. A `Bug:` PR fails at `bug sized` (50 B), and any PR fails past `large feature sized` (500 B).
- **`prose`**: Allowlist of human-readable strings permitted in production bundles (`{ text, why }`). Development error explanations are never allowlisted.

## Raising the Ceiling

The 13,100 B ceiling is not permanent, and raising it requires a recorded decision:

1. Append a dated entry to [`decisions/project.md`](decisions/project.md) (or [`decisions/package.md`](decisions/package.md) if tied to an API/architecture ruling) with:
   - The measured Brotli breakdown and why the bytes cannot live in an opt-in plugin.
   - Who reviewed and agreed.
   - An observable `Reopen:` condition.
2. Have the raise approved by the maintainer or by a recorded vote (staying aligned with [`north-star.md`](north-star.md)) before editing `ceiling` in its own PR.

## Choosing What to Measure

The rows are `rowsFrom` in `tools/size.js` (`esbuild` minified with `NODE_ENV: 'production'` only — matching Vite/Rollup/webpack production builds — compressed with Brotli quality 11):

| Row | What it is | Part |
|---|---|---|
| `import { router }` | Common consumer entry (`Router` + default `DomView`) | The ceiling, PR size bands, and headline verdict |
| `nav-router/reactive` | `ReactiveRouter` scaffold for signal frameworks | Shown for reference |
| `nav-router (full)` | Full core barrel (`import *`) | Shown for reference |
| `plugins/<name>` | Marginal bytes added to `import { router }` by one plugin | Listed when changed, checked for dev prose |
| `core + all plugins` | `import { router }` with every plugin | Shown for reference and dev-strip verification |
| `@nav-router/<framework>` | Integration adapter with framework peer deps external | Shown for reference |

## Per-PR Byte Limits by Category

| PR title category | Expected delta | Fails the Size check when |
|---|---|---|
| `Bug:` | 0 bytes | `import { router }` grows by `bug sized` (50 B) or more |
| `Refactor:`, `Perf:` | 0 bytes | `import { router }` grows past `large feature sized` (500 B) |
| `Build:`, `Harness:`, `Docs:`, `Test:`, `Chore:` | 0 bytes | `import { router }` grows past `large feature sized` (500 B) |
| `Feat:` | ~0 bytes in core (prefer plugins) unless priced via `Expected bytes: <N>` | `import { router }` grows past `large feature sized` (500 B) |
| Any category | None | `import { router }` exceeds `ceiling` or ships unallowlisted dev prose |

## Budget Rules

1. **Default expected growth is ~0 bytes.**
2. **Optional capabilities belong in `@nav-router/plugins/*`** unless nearly every app needs them on initial load.
3. **Strip diagnostic prose from production builds** behind `isDevelopment ? '...' : 0` so production apps never pay for dev-only explanations.
4. **Raising a ceiling for one feature does not create slack for unrelated additions.**
