# svelte

the console app on the Svelte 5 integration: every layout, page and slot is a plain Svelte 5
component, layouts take `children` and named snippets as props, `setContext` crosses from a
layout into every page and slot below it, and the app's state is `$state` the routes read, so an
edit shows wherever that state is read.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/svelte` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/app.js` and `client/App.svelte` — installs the plugins and mounts `<RouterView router={app} />`
- `client/routes.js` — the router, built by `createRouter`, and every route
- `client/store.svelte.js` — the app's state: one `$state` object the routes' data() and guards read
- `client/views/` — a plain Svelte 5 component per layout, page and slot

## slots

a layout is ordinary Svelte 5. it takes `children` and any named slot props declared on its route
(such as `breadcrumbs` or `sidebar`) as snippets via `$props()`, renders them with `{@render ...}`,
and writes fallbacks with ordinary `{#if sidebar} ... {:else} ... {/if}`.

## context

every view below a layout renders inside that layout's snippet tree, so `setContext` in a layout
reaches every page and named slot below it through ordinary `getContext`.
