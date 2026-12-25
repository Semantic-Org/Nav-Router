import type { Page } from 'nav-router';

/**
 * Tags for the document's head, by name: `description`, `og:title`, `canonical`. A value of
 * `null`, `undefined` or `false` writes no tag.
 */
type HeadTags = Record<string, string | number | boolean | null | undefined>;

declare module 'nav-router' {
  interface RouterSettings {
    /**
     * Formats the tab's title, and `router.page.title`, on each render. `title` is that of the
     * deepest route on the page, `''` when it has none, and `titles` those of every route on the
     * page, deepest first.
     *
     * @see {@link https://navrouter.dev/plugins/head/#formatting-titles head Documentation}
     */
    formatTitle?: ((title: string, titles: string[], page: Page) => string | null | undefined) | null;
  }

  interface RouteExtensions<Context> {
    /**
     * Tags the route puts in the document's head while it is on the page, or a function of what
     * its view reads. A route below replaces a tag of the same name.
     *
     * @see {@link https://navrouter.dev/plugins/head/ head Documentation}
     */
    meta?: HeadTags | ((context: Context) => HeadTags | Promise<HeadTags>);
  }
}

export {};
