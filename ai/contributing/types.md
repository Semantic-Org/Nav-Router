---
title: Type Declarations Guide
description: How types work in nav-router. Hand-written .d.ts files that ship to consumers, kept apart from the JS source. Covers where each file lives, how plugins and integrations add to the router's types, comments and links, and where to stop.
keywords: [types, typescript, d.ts, declaration files, type definitions, JSDoc, declaration merging, Register, IDE support]
audience: contributing
skill: types
type: skill
---

# Type Declarations Guide

> **Skill:** `types`
> **Purpose:** How to write and maintain the `.d.ts` files nav-router ships

---

## The Philosophy

**Golden rule: Types are a service to consumers, not a development methodology.**

This is a JavaScript codebase. The files in `src/` are plain JS with no type annotations. Types exist because TypeScript users expect them: they power autocomplete, parameter hints and error checking in an editor. They are a maintenance obligation, not a design tool.

In nav-router that service has one main job. The declarations read an app's routes as they are written, with nothing generated, so that `href()`, `navigate()` and a view's `params` are checked against the routes the app has. Where TypeScript can follow the routes, write the type. Where it can't, say so in the comment and leave the type open.

---

## Architecture

Types live in hand-written `.d.ts` files, apart from the source they describe.

```
src/                           types/
  index.js                       index.d.ts
  router.js                      router.d.ts
  route.js                       route.d.ts
  navigator.js                   navigator.d.ts
  view.js                        view.d.ts
  reactive-router.js             reactive-router.d.ts
  helpers/                       helpers/
                                 register.d.ts        types only
                                 route-map.d.ts       types only
                                 route-options.d.ts   types only
                                 paths.d.ts           types only
                                 specs.d.ts           types only
                                 names.ts             types only, the one .ts
                                 loose/               for TypeScript before 5.9

packages/plugins/src/head.js   packages/plugins/types/head.d.ts
integrations/react/index.js    integrations/react/index.d.ts
packages/core/index.js         packages/core/index.d.ts
```

Nothing here is generated. Running `tsc --declaration` on untyped JS gives stubs full of `any`. The files are written by hand to say what the API promises, with the generics and conditional types that can't be inferred from the source.

### Why not JSDoc in source?

- **Clutter.** Type annotations would double the weight of every function without helping a contributor who reads the source.
- **Two audiences, two files.** Contributors read `src/`. Consumers read what their editor takes from the declarations.
- **TypeScript features.** Reading a route tree needs real TypeScript, not JSDoc's version of it.

### Why not TypeScript source?

The router is JavaScript and runs without a compile step. Moving the source to `.ts` would add a build to every contributor's day for a benefit only TypeScript consumers see.

---

## The Mirror Structure

Every module in `src/` that an app can import has a `.d.ts` of the same name in `types/`, and `types/index.d.ts` re-exports from them as `src/index.js` does.

Relative imports in a `.d.ts` always carry the `.js` extension, like the source they describe. Without it they fail to resolve under `--moduleResolution nodenext`.

Six files in `types/` have no source beside them:

| File | What it holds |
|---|---|
| `register.d.ts` | The names an app writes: `Register`, `RouteName`, `Params`, `Query`, `Data`, `Args`, `ViewContext`, `LayoutContext`, `LinkTo` |
| `route-map.d.ts` | Every named route in a tree, by name |
| `route-options.d.ts` | What a route may be written with, and what each of its functions is called with |
| `paths.d.ts` | A path's params, read from the path as text |
| `specs.d.ts` | Param and query specs, and the type each coerces to |
| `names.ts` | The short names an editor prints for the types worked out from a route tree |

An integration has no `src/` folder, so its one declaration file sits beside `index.js`. Preact has a second, `signals.d.ts`, for its second entry. `@nav-router/core` is an alias, and its declaration is one line: `export * from 'nav-router';`.

---

## Package.json Wiring

The root package declares its types in three places:

```json
{
  "types": "types/index.d.ts",
  "typesVersions": {
    "<5.9": { "types/index.d.ts": ["types/loose/index.d.ts"] }
  },
  "exports": {
    ".": {
      "types@<5.9": "./types/loose/index.d.ts",
      "types": "./types/index.d.ts",
      "development": "./src/development/index.js",
      "default": "./src/index.js"
    }
  },
  "files": ["src", "types", "README.md", "LICENSE"]
}
```

The reactive entry, `nav-router/reactive`, is wired the same way with its own two files. The `types` conditions come before `development` and `default`, since an export's conditions are read in order. `files` has to include `types`, or the folder doesn't ship.

The plugins map every entry at once: `"./*": { "types": "./types/*.d.ts", "default": "./src/*.js" }`. An integration names its one file in both `types` and `exports["."].types`.

---

## The Loose Declarations

`types/loose/` is what TypeScript older than 5.9 is given. The full declarations are run on 5.9 and later and on nothing older, so an older version is not promised to read a route tree rightly: names can go missing and literal paths widen, and correct code is then told it is wrong. The loose files read nothing. Every route name is a string, and every `params`, `query` and `data` is open.

One rule keeps them useful: **everything an app can import from the full declarations is there under the same name.** When you add an export to `types/index.d.ts`, add it to `types/loose/index.d.ts` in the same change.

`npm run types:check` holds the two together, and runs in CI. It fails when the loose files lack an exported name, a class member, or a type parameter that the full ones have, when they still export a name the full ones have dropped, when a function, a class or an interface there has become a mere type, and when an integration or a plugin imports a name or declares into an interface that the loose entry it would be given doesn't have in the same form. It reads the files as text, so it needs no TypeScript installed. It does not compile anything: that an app compiles on TypeScript 5 is still checked by compiling one.

---

## Adding to the Router's Types From Another Package

