/**
 * Lazy side-effect entry that installs a Navigation API polyfill over the History API onto
 * `globalThis.navigation` only when native support is missing (Safari before 26.4, Firefox before
 * 147, Chromium before 102, and Node/jsdom).
 *
 * Uses `await import('./sync.js')`, so bundlers split the polyfill into a separate lazy chunk that
 * browsers with native `window.navigation` never download.
 *
 * For jsdom, happy-dom, Node tests, or bundlers without top-level `await`, import
 * `@nav-router/polyfill/sync` instead.
 *
 * @see {@link https://navrouter.dev/guides/installation/ Installation}
 */
export {};
