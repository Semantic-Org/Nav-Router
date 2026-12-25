import type { Page } from 'nav-router';

/**
 * Tags for the document's head, by name: `description`, `og:title`, `canonical`. A value of
 * `null`, `undefined` or `false` writes no tag.
 */
type HeadTags = Record<string, string | number | boolean | null | undefined>;

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * Formats `document.title`, and `router.page.title`, on each render. `title` is that of the
     * page's own route, `''` when it has none, and `titles` those of every route on the page,
     * nearest first.
     *
     * @example
     * ```ts
     * router({
     *   title: 'Acme',
     *   formatTitle: (title, titles) => titles.join(' | '),
     *   routes,
     * });
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/head/#settings Settings}
     */
    formatTitle?: ((title: string, titles: string[], page: Page) => string | null | undefined) | null;
  }

  interface RouteExtensions<Context> {
    /**
     * Tags the route puts in the document's head while it is on the page, or a function of what
     * its view reads. A route below replaces a tag of the same name.
     *
     * @example
     * ```ts
     * {
     *   name: 'post',
     *   path: '/blog/:slug',
     *   meta: ({ data }) => ({ description: data.post.summary, 'og:title': data.post.title }),
     *   view: PostPage,
     * }
     * ```
     *
     * @see {@link https://navrouter.dev/plugins/head/#route-options Route options}
     */
    meta?: HeadTags | ((context: Context) => HeadTags | Promise<HeadTags>);
  }
}

export {};
