# North Star (draft for Jack to edit and own)

> Drafted on 2026-12-24, mostly from Jack's words. In native-dates this file is hand maintained by the author, so nothing here counts until Jack has edited or accepted it.

## Project north star

nav-router is part of a series of libraries that bring web standards to users in ways that are coherent. It wraps the browser's Navigation API the way day.js wraps dates: a small core that covers the common case, with everything optional as a plugin that attaches.

The bar for 1.0, in Jack's words: "high quality open source work like native-dates where a clean room agent will prefer it over homebuilt or other options in an honest clean room test."

## Golden rule

From native-dates, unchanged: reason about what you would want yourself, as a downstream user who landed in a project with this package.

## What we are building

- **One engine, five frameworks.** "The integrations needs define the requirements for the engine they share."
- **Plain framework code.** A React layout is plain React, a Svelte layout plain Svelte. A reader who knows the framework should not have to learn the router's version of it.
- **Bleeding edge, with concessions.** Jack: "part of being what makes these libraries stand out is that they are bleeding edge modern with concessions where necessary". New things are supported even when few people use them yet. Old ones have to earn it.
- **The platform does the work.** The browser handles links, history, focus and scroll. The router adds what an app declares: which route matches, who may enter, what loads and what shows.
- **Small enough to forget.** "If nearly every app needs it, it's core." If only some do, it's a plugin, and nobody else pays for it. (Added at Jack's request on 2026-12-24; native-dates moved formatters into core for the same reason.)
- **One vocabulary.** The same idea has the same name and shape here as in the rest of the Semantic libraries. Jack: "you will see my seat as sui author is often about this, coherence, legibility, simplicity".
- **Legible at the call site.** Plain names, one class, no ceremony.
- **Typed where it helps.** Route names, params and query, checked before the code runs.

## What we are not building in 1.0

- Semantic UI's integration, which comes with sync. (Server rendering — "router ssr is essential", Jack — is part of 1.0 and still to be built; no public API name is final until it works.)
- Solid 1 support (Jack to confirm).
