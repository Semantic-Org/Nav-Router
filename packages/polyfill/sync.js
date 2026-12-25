// synchronous entry for jsdom, happy-dom, Node tests, or bundlers that disallow top-level await
import {
  createNavigationPolyfill,
  installNavigationPolyfill,
  PolyfillHistoryEntry,
  PolyfillNavigation,
} from './navigation.js';

if (!globalThis.navigation) {
  installNavigationPolyfill();
}

export { createNavigationPolyfill, installNavigationPolyfill, PolyfillHistoryEntry, PolyfillNavigation };
