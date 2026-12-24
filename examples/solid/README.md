# solid

the console app on the Solid integration, for Solid 2: every layout, page and slot a Solid component,
the app's state as signals the routes read, so an edit reaches the page through the router's
reactive seams.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/solid` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/routes.js` — the router, built by `solidRouter`, and every route
- `client/store.js` — the app's state: signals and a store the routes' data() and guards read
- `client/views/` — a Solid component per layout, page and slot, in jsx
- `client/app.js` — installs the plugins and mounts

## layouts and context

a layout takes `props.children` and a prop for each slot its route declares, `props.sidebar`, say. a
slot nothing fills is `undefined`, so its fallback is `{props.sidebar ?? <p>...</p>}`. what a layout
provides reaches the pages and slots inside it: `team-layout.jsx` provides the org, and
`settings-page.jsx` reads it.
