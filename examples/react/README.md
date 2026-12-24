# react

the console app on the React integration: every layout, page and slot is a plain React component,
rendered with its route's context as its props.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/react` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/routes.js` — the router and every route
- `client/store.js` — the app's state: plain values the routes' data() and guards read
- `client/views/` — a React component per layout, page and slot, in jsx
- `client/app.js` — installs the plugins and starts

## layouts and slots

a layout takes the page as `children` and each named slot as a prop:

    export const TeamLayout = ({ children, sidebar, params }) => (
      <>
        <aside>{sidebar ?? <p>No sidebar on this page.</p>}</aside>
        <section>{children}</section>
      </>
    );

a route whose layout takes a slot names it in `slots`, with a view or with `null`, and any route
below can fill it, or clear it with `null`. filling a slot that no route names above is an error.

the page and the slots are rendered inside the layout, so what the layout provides with context
reaches them: `views/compact.js` is provided by the team's layout and read by its sidebar and its
pages. the layout's own state stays while the pages under it change.

## props and useRouter

a view's props are its route's context: `params`, `query`, `data`, `user`, `page`. the router
renders a view again when its route runs again, and leaves alone a layout that stands across a
navigation. what such a layout shows of the page under it, a link to mark as current or the
breadcrumb trail, is read with `useRouter`, which renders the component again only when what it
read has changed:

    const titles = useRouter((router) => router.page.titles);
    const current = useRouter(() => isCurrent('settings', { org }));

## state

the routes read the store when a navigation runs them, and nothing watches it. the user is the
exception the router knows about: `identity` is read at every navigation and a new user runs every
route again, so signing in is a write to the store and a `reload()`.
