---
title: Size Budget
description: The Brotli ceiling on nav-router, the sizes a pull request is read at, and the bundle size rules for this package.
# proposed for Jack (2026-12-24): lowered from 13,000 B after D6 narrowed @semantic-ui/utils (-872 B)
ceiling: 12200
fullCeiling: 13000
sizes:
  bug sized: 50
  small feature sized: 100
  feature sized: 250
  large feature sized: 500
prose:
  - text: "Route: path '${…}' must start with parent path '${…}'"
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

> The YAML frontmatter above is read by `npm run size:check` (`tools/gates/budget.js`), and pull requests are evaluated against the `main` branch copy so a PR cannot raise its own ceiling. Only the maintainer updates `ceiling`, `sizes`, or `prose`.

## Package-Specific Thresholds

- **`ceiling`**: Maximum total Brotli-11 bytes allowed for `import { router }` (core with default `DomView` and everything it imports). Proposed at **12,200 B** (down from 13,000 B after D6); awaiting Jack's confirmation.
- **`fullCeiling`**: Maximum total Brotli-11 bytes allowed for `nav-router (full)` (`import *` without plugins), so standalone helpers (`canAccess`, `isActive`, `isCurrent`, `update`, `lazy`) cannot drift ungated. Proposed at **13,000 B**; awaiting Jack's confirmation.
- **`sizes`**: The edge of each size band the budget gate names a pull request by, in Brotli bytes added to `import { router }`. A `Bug:` PR fails at `bug sized` (50 B), and any PR fails past `large feature sized` (500 B).
- **`prose`**: Allowlist of human-readable strings permitted in production bundles (`{ text, why }`). Development error explanations are never allowlisted.

## Raising the Ceiling

The 13,000 B ceiling is not permanent, but raising it requires a recorded decision:

1. Append a dated entry to [`decisions/project.md`](decisions/project.md) (or [`decisions/package.md`](decisions/package.md) if tied to an API/architecture ruling) with:
   - The measured Brotli breakdown and why the bytes cannot live in an opt-in plugin.
   - Who reviewed and agreed.
   - An observable `Reopen:` condition.
2. Get maintainer approval before editing `ceiling` in this file.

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
