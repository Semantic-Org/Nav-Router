# @nav-router/polyfill

Installs a Navigation API polyfill over the History API onto `globalThis.navigation` only when native support is missing (Safari before 26.4, Firefox before 147, Chromium before 102, and `jsdom` / `happy-dom` / Node tests). Zero runtime dependencies.

```bash
npm i @nav-router/polyfill
```

Import it once before starting your router:

```js
import '@nav-router/polyfill';
import { createRouter } from 'nav-router';
```

The default entry uses `await import('./sync.js')` behind `if (!globalThis.navigation)`, so bundlers split the polyfill into a lazy chunk that browsers with native `window.navigation` never download.

## Synchronous entry and unit tests

For `jsdom`, `happy-dom`, Node tests, or bundlers that disallow top-level `await`, import the synchronous entry instead:

```js
import '@nav-router/polyfill/sync';
```

To isolate each test with its own starting URL and clean teardown, use `createNavigationPolyfill`:

```js
import { createNavigationPolyfill } from '@nav-router/polyfill/sync';
import { createRouter } from 'nav-router';

const nav = createNavigationPolyfill('http://localhost/posts');
const app = createRouter({ routes: [/* ... */] });
await app.start();
await app.navigate('/posts/1').finished;
app.stop();
nav.dispose();
```

In Node or Vitest component tests for Solid or Svelte, pass `--conditions=browser` (or `resolve: { conditions: ['browser'] }` in Vitest) so those frameworks load their browser builds.

## What it covers

- `navigation.navigate()`, `reload()`, `back()`, `forward()`, `traverseTo()`, and `updateCurrentEntry()` backed by `window.history` (`pushState`, `replaceState`, `go`, `popstate`, `hashchange`) with entry-table persistence across reloads via `history.state` and `sessionStorage`.
- `NavigateEvent` with `canIntercept`, `cancelable`, `userInitiated`, `hashChange`, `destination`, `signal`, `info`, `sourceElement`, `downloadRequest`, `formData`, `scroll()`, and `intercept({ precommitHandler, handler, scroll, focusReset })`.
- Light DOM and open Shadow DOM link (`<a href>`, `<area href>`) and `<form>` interception via `event.composedPath()`, leaving unintercepted links (`rel="external"`, `download`, cross-origin, unmatched routes) to the browser natively.
- Cancelled hardware Back/Forward snap-back (`history.go(-delta)`) so `confirm-leave` guards keep the user on a dirty page.
- Post-transition scroll (`scroll: 'after-transition'` restoring viewport scroll on Back/Forward and scrolling to `#hash` targets or top on push/replace) and focus reset.

## Known History API limits

- **Entries from other documents** (pages loaded before this document or navigated away from via full document loads) cannot be enumerated in `navigation.entries()` over the History API.
- **Closed Shadow DOM** links cannot be seen by document-level `composedPath()`.
- **Programmatic `form.submit()`** bypasses the DOM `submit` event in browsers and triggers a native document load; use `form.requestSubmit()` or a submit button for SPA interception.
- **Direct `location.assign()` / `location.replace()`** cannot fire a synthetic `navigate` event without native Navigation API support; use `router.navigate()` or `<a href>` links for in-app navigation.
- **Non-JSON state** (such as `ArrayBuffer` or `Map`) stays in memory and `history.state` for the current session, while `sessionStorage` mirrors JSON-serializable state for cross-reload recovery.
