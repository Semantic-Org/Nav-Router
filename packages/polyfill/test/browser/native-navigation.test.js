import { describe, expect, it } from 'vitest';

describe('@nav-router/polyfill in a browser with window.navigation', () => {
  it("keeps the browser's own and downloads no polyfill", async () => {
    const own = globalThis.navigation;
    performance.clearResourceTimings();
    await import('@nav-router/polyfill');
    const downloads = performance.getEntriesByType('resource').map((entry) => entry.name);
    expect(globalThis.navigation).toBe(own);
    expect(downloads.some((url) => url.includes('polyfill/navigation.js'))).toBe(false);
  });
});