A plugin or an integration doesn't export router types of its own. It declares into interfaces that `nav-router` leaves open:

```ts
import type { LeaveContext } from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    confirm?: (message: string, context: LeaveContext) => boolean | Promise<boolean>;
  }
}
```

| Interface | Who declares into it | What it adds |
|---|---|---|
| `RouterSettings` | A plugin | A setting, such as `confirm` |
| `RouteExtensions<Context>` | A plugin | A route option, such as `canLeave` or `meta` |
| `Router<Routes>` | A plugin | A method, such as `confirmLeave()` |
| `ViewKinds<Context>` | An integration | Its component type, as a kind of view |
| `ViewProps` | An integration | What every view is handed beside its context, such as `children` |
| `Register` | The app | Its own router, and the type of its user |

So importing a plugin is what makes its options known to TypeScript.

Import from `nav-router` by its published name and with `import type`, never by a relative path into another package.

---

## Comments

A consumer reads these comments in an editor's hover, so they are written for somebody who has never seen the source.

- **Every public name says what it is in one sentence.** Say what it does for the app, and leave out how.
- **`@param name - text`** for each argument, with no full stop at the end.
- **One `@example`** where a call isn't obvious from its name.
- **One `@see`** to the heading in the docs that explains it.
- **The docs' words.** Guard, `data` function, lifecycle callback, lazy view, pending, cancelled, reactive, extension point, full path, catch-all segment. If the docs call it one thing, the comment doesn't call it another.
- **An extension point says so first:** "An extension point for a plugin: a navigation has started."

Put an option's comment on its property in the interface. An editor then shows it where the option is written, inside `router({ ... })` as well.

What a package declares into `nav-router` is described on the member it adds, since that is where an editor shows it.

### The type above the comment

An editor prints the type first and the comment under it, and TypeScript prints a generic type with everything in its brackets. A context worked out from the whole route tree came to forty lines, and nobody saw the comment. So wherever a type is built from the routes that were written, the declarations name it in `types/names.ts` and hand on that name:

```ts
title: string | ((context: Contexts<Read>['title']) => string);   // shown as `(context: TitleContext) => string`
title: string | ((context: TitleContextWith<Read>) => string);    // shown with every route in it
```

That file is a `.ts` because only a class or a function with a body can hold such a name. Its first comment says how it works. After a change to the route types, hover `title`, `index`, `routes`, `data` and the router itself in an app with two levels of routes, and read what you see.

---

## `@see` Links

A link is the page's path under `docs/src/content/docs/`, with a slash at the end, and the heading's id:

```
docs/src/content/docs/api/router.md, heading "href()"
→ https://navrouter.dev/api/router/#href

docs/src/content/docs/plugins/confirm-leave.md, heading "Settings"
→ https://navrouter.dev/plugins/confirm-leave/#settings
```

```ts
/**
 * Builds a URL for a route.
 *
 * @see {@link https://navrouter.dev/api/router/#href href}
 */
```

A plugin's setting links to that plugin's Settings heading, a route option to its Route options heading, and a method to a heading of its own.

A link to a heading that isn't there is the easiest fault to make here, because nothing fails. After a change, build the docs with `npm -w docs run build` and look for the id in the built page, such as `id="href"` in `docs/dist/api/router/index.html`.

---

## `@internal` Tags

A name that only the declarations use is marked `@internal`, with the reason in a sentence:

```ts
/**
 * The routes of the registered router, by name.
 *
 * @internal The imported helpers name it. An app writes `RouteName`, `Params<'member'>` and the rest.
 */
```

The sentence tells a reader who lands there what to write in its place.

---

## When to Update Types

Types change in the same pull request as the code they describe.

**Must update types:**
- A new export, method, setting or route option
- A changed signature
- A renamed export
- A new plugin setting, route option or method, in that plugin's own file
- Anything above, again, in `types/loose/`

**Skip types:**
- Internal refactoring that changes no public name
- Bug fixes that don't alter a signature

---

## Where Types Can't Help

Some of what the router does is only known when the app runs. Don't fight TypeScript to cover it. Say it in the comment.

- **Data that wasn't read yet.** Inside one nested `routes` object, a view written beside or below a `data` function that takes its context without a type, `data: ({ params }) => ...`, reads `data` as `any`. A view in a function of its own, typed by its route's name, reads it typed.
- **Routes added later.** A router given no routes has them added with `section()` and `route()`, so it accepts any route name. The route itself is checked: `href(member, { ... })`.
- **Before `Register` is declared,** the imported helpers refuse a route name. They can't know the names, and a typed helper that checked nothing would be worse than none.
- **`update()`** changes the args of whichever route is current, which is only known when it runs. It takes any key that some route declares.
- **A component typed by its own router.** A view that names its route, in a file the router imports, can lead TypeScript round in a circle. The Svelte and Vue READMEs say how each avoids it.

`any`, with a comment that says why, is the honest type in these places.

---

## Quick Reference

### New module checklist

1. Create `types/module-name.d.ts` to match `src/module-name.js`
2. Export from `types/index.d.ts`, and from `types/loose/index.d.ts`
3. Give each public name its sentence, its `@param` lines and its `@see`
4. Mark what only the declarations use as `@internal`, with the reason
5. Build the docs and check that each new link lands

### What goes where

| | JS source | Type declarations |
|--|--|--|
| Type annotations | No | Yes |
| JSDoc comments | No | Yes |
| `@see` links | No | Yes, on public names |
| Runtime code | Yes | No |
| Interfaces and type aliases | No | Yes |

---

## Related Skills

| Skill | Use when... |
|-------|-------------|
| **Coding Standards** (`coding-standards.md`) | Shaping the code the types describe |
| **Docs Writing** (`docs-writing.md`) | Writing the page a `@see` link leads to |
