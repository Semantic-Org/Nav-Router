---
title: Installation
lede: This guide covers how to install `nav-router` for your framework and set up TypeScript or browser polyfills.
updated: 2026-12-25
---

## Install packages

Install `nav-router` on its own for plain DOM apps, or add the integration package for your UI framework:

```sh for="core" label="Vanilla JS"
npm install nav-router
```

```sh for="react" label="React"
npm install nav-router @nav-router/react
```

```sh for="preact" label="Preact"
npm install nav-router @nav-router/preact
```

```sh for="solid" label="Solid"
npm install nav-router @nav-router/solid solid-js @solidjs/web
```

```sh for="vue" label="Vue"
npm install nav-router @nav-router/vue
```

```sh for="svelte" label="Svelte"
npm install nav-router @nav-router/svelte
```

:::for[core]
Plain DOM rendering is built into `nav-router`, so HTML strings, DOM nodes, and Web Components work without an extra adapter package.
:::

:::for[react]
[`@nav-router/react`](/api/react/) requires React 18 or later as a peer dependency and re-exports every core helper alongside `createRouter`. Import your router factory, components, and navigation helpers from the same package.
:::

:::for[preact]
[`@nav-router/preact`](/api/preact/) requires Preact 10.28.4 or later and re-exports every core helper. Apps built on Preact signals can import from `@nav-router/preact/signals` instead.
:::

