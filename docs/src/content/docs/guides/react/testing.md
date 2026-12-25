---
title: Testing
lede: Test React routes and components in Vitest or plain Node.
updated: 2026-12-25
---

Simulated DOM environments like jsdom omit the browser Navigation API. Import `@nav-router/polyfill/sync` in your test file or Vitest setup module to install a synchronous Navigation API environment.

## Component and route tests in Vitest

Import the synchronous polyfill, then render [`<RouterView>`](/api/react/#routerview) with React Testing Library:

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

Keep tests isolated across runs:

- **Reset between tests:** restore the starting URL with `history.replaceState()` before each test and call `router.stop()` afterward.
- **Zero out loading timers:** pass `loadingDelay: 0` and `loadingMin: 0` when asserting against loading views so tests do not wait on visual timers.

## Running in a real browser

To test native session history traversal, scroll restoration, or View Transitions, run the suite in Chromium with Vitest browser mode:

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

Omit the polyfill import in browser mode so tests run against native `window.navigation`.

## Testing route matching in Node

`createRouter()` builds your route tree without a DOM, so URL matching, link formatting, and synchronous permission checks run in plain Node:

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

Call [`setRouter()`](/api/router/#getrouter) in Node tests so standalone helpers like [`href()`](/api/router/#href) read that router instance.
