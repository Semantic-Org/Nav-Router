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
# Brotli bytes each integration may add to core: its size on 2026-12-26 with #203 in, plus 500, rounded to the nearest 250
budgets:
  '@nav-router/preact': 2750
  '@nav-router/react': 2250
  '@nav-router/solid': 5250
  '@nav-router/svelte': 5250
  '@nav-router/vue': 4750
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

> The YAML frontmatter above is read by `npm run size:check` (`tools/gates/budget.js`) on the checked-out tree (`--base <dir>` compares against another local checkout when given), and pull requests are evaluated against the `main` branch copy so a PR cannot raise its own ceiling. `ceiling`, `fullCeiling`, `sizes`, `budgets`, and `prose` are updated by the maintainer or by a recorded vote, never inside a feature PR to make its own check pass.

## Package-Specific Thresholds

- **`ceiling`**: Maximum total Brotli-11 bytes allowed for `import { router }` (core with default `DomView` and everything it imports). Set to **13,100 B** (raised from 13,000 B in P5 strictly for `update()` on-open landing scroll preservation and `Navigator` Back-scroll restoration behind `statusViews.loading`, on top of what P3 names; tightens downward at `1.0` tag freeze if `main` settles 100 B or more below 13,100 B).
- **`fullCeiling`**: Maximum total Brotli-11 bytes allowed for `core + helpers` (`import *` without plugins), so standalone helpers (`canAccess`, `isActive`, `isCurrent`, `update`, `lazy`, `invalidate`, `html`) cannot drift ungated. Set to **14,150 B** (raised from 13,900 B in P5 strictly for `update()` on-open landing scroll preservation alongside `Navigator` Back-scroll restoration behind `statusViews.loading`, on top of `html` in P4).
- **`sizes`**: The edge of each size band the budget gate names a pull request by, in Brotli bytes added to `import { router }`. A `Bug:` PR fails at `bug sized` (50 B), and any PR fails past `large feature sized` (500 B).
- **`budgets`**: Maximum Brotli-11 bytes each integration may add to `core`. A budget is there to catch a regression and not to be filled. A pull request on an integration shoots for 0 bytes, however much room is left.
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
| `core` | `import { router }`, what an app starts with (`Router` + default `DomView`) | The ceiling, PR size bands, and headline verdict |
| `nav-router/reactive` | Marginal bytes added to `import { router }` by `ReactiveRouter`, the scaffold for signal frameworks | Listed when changed |
| `@nav-router/<framework>` | Marginal bytes added to `core` by `createRouter`, `RouterView` and `NavLink`, with `nav-router/reactive` where the integration is built on it and the framework external | Listed when changed, held to its number in `budgets` |
| `plugins/<name>` | Marginal bytes added to `import { router }` by one plugin | Listed when changed, checked for dev prose |
| `core + helpers` | Everything `nav-router` exports (`import *`), without plugins | Held to `fullCeiling`, listed when changed |
| `core + plugins` | `import { router }` with every plugin | Shown for reference and dev-strip verification |
| `nav-router/hydrate` | `hydrate()` for starting on a server-rendered page | Listed when changed |
| `@nav-router/polyfill/sync` | Navigation API polyfill, synchronous entry | Listed when changed |

## Per-PR Byte Limits by Category

| PR title category | Expected delta | Fails the Size check when |
|---|---|---|
| `Bug:` | 0 bytes | `import { router }` grows by `bug sized` (50 B) or more |
| `Refactor:`, `Perf:` | 0 bytes | `import { router }` grows past `large feature sized` (500 B) |
| `Build:`, `Harness:`, `Docs:`, `Test:`, `Chore:` | 0 bytes | `import { router }` grows past `large feature sized` (500 B) |
| `Feat:` | ~0 bytes in core (prefer plugins) unless priced via `Expected bytes: <N>` | `import { router }` grows past `large feature sized` (500 B) |
| Any category | None | `import { router }` exceeds `ceiling` or ships unallowlisted dev prose, `core + helpers` exceeds `fullCeiling`, or an integration exceeds its number in `budgets` |

## Budget Rules

1. **Default expected growth is ~0 bytes.**
2. **Justify deltas against expected cost, not remaining ceiling headroom.** Landing above `Expected bytes:` requires a line-by-line explanation.
3. **Thresholds catch regressions rather than setting spending targets.** Aim for 0 bytes on fixes and minimal bytes on features.
4. **Optional capabilities belong in `@nav-router/plugins/*`** unless nearly every app needs them on initial load.
5. **Strip diagnostic prose from production builds** behind `isDevelopment ? '...' : 0` so production apps never pay for dev-only explanations.
6. **Raising a ceiling for one feature does not create slack for unrelated additions.**
