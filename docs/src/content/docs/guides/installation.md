---
title: Installation
lede: This guide covers how to install `nav-router` with a package manager or load it in the browser with an import map.
updated: 2026-12-25
---

## Install packages

Install `nav-router` on its own for plain DOM apps, or alongside your UI framework's integration package:

```sh for="core" label="Vanilla JS"
npm install nav-router
```

```sh for="react" label="React"
npm install nav-router @nav-router/react
```

```sh for="solid" label="Solid"
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

:::for[core]
Plain DOM rendering (`DomView`) is built into `nav-router` — no extra adapter package is needed to render HTML strings or DOM elements.
:::

:::for[react]
`@nav-router/react` requires `react` and `react-dom` `18` or later as peer dependencies. Import `router` and `useRouter` from `@nav-router/react`; it also re-exports every helper from `nav-router`.
:::

:::for[solid]
`@nav-router/solid` requires `solid-js` and `@solidjs/web` `2.0` or later as peer dependencies. Import `router` from `@nav-router/solid`; it also re-exports every helper from `nav-router`. On Solid 1 (`1.8.6` or later), import from [`@nav-router/solid/1`](/api/solid/#solid-1) instead, which needs `solid-js` alone.
:::

## Optional plugins

Optional integrations like `<head>` tag management and View Transitions ship in a separate package:

```sh
npm install @nav-router/plugins
```

Enable individual plugins by importing their subpath once in your entry file before `app.start()`:

```js title="app.js"
import '@nav-router/plugins/head';
import '@nav-router/plugins/view-transitions';
```

Each subpath bundles independently so unused plugins add zero bytes. See [Plugins](/plugins/) for every available plugin and its size.

## Bundlers and import maps

`nav-router` ships standard ES modules (`"type": "module"`). Bundlers such as Vite, Rollup, esbuild, and Webpack resolve bare imports and tree-shake unused helpers without extra configuration.

To run directly in the browser without a build step, map `nav-router` in a `<script type="importmap">` block before your module entry script:

```html title="index.html"
<script type="importmap">
  {
    "imports": {
      "nav-router": "https://esm.sh/nav-router"
    }
  }
</script>
<script type="module" src="./app.js"></script>
```

## TypeScript

Types ship with the packages. Tell them which router is yours, and `href()`, `navigate()`, and `isActive()` accept only the route names that exist, with the right params:

```ts title="app.ts"
import { router } from 'nav-router';

export const app = router({
  mount: '#app',
  routes,
});

declare module 'nav-router' {
  interface Register {
    router: typeof app;
  }
}
```

The module to declare is always `'nav-router'`, whichever package you import `router` from. The full types need TypeScript 6.0 or later. On TypeScript 5.x the packages fall back to loose declarations: `params`, `query` and `data` are `any`, and route names aren't checked.

A view kept in a file of its own asks for its context by its route's name. Written as a `function`, it takes the type on its parameter. Written as an arrow, it takes the type on the constant:

```ts for="core" label="Vanilla JS"
import type { ViewContext } from 'nav-router';

export function Member({ params }: ViewContext<'member'>) {
  return `<h1>Member ${Number(params.id)}</h1>`;
}

export const SignIn: (context: ViewContext<'signin'>) => string = ({ query }) =>
  `<h1>${query.returnTo ? 'Sign in to go on' : 'Sign in'}</h1>`;
```

```tsx for="react" label="React"
import type { LayoutContext, ViewContext } from '@nav-router/react';
import type { FC, ReactNode } from 'react';

export function MemberPage({ params, data }: ViewContext<'member'>) {
  return <h1>{data.name}, member {params.id}</h1>;
}

export const SignIn: FC<ViewContext<'signin'>> = ({ query }) => <a href={query.returnTo ?? '/'}>Back</a>;

// a layout written as an arrow takes a function type, not FC
export const TeamLayout: (props: LayoutContext<'team'>) => ReactNode = ({ children, sidebar }) => (
  <>
    <aside>{sidebar}</aside>
    <main>{children}</main>
  </>
);
```

```tsx for="preact" label="Preact"
import type { LayoutContext, ViewContext } from '@nav-router/preact';
import type { ComponentChildren, FunctionComponent } from 'preact';

export function MemberPage({ params, data }: ViewContext<'member'>) {
  return <h1>{data.name}, member {params.id}</h1>;
}

export const SignIn: FunctionComponent<ViewContext<'signin'>> = ({ query }) => <a href={query.returnTo ?? '/'}>Back</a>;

// a layout written as an arrow takes a function type, not FunctionComponent
export const TeamLayout: (props: LayoutContext<'team'>) => ComponentChildren = ({ children, sidebar }) => (
  <>
    <aside>{sidebar}</aside>
    <main>{children}</main>
  </>
);
```

```tsx for="solid" label="Solid"
import type { LayoutContext, ViewContext } from '@nav-router/solid';
import type { JSX } from '@solidjs/web';
import type { Component } from 'solid-js';

export function MemberPage(props: ViewContext<'member'>) {
  return <h1>{props.data.name}, member {props.params.id}</h1>;
}

export const SignIn: Component<ViewContext<'signin'>> = (props) => <a href={props.query.returnTo ?? '/'}>Back</a>;

// a layout written as an arrow takes a function type, not Component
export const TeamLayout: (props: LayoutContext<'team'>) => JSX.Element = (props) => (
  <>
    <aside>{props.sidebar}</aside>
    <main>{props.children}</main>
  </>
);
```

With the type on the arrow's own parameters, `({ query }: ViewContext<'signin'>) => ...`, TypeScript needs the app's type to check them while the app's type still needs the view. It reports that `'app' implicitly has type 'any'`, and that types in the package's `register.d.ts` circularly reference themselves.

## Browser support

`nav-router` builds on the web platform's [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API) (`window.navigation`), which is baseline across modern browsers:

- **Chrome and Edge** — 105+
- **Firefox** — 147+
- **Safari and iOS** — 26.4+

:::note[Server rendering]
The first page can be rendered on a server and taken over in the browser, with the same routes: see [Server rendering](/guides/server-rendering/). Plain `nav-router`, React, Svelte and Vue have it. The Preact and Solid packages render in the browser only for now.
:::

In older browsers without `window.navigation`, `app.start()` still matches and renders the initial URL, while `<a href>` clicks and `navigate()` fall back to standard full-page browser loads. To gate client-side navigation features explicitly, check `'navigation' in window`:

```js
if ('navigation' in window) {
  await app.start();
}
```

Next, wire up a shared layout and named routes in [Your first router](/guides/first-router/).
