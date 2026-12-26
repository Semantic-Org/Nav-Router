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

- `client/main.jsx` — the react entry: the plugins, and `<RouterView>` in react's own root
- `client/routes.js` — the router and every route
- `client/store.js` — the app's state: plain values the routes' data() reads, and who signs in
- `client/views/` — a React component per layout, page and slot, in jsx

## pages, and what they read

a page asks for what its route knows by the route's name, and so does any component inside it, however
deep. nothing is passed down:

    const Profile = () => {
      const { data } = useView('member');
      return <h3>{data.member.name}</h3>;
    };

a section's name works on every page inside it, in its layout and in its slots: `useView('team')`. the
same values arrive as props, which is what the status views and the breadcrumbs use.

## layouts and slots

a layout takes the page as `children` and each named slot as a prop:

    export const TeamLayout = ({ children, sidebar }) => (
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

## links

a link is an `<a>` with `href()`. in a menu it's a `<NavLink>`, which has `aria-current` while somebody
is on its page or in its section, so one line of css marks it:

    <a href={href('team', { org: 'acme' })}>Open Team Acme</a>
    <NavLink to='team' args={{ org: 'acme' }}>Acme</NavLink>

## the filter

it lives in the url, so it can be shared and stays across a reload. `update({ filter })` writes it in
place, and the field reads the address the router is on its way to with `useRouter`, so it never waits
for the page.

## signing in

the router keeps the user, and `store.js` assigns it: `getRouter().user = person`. the page on screen
is checked again for them, so signing out of the settings leads to the sign-in page, and signing in as
an admin on the refusal brings the settings back. nothing calls `reload()`.
