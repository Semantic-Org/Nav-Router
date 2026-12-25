---
title: Testing
lede: This guide covers testing React routes and components in Vitest with jsdom, in a real browser, and in plain Node.
updated: 2026-12-25
---

Environments like jsdom do not ship the browser Navigation API natively. Importing `@nav-router/polyfill/sync` installs a synchronous Navigation API environment so your route and component tests run directly in Vitest.

## Component and route tests in Vitest

Import `@nav-router/polyfill/sync` at the top of your test file or in a shared Vitest setup module, then render [`<RouterView>`](/api/react/#routerview) or mount your router into a container element:

```jsx title="app.test.jsx"
import '@nav-router/polyfill/sync';
import { createRouter, NavLink, RouterView, useView } from '@nav-router/react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';

function Layout({ children }) {
  return (
    <>
      <nav>
        <NavLink to="home">Home</NavLink>
        <NavLink to="member" args={{ userId: 'ada' }}>Ada</NavLink>
      </nav>
      <main>{children}</main>
    </>
  );
}

function MemberPage() {
  const { params, data } = useView('member');
  return <h1>{data.name} (@{params.userId})</h1>;
}

let router;

beforeEach(() => {
  history.replaceState(null, '', '/');
});

afterEach(() => {
  cleanup();
  router?.stop();
});

test('clicking a link loads and renders the member route', async () => {
  router = createRouter({
    layout: Layout,
    index: { name: 'home', view: () => <h1>Team</h1> },
    routes: {
      member: {
        path: '/people/:userId',
        data: async ({ params }) => ({ name: `Dr. ${params.userId}` }),
        view: MemberPage,
      },
    },
  });

  render(<RouterView router={router} />);

  fireEvent.click(await screen.findByRole('link', { name: 'Ada' }));

  expect(await screen.findByRole('heading', { name: 'Dr. ada (@ada)' })).toBeTruthy();
  expect(location.pathname).toBe('/people/ada');
});
```

Keep two habits in every test file so tests stay fast and isolated:

- **Reset between tests:** restore the starting URL with `history.replaceState()` before each test and call `router.stop()` afterward so previous listeners detach.
- **Zero out visual timers:** pass `loadingDelay: 0` and `loadingMin: 0` in a test that shows a loading view, so it never waits for either. A page that is ready sooner needs neither.

## Running in a real browser

When testing native session history traversal, scroll restoration, or View Transitions, run the same test suite in Chromium with Vitest browser mode:

```sh
npm install -D vitest @vitest/browser-playwright playwright @vitejs/plugin-react @testing-library/react
npx playwright install chromium
```

```js title="vitest.config.js"
import react from '@vitejs/plugin-react';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  test: {
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: 'chromium' }],
    },
  },
});
```

In a real browser, remove the polyfill import so tests exercise native `window.navigation` events directly.

## Testing route matching in Node

Calling `createRouter()` builds your route tree without requiring a DOM, so URL matching, link generation, and synchronous guards run in plain Node:

```js title="routes.test.js"
import { canAccess, createRouter, href, setRouter } from '@nav-router/react';
import { expect, test } from 'vitest';
import { routes } from './routes.jsx';

const router = createRouter({ routes });
setRouter(router);

test('matches typed routes and checks permissions', () => {
  expect(href('member', { userId: 'ada' })).toBe('/people/ada');
  expect(router.match('/people/ada')?.params).toEqual({ userId: 'ada' });

  router.user = null;
  expect(canAccess('billing')).toBe(false);
});
```

Call [`setRouter()`](/api/router/#setrouter) in Node tests so standalone helpers like [`href()`](/api/router/#href) know which router instance to read.
