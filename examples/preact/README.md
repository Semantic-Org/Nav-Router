# preact

the console app on the Preact integration: every layout, page and slot a Preact component, with
slots handed to layouts as plain props and context provided by a layout reaching every view inside
it.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/preact` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/routes.js` — the router, built by `createRouter` from `@nav-router/preact`, and every route
- `client/store.js` — the app's state: a plain object the routes' `data()` read, with writes calling `invalidate()` and sign-in assigning `router.user`
- `client/views/` — a Preact component per layout, page and slot, in jsx
- `client/app.jsx` — installs the plugins and renders `<RouterView router={app} />`

## what a view is told

a view's props are its route's context (`params`, `query`, `data`, `user` and `page`) together with
the filled slots its layout declares (`children`, `breadcrumbs`, `sidebar`). a layout kept across a
navigation is not remade, so what it reads of the current page it reads through `useRouter`, and
what it provides through `createContext` reaches the views in its slots.

## signals

`@nav-router/preact/signals` is the same router on `@preact/signals`: a `data()` or a guard that
reads a signal runs again when it moves, and a kept layout wakes only for the keys it read.
