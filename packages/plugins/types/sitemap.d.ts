import type {} from 'nav-router';

import type { SitemapEntry } from './helpers/sitemap.js';

export { sitemap, type SitemapEntry } from './helpers/sitemap.js';

declare module 'nav-router' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Router<Routes> {
    /**
     * Every route in the route tree, in tree order, with the base path in front of each path.
     *
     * @example
     * ```ts
     * const paths = app.sitemap().filter((entry) => entry.type !== 'section').map((entry) => entry.path);
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/sitemap/#sitemap sitemap}
     */
    sitemap(): SitemapEntry[];
  }
}
