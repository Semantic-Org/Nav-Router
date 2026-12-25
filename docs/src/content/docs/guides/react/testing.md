---
title: Testing
lede: This guide covers how to test navigation in a real browser with Vitest, and what you can test in plain Node.
updated: 2026-12-25
---

jsdom and happy-dom don't implement the Navigation API, so a test that awaits a navigation there never finishes. Vitest's browser mode runs the same test file in a real browser, where a click on a link, a guard, and Back all work as they do for your users. The examples here are for React. With Svelte, also add `resolve: { conditions: ['browser'] }` to the config, or Vitest loads Svelte's server build.

## Set up Vitest

Install Vitest with its Playwright provider and React Testing Library, then download a browser:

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
    browser: { enabled: true, provider: playwright(), headless: true, instances: [{ browser: 'chromium' }] },
  },
});
```

## Test a navigation

This test starts a router, clicks a plain link, and waits for the next view:

```jsx title="app.test.jsx"
import { href, router } from '@nav-router/react';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

let app;

beforeEach(() => {
  history.replaceState(null, '', '/');
  document.body.innerHTML = '<div id="app"></div>';
});

afterEach(() => app.stop());

test('a link shows the next view', async () => {
  app = router({
    mount: '#app',
    holdCommit: '0ms',
    index: { name: 'home', view: () => <a href={href('member', { id: 'ada' })}>Ada</a> },
    routes: {
      member: {
        path: '/members/:id',
        data: async ({ params }) => ({ name: `Dr. ${params.id}` }),
        view: ({ data }) => <h1>{data.name}</h1>,
      },
    },
  });
  await app.start();

  await userEvent.click(screen.getByRole('link', { name: 'Ada' }));

  expect(await screen.findByRole('heading', { name: 'Dr. ada' })).toBeTruthy();
  expect(location.pathname).toBe('/members/ada');
});
```

```sh
npx vitest run
```

Two things belong in every test file:

- **Reset between tests:** the tests in a file share one window. Put the URL back with `history.replaceState()` before each test, or the next one starts on the last test's URL. Call `app.stop()` after each, or the last router still answers every click and runs its `data` again.
- **Skip the waits:** pass `holdCommit: '0ms'`, and `loadingMin: '0ms'` when a test shows a loading view. Otherwise a test with slow `data` waits out the 300 ms hold and the 500 ms a loading view stays up.

## What runs in plain Node

`router()` builds your routes with no browser, so `app.href()` and `app.match()` run in plain Node. Your `data` and `permission` functions are plain functions, and a test can call them directly. Anything that navigates or renders needs the browser. [Testing routes in Node](/guides/routes-and-params/#testing-routes-in-node) has such a test, with the `href()` and `canAccess()` helpers in it.
