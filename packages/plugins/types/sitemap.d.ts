import type { SitemapEntry } from 'nav-router';

declare module 'nav-router' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface Router<Routes> {
    /**
     * Every route in the tree, in tree order, with `base` in front of each path.
     *
     * @see {@link https://navrouter.dev/plugins/sitemap/ sitemap Documentation}
     */
    sitemap(): SitemapEntry[];
  }
}

export {};
