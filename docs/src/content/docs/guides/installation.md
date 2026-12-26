---
title: Installation
lede: Add `nav-router` and your UI framework integration, with an optional polyfill for older browsers.
updated: 2026-12-25
---

## Install

Install `nav-router` on its own for plain DOM apps, or add the integration package for your UI framework:

```sh for="core"
npm install nav-router
```

```sh for="react"
npm install nav-router @nav-router/react
```

```sh for="preact"
npm install nav-router @nav-router/preact
```

```sh for="solid"
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

```sh for="vue"
npm install nav-router @nav-router/vue
```

```sh for="svelte"
npm install nav-router @nav-router/svelte
```

Each framework package re-exports every core helper alongside `createRouter`, so your app imports from one package. Add [`@nav-router/plugins`](/plugins/) for optional browser plugins, or see [Server rendering](/guides/server-rendering/) for server and hydration entry points.

## Browser support

`nav-router` runs on the browser's [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API), which ships natively in Chrome and Edge 105+, Firefox 147+, and Safari 26.4+.

For browsers without native `window.navigation`, such as Safari before 26.2 or Firefox before 147, install `@nav-router/polyfill`. Import it once at the top of your entry file:

```sh
npm install @nav-router/polyfill
```

```js title="app.js"
import '@nav-router/polyfill';
import { createRouter } from 'nav-router';
```

:::tip[Zero cost on modern browsers]
Browsers with native `window.navigation` skip downloading the polyfill chunk altogether.
:::

:::details[Compatibility notes for older runtimes]
- **Synchronous loading and tests:** Import `@nav-router/polyfill/sync` in `jsdom`, `happy-dom`, or Node test setups, or in bundlers that disallow top-level `await`.
- **Framework subpaths:** Import `@nav-router/preact/signals` when using Preact signals, or [`@nav-router/solid/1`](/api/solid/#solid-1) on Solid 1.8.6+.
- **Browser import maps:** Map `"nav-router"` to a CDN URL in `<script type="importmap">` when loading ES modules without a bundler.
- **Older TypeScript releases:** Full route-name and parameter inference requires TypeScript 5.9+; earlier TypeScript 5 releases fall back to loose parameter types.
:::

## TypeScript

Register your router type once so imported helpers like [`href()`](/api/router/#href) and [`navigate()`](/api/router/#navigate) check route names and required parameters across your project:

```ts title="app.ts"
import { createRouter } from 'nav-router';
import { routes } from './routes.ts';

export const router = createRouter({ mount: '#app', routes });

declare module 'nav-router' {
  interface Register {
    router: typeof router;
  }
}
```

Add `as const` when exporting routes from a separate file, and augment `'nav-router'` even when using a framework package.

Standalone views and layouts can type their props by route name with `ViewContext` or `LayoutContext`.

Next, wire up a shared layout and named routes in [Your first router](/guides/first-router/).
