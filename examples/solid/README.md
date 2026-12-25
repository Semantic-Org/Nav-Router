# solid

a small console app on `@nav-router/solid`, for Solid 2. every layout, page and slot is a Solid component, and
the app's own state is in signals and a store that the routes read, so an edit shows wherever it is read.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/solid` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/main.jsx` — installs the plugins and renders `<RouterView router={app} />`
- `client/routes.js` — the router and every route
- `client/store.js` — the app's state: signals and a store the routes' data() and guards read
- `client/views/` — a Solid component per layout, page and slot, in jsx

## layouts and context

a layout takes `props.children` and a prop for each slot its route declares, `props.sidebar`, say. a
slot nothing fills is `undefined`, so its fallback is `{props.sidebar ?? <p>...</p>}`. what a layout
provides reaches the pages and slots inside it: `team-layout.jsx` provides the org, and
`settings-page.jsx` reads it.