:::for[solid]
[`@nav-router/solid`](/api/solid/) targets Solid 2.0 or later and re-exports every core helper. Apps on Solid 1.8.6 or later can import from [`@nav-router/solid/1`](/api/solid/#solid-1) instead.
:::

:::for[vue]
[`@nav-router/vue`](/api/vue/) requires Vue 3.5 or later as a peer dependency and re-exports every core helper alongside `createRouter`. Import both your router factory and navigation helpers from that package.
:::

:::for[svelte]
[`@nav-router/svelte`](/api/svelte/) requires Svelte 5.18 or later as a peer dependency and re-exports every core helper alongside `createRouter`. Import both your router factory and navigation helpers from that package.
:::

## Optional plugins

Add optional browser features like metadata management or View Transitions by installing [`@nav-router/plugins`](/plugins/) alongside your router:

```sh
npm install @nav-router/plugins
```

Import each plugin or helper directly from its `@nav-router/plugins/*` subpath, so unused plugins add zero bytes to your bundle. Import them before creating your router:

```js title="app.js"
import '@nav-router/plugins/head';
import '@nav-router/plugins/view-transitions';
import { confirmLeave } from '@nav-router/plugins/confirm-leave';
import { preload } from '@nav-router/plugins/preload-intent';
```

## Bundlers and import maps

Every package ships standard ES modules, so Vite, Rollup, esbuild, and Webpack resolve bare imports and tree-shake unused helpers without extra configuration.

To load `nav-router` directly in the browser without a build step, add an import map before your entry module script:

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

Register your router type once so imported helpers like `href()` and `navigate()` check route names and required parameters across your project.

When exporting routes from a separate module, add `as const` so TypeScript preserves literal path strings instead of widening them to `string`. Otherwise parameter types cannot be inferred from your path patterns:

```ts title="app.ts"
import { createRouter } from 'nav-router';
import { routes } from './routes.ts';

export const router = createRouter({
  mount: '#app',
  routes,
});

declare module 'nav-router' {
  interface Register {
    router: typeof router;
  }
}
```

Always augment `'nav-router'` even when creating your router from a framework package. Full route-name and parameter inference runs on TypeScript 5.9 or later, with loose fallback types included for earlier TypeScript 5 releases.

When a view or layout lives in its own file, type its props by route name with `ViewContext` or `LayoutContext`:

```ts for="core" label="Vanilla JS"
// views.ts
import type { ViewContext } from 'nav-router';

export function MemberPage({ params }: ViewContext<'member'>) {
  return `<h1>Member ${Number(params.id)}</h1>`;
}

export const SignInPage: (context: ViewContext<'signin'>) => string = ({ query }) =>
  `<h1>${query.returnTo ? 'Sign in to continue' : 'Sign in'}</h1>`;
```

```tsx for="react" label="React"
// views.tsx
import { useView } from '@nav-router/react';
import type { LayoutContext, ViewContext } from '@nav-router/react';
import type { FC } from 'react';

export function MemberPage() {
  const { params, data } = useView('member');
  return <h1>{data.name}, member {params.id}</h1>;
}

export const SignInPage: FC<ViewContext<'signin'>> = ({ query }) => (
  <a href={query.returnTo ?? '/'}>Back</a>
);

export const TeamLayout: FC<LayoutContext<'team'>> = ({ children, sidebar }) => (
  <>
    <aside>{sidebar}</aside>
    <main>{children}</main>
  </>
);
```

```tsx for="preact" label="Preact"
// views.tsx
import type { LayoutContext, ViewContext } from '@nav-router/preact';
import type { FunctionComponent } from 'preact';

export function MemberPage({ params, data }: ViewContext<'member'>) {
  return <h1>{data.name}, member {params.id}</h1>;
}

export const SignInPage: FunctionComponent<ViewContext<'signin'>> = ({ query }) => (
  <a href={query.returnTo ?? '/'}>Back</a>
);

export const TeamLayout: FunctionComponent<LayoutContext<'team'>> = ({ children, sidebar }) => (
  <>
    <aside>{sidebar}</aside>
    <main>{children}</main>
  </>
);
```

```tsx for="solid" label="Solid"
// views.tsx
import type { LayoutContext, ViewContext } from '@nav-router/solid';
import type { JSX } from '@solidjs/web';
import type { Component } from 'solid-js';

export function MemberPage(props: ViewContext<'member'>) {
  return <h1>{props.data.name}, member {props.params.id}</h1>;
}

export const SignInPage: Component<ViewContext<'signin'>> = (props) => (
  <a href={props.query.returnTo ?? '/'}>Back</a>
);

export const TeamLayout: (props: LayoutContext<'team'>) => JSX.Element = (props) => (
  <>
    <aside>{props.sidebar}</aside>
    <main>{props.children}</main>
  </>
);
```

```vue for="vue" label="Vue"
<!-- MemberPage.vue -->
<script setup lang="ts">
import type { Data, Params } from '@nav-router/vue';

defineProps<{
  params: Params<'member'>;
  data: Data<'member'>;
}>();
</script>

<template>
  <h1>{{ data.name }}, member {{ params.id }}</h1>
</template>
```

```svelte for="svelte" label="Svelte"
<!-- MemberPage.svelte -->
<script lang="ts">
  import type { ViewContext } from '@nav-router/svelte';

  let { params, data } = $props() as ViewContext<'member'>;
</script>

<h1>{data.name}, member {params.id}</h1>
```

:::for[react]
In React, calling [`useView()`](/api/react/#useview) with a route name infers parameters, query values, and loaded data without a prop type annotation.
:::

For arrow-function views referenced by your routes, place the type annotation on the variable rather than destructured parameters so TypeScript resolves the router type.

## Browser support

Modern browsers implement the [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API) natively across desktop and mobile engines. Client-side link interception, history state, and request cancellation run directly on the platform:

- **Chrome and Edge** — 105+
- **Firefox** — 147+
- **Safari and iOS** — 26.4+

To support older browsers without `window.navigation`, install `@nav-router/polyfill` and load it conditionally before starting your router so modern browsers download zero extra code:

```sh
npm install @nav-router/polyfill
```

```js title="app.js"
if (!('navigation' in window)) {
  await import('@nav-router/polyfill');
}

await router.start();
```

For unit tests running in `jsdom` with Vitest, import the synchronous polyfill entry in your test setup file:

```js title="vitest.setup.js"
import '@nav-router/polyfill/sync';
```

:::note[Server rendering]
You can also render the initial request on a server and hydrate it in the browser using the same route tree. Every framework integration includes server and hydration entry points; see [Server rendering](/guides/server-rendering/).
:::

Next, wire up a shared layout and named routes in [Your first router](/guides/first-router/).
