/**
 * One route of the route tree, as `sitemap()` lists it.
 *
 * @see {@link https://navrouter.dev/plugins/sitemap/#sitemap sitemap}
 */
export interface SitemapEntry {
  /** The route's `name`, or `null` when it has none. */
  name: string | null;
  /** The full path pattern with `base` in front. Params stay as written: `'/blog/:slug'`. */
  path: string;
  /** What kind of route it is: an index route, a section, or any other. */
  type: 'index' | 'section' | 'route';
  /** The route's `title` when it is a string. `null` when it is a function, or there is none. */
  title: string | null;
  /** Whether the route has a `permission` guard. */
  permission: boolean;
  /** The route's `redirect` as it was written, or `null`. */
  redirect: unknown;
}

/**
 * Every route in the route tree, in tree order.
 *
 * @example
 * ```ts
 * import { sitemap } from '@nav-router/plugins/sitemap';
 *
 * const pages = sitemap().filter((entry) => entry.type !== 'section' && !entry.permission);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/sitemap/#sitemap sitemap}
 */
export function sitemap(): SitemapEntry[];
