# <img alt="" src=".github/logo.svg" height="47" align="absmiddle"> Nav Router

> A thin router built on the browser's Navigation API

- One route tree for paths, params, guards, data and views
- Typed params and query, coerced before your code reads them
- Nested layouts and named slots
- Lazy views, loaded with their route
- Plugins you import only if you use them
- About 12 KB brotli, with no framework required

Nav Router leaves navigation to the platform. The browser's [Navigation API](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_API) intercepts links, history, focus and scroll, and the router adds what an app declares on top: which route a URL matches, who may enter it, what data it loads and what it shows.

```js
import { createRouter, lazy } from 'nav-router';

export const router = createRouter({
  title: 'Acme',
  layout: RootLayout,
  index: { path: '/', view: HomePage },
  routes: {
    team: {
      path: '/team/:org',
      layout: TeamLayout,
      data: ({ params, signal }) => api.team(params.org, { signal }),
      routes: {
        members: {
          path: '/team/:org/members',
          view: lazy(() => import('./members.js')),
        },
        settings: {
          path: '/team/:org/settings',
          permission: ({ user }) => user?.role === 'admin',
          view: SettingsPage,
        },
      },
    },
  },
});

router.start();
```

[Read the Docs to Learn More](https://navrouter.dev).

## Requirements

- **Browsers:** Chrome and Edge 105, Firefox 147, Safari and iOS 26.4, or later. In an older browser every link loads a new document.
- **TypeScript:** Route names, params, query and `data` are checked on **TypeScript 6.0 or later**. On TypeScript 5.x the packages fall back to loose declarations: `params`, `query` and `data` are `any` and route names aren't checked, so a `strict` build needs a type on a callback over `data`, as in `data.members.map((m: Member) => ...)`.

## Packages

| Package | Description |
| --- | --- |
| [nav-router](src) | The router and the reactive scaffold integrations build on |
| [@nav-router/react](integrations/react) | Nav Router for React 18 and 19 |
| [@nav-router/vue](integrations/vue) | Nav Router for Vue 3.5+ |
| [@nav-router/svelte](integrations/svelte) | Nav Router for Svelte 5.18+ |
| [@nav-router/solid](integrations/solid) | Nav Router for Solid 2 |
| [@nav-router/preact](integrations/preact) | Nav Router for Preact 10.28.4+ (with `@nav-router/preact/signals`) |
| [@nav-router/plugins](packages/plugins) | Optional plugins (`announcer`, `chunk-reload`, `confirm-leave`, `head`, `preload-intent`, `sitemap`, `timeline`, `view-transitions`) |
| [@nav-router/core](packages/core) | The router under its scoped name, a thin re-export |

## Examples

Each example is a small Vite app. Install once at the root, then run one by name.

```sh
npm install
npm run flat     # a flat route table
npm run nested   # nested layouts and slots
npm run react    # React components
npm run vue      # Vue 3 components
npm run svelte   # Svelte 5 components
npm run solid    # Solid 2 components
npm run preact   # Preact components
```

## License

[ISC](LICENSE)
