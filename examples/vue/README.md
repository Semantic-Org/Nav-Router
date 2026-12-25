# vue

the console app on the Vue integration: every layout, page and slot a Vue single-file component,
the app's state as refs the routes read, so an edit reaches the page by itself.

## run

    npm install
    npm run dev

then open http://localhost:5173

(inside this repo `nav-router` and `@nav-router/vue` are workspace packages, so `npm install` at
the root links them and brings vite; the versions here are what a clone of this example alone
installs from npm)

## the layout

- `client/routes.js` — the router, built by `@nav-router/vue`, and every route
- `client/store.js` — the app's state: refs the routes' data() and guards read
- `client/views/` — a Vue component per layout, page and slot
- `client/app.js` — installs the plugins and mounts

## a view gets its context as props

a view declares the props it reads, `defineProps(['params', 'data'])`, and is handed those: `params`,
`query`, `data`, `user`, `page`, `route` and `router`. they are live as the router moves. a component
deeper down is passed them as in any Vue app, or reads the router with `getRouter()`, `isActive()` and
`href()`.

## slots

a layout is a Vue component with Vue's own slots: `<slot />` is where the pages go, and
`<slot name="sidebar">` a named one, its children the fallback. the layout's route fills a named
slot for every page below it, `slots: { sidebar: TeamSidebar }`. a page can fill it with a view of its own,
or clear it with `null`, as the print page does.

## links

a link is an `<a>` with `href()`. in a menu it's a `<NavLink>`, which has `aria-current` while somebody
is on its page or in its section, so one line of css marks it:

```vue
<a :href="href('team', { org: 'acme' })">Open Team Acme</a>
<NavLink to="team" :args="{ org: 'acme' }">Acme</NavLink>
```

## provide and plugins

what a layout provides reaches every page and slot inside it. a Vue plugin, a global component or an app
wide provide goes in `setupApp` on the router:

```js
const pinia = createPinia();
createRouter({ setupApp: (app) => app.use(pinia) });
```
