import type { Page } from 'nav-router';

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * The live region that tells a screen reader of each page.
     *
     * @example
     * ```ts
     * router({
     *   announcer: { format: (page) => (page.title ? `Showing ${page.title}` : '') },
     *   routes,
     * });
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/announcer/#settings Settings}
     */
    announcer?: {
      /** The region's `aria-live`. `'polite'` when left out. */
      politeness?: 'polite' | 'assertive';
      /** What is said for a page. `''`, `null` or `undefined` says nothing for that render. */
      format?: (page: Page) => string | null | undefined;
    };
  }
}

export {};
