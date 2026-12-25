---
title: Navigation and links
lede: This guide covers how links and forms work with the Navigation API alongside programmatic navigation helpers.
updated: 2026-12-25
---

## Links and GET forms

Because `nav-router` listens to the browser's Navigation API, you write ordinary `<a href>` links and `<form method="get">` forms instead of importing a framework `<Link>` component:

```html
<a href="/teams/acme/members">Members</a>

<form method="get" action="/projects/acme/issues">
  <input type="search" name="q" placeholder="Search issues" />
  <button type="submit">Search</button>
</form>
```

Standard HTML behaviors pass straight through to the browser without interception:

- **New tabs and modifier keys** — `target="_blank"`, middle-clicks, and Cmd/Ctrl/Shift-clicks open natively in the browser.
- **Downloads and external links** — links with `rel="external"`, a `download` attribute, or a cross-origin URL bypass the router. Chrome and Edge before 135 don't report which link was clicked, so there a `rel="external"` link to a URL that a route matches stays in the app.
- **Unmatched URLs and `POST` forms** — URLs that match no route and `<form method="post">` submissions fall through to normal browser navigation.
- **Same-page `#hash` jumps** — anchor links on the current URL scroll to the target element without re-running guards or `data`.

## Building URLs with `href()`

Hardcoding path strings scatters route patterns across your templates. Call [`href()`](/api/router/#href) with a route name and an `args` object so path structure stays in one place:

```js
import { href } from 'nav-router';

// :params fill the path; remaining keys become query parameters
href('issues', { org: 'acme', status: 'closed', page: 2 });
// => '/projects/acme/issues?status=closed&page=2'

// Default query values are omitted; Boolean params serialize as bare flags
href('issues', { org: 'acme', status: 'open', archived: true });
// => '/projects/acme/issues?archived'
```

- **Flat `args` splitting** — keys declared as `:params` on the target route fill path segments (throwing if a required param is missing), and every other key becomes a query parameter.
- **Clean query strings** — values matching their declared `default` (`status: 'open'` above) are omitted, `Boolean` flags serialize as `?archived`, and `base` is prepended automatically.
- **Query carry-over and hashes** — pass `{ keepQuery: true }` as the third argument to preserve current query values, or `{ hash: 'comments' }` to append `#comments`.

## Programmatic navigation

Import navigation helpers directly from `nav-router` (or your framework integration) to navigate from event handlers or form actions:

```js
import { back, navigate, reload, replace, update } from 'nav-router';

// Navigate to a route (await .finished if you need data to settle)
await navigate('member', { org: 'acme', id: 42 }).finished;

// Replace the current history entry instead of pushing a new one
replace('onboarding-complete');

// Update query or params on the current route in place
update({ status: 'closed', q: undefined });

// Re-run guards and data after saving server changes
await reload().finished;

// Step back inside your app, or fall back when opened in a new tab
back('projects', { org: 'acme' });
```

- **[`update()`](/api/update/)** — merges keys into the current route's `params` and `query` with `history: 'replace'` while keeping scroll and focus untouched. Pass `undefined` to remove a key.
- **[`reload()`](/api/router/#reload)** — re-runs `identity`, guards, and `data` for the current URL without a full browser refresh.
- **[`back(fallback, args)`](/api/router/#back)** — steps back when `router.canGoBack` is `true` (meaning the previous session entry belongs to this router). When a user opened the link directly in a new tab or arrived from another site, it navigates to `fallback` (defaulting to `'/'`) so in-app Back buttons never leave your site. Try it in the [Back and forward example](/examples/back-and-forward/).

## Styling active links

Use [`isActive()`](/api/is-active/) to highlight a parent section while any child page beneath it is open, and `isCurrent()` when a link should only match the exact leaf page:

:::truth
| Call | On `/settings` | On `/settings/billing` |
| --- | --- | --- |
| `isActive('settings')` | true | true |
| `isCurrent('settings')` | true | false |
| `isCurrent('billing')` | false | true |
:::

Pass a second `args` object (such as `isActive('team', { org: 'acme' })`) when the link only matches specific parameter or query values. In persistent layouts, subscribe to router changes so active classes update as child pages change:

```js for="core" label="routes.js"
import { href, isActive } from 'nav-router';

app.subscribe(() => {
  document.querySelector('[data-nav="settings"]')
    ?.classList.toggle('active', isActive('settings'));
});
```

```jsx for="react" label="routes.jsx"
import { href, isActive, useRouter } from '@nav-router/react';

export function NavLink({ to, args, children }) {
  const active = useRouter(() => isActive(to, args));
  return (
    <a href={href(to, args)} className={active ? 'active' : undefined}>
      {children}
    </a>
  );
}
```

```tsx for="solid" label="routes.tsx"
import { href, isActive } from '@nav-router/solid';

export function NavLink(props) {
  return (
    <a href={href(props.to, props.args)} class={{ active: isActive(props.to, props.args) }}>
      {props.children}
    </a>
  );
}
```

In TypeScript, give the component `LinkTo` as the type of its two props. `to` and `args` are then checked together against your routes, so a name that isn't a route, or a route's missing param, is an error where the link is written:

```tsx for="react" label="React"
import { href, isActive, type LinkTo, useRouter } from '@nav-router/react';
import type { ReactNode } from 'react';

export function NavLink({ to, args, children }: LinkTo & { children?: ReactNode }) {
  const active = useRouter(() => isActive(to, args));
  return (
    <a href={href(to, args)} className={active ? 'active' : undefined}>
      {children}
    </a>
  );
}
```

```tsx for="solid" label="Solid"
import { href, isActive, type LinkTo } from '@nav-router/solid';
import type { JSX } from '@solidjs/web';

export function NavLink(props: LinkTo & { children?: JSX.Element }) {
  return (
    <a href={href(props.to, props.args)} class={{ active: isActive(props.to, props.args) }}>
      {props.children}
    </a>
  );
}
```

A component generic over the route's name, `NavLink<To extends RouteName>`, can't hand its `args` on to `href()`: TypeScript refuses it with TS2345. `LinkTo` is the form that works.

## Scroll and focus

Navigating to a new page scrolls to the top of the window (or to `#hash`) and resets focus after the new view renders. Query-only changes on the current route (along with `update()` and `reload()`) leave scroll and focus in place so typing in a filter input never jumps the page. To choose for yourself, pass `resetScroll` or `resetFocus` to [`navigate()`](/api/router/#navigate): `navigate('members', { page: 2 }, { resetScroll: true })` starts the next page of a list at the top.

On Back and Forward navigation, the browser restores window scroll position automatically. If your layout scrolls inside inner containers instead of the window, list their selectors in `restoreScroll`:

```js title="app.js"
const app = router({
  mount: '#app',
  restoreScroll: ['.sidebar', '.main-pane'],
  routes,
});
```

A page that draws a skeleton and then fetches its own rows is still short when the scroll is put back, so Back lands at the top. Loading the rows in the route's [`data`](/guides/loading-data/) avoids it, because the page isn't drawn until they are in. Where the page has to load them itself, name `html` in `restoreScroll` so the router restores the window too, and return a promise from `onRender` on Back and Forward that settles when the rows are in:

```js title="app.js"
const app = router({
  mount: '#app',
  restoreScroll: 'html',
  onRender: (page, event) => (event?.navigationType === 'traverse' ? rowsIn() : undefined),
  routes,
});
```

`rowsIn()` stands for a function of yours that returns that promise. Settle it when the rows fail too, since the navigation isn't finished until it does. A click on another link still goes through at once.
