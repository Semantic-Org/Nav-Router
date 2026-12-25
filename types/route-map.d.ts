import type { ArgsOf, Copied, Matching } from './paths.js';
import type { AnyReads, Reads, ReadsOf, RootReads } from './route-options.js';

/**
 * Where the route tree starts: the router's own options are its root route, matched at `'/'`.
 *
 * @internal Where the declarations start reading a route tree.
 */
export interface RootMatching extends Matching {
  path: '/';
  params: {};
  query: {};
}

/**
 * What the router knows of one named route.
 *
 * `params`, `query` and `data` are those of the route the name is written on, which is what its
 * guards, its `data` function, its layout and its view read. `args` is what `href()` takes, and a
 * name written on a section with an `index` route leads to that index, so `args` are the index route's.
 */
export interface RouteInfo<Own extends Reads = AnyReads, Page extends Reads = AnyReads> {
  /** The route's full path. */
  path: Own['matching']['path'];
  /** The route's params, coerced by its `params` specs. */
  params: Own['params'];
  /** The route's query, coerced by its `query` specs. */
  query: Own['query'];
  /** The data of the route and the routes above it, which is what its view reads. */
  data: Own['data'];
  /** The data of the routes above it, which is what `parent()` gives its own `data` function. */
  dataAbove: Own['dataAbove'];
  /** The data of the route alone, which its `cache` function reads as `previous.data`. */
  dataOwn: Own['dataOwn'];
  /** The names of the slots the route gives a view of its own. */
  slots: Own['slots'];
  /** The one object `href()` and `navigate()` take, and `isActive()` and `isCurrent()` compare. */
  args: ArgsOf<Page['matching']>;
}

/**
 * Routes whose names are not known: any name is accepted, with any args. It is what a `Router`
 * has when nothing says otherwise, and the default an integration gives its own router class.
 *
 * @example
 * ```ts
 * export class MyRouter<Routes = AnyRoutes> extends Router<Routes> {}
 * ```
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#package-exports Package exports}
 */
export type AnyRoutes = Record<string, RouteInfo>;

/**
 * Every named route in a tree, by name. This is what types `href()`, `navigate()` and the rest.
 *
 * A name comes from `name`, from the key under an object of `routes`, or for an `index` route
 * from the section it belongs to.
 */
export type RouteMap<Tree> = {
  [Entry in RouteEntries<Tree, RootReads<Tree>, undefined, Tree> as Entry['name']]: RouteInfo<Entry['route'], Entry['page']>;
};

interface RouteEntry {
  name: string;
  /** The route the name is written on. */
  route: Reads;
  /** The page the name leads to: the route itself, or its index page. */
  page: Reads;
}

type NameOf<Options, DefaultName> = Options extends unknown
  ? (Copied<Options> extends { name: infer Name extends string } ? Name : DefaultName)
  : never;

type Named<Name, Route extends Reads, Page extends Reads> = Name extends string ? { name: Name; route: Route; page: Page }
  : never;

// a route under its own name, an index route under a name of its own, and every route below
type RouteEntries<Options, Above extends Reads, DefaultName, Tree> = Options extends unknown ? RouteEntriesOfOne<Options, Above, DefaultName, Tree>
  : never;

// the same for one route, where `Options` is no longer a union
type RouteEntriesOfOne<Options, Above extends Reads, DefaultName, Tree> =
  | (Copied<Options> extends { index: infer Index } ? Named<
      NameOf<Options, DefaultName>,
      ReadsOf<Options, Above, Tree>,
      ReadsOf<Index, ReadsOf<Options, Above, Tree>, Tree>
    >
    : Named<NameOf<Options, DefaultName>, ReadsOf<Options, Above, Tree>, ReadsOf<Options, Above, Tree>>)
  | (Copied<Options> extends { index: infer Index }
    ? NameOf<Index, never> extends NameOf<Options, DefaultName> ? never
    : Named<
      NameOf<Index, never>,
      ReadsOf<Index, ReadsOf<Options, Above, Tree>, Tree>,
      ReadsOf<Index, ReadsOf<Options, Above, Tree>, Tree>
    >
    : never)
  | (Copied<Options> extends { routes: infer Children } ? ChildEntries<Children, ReadsOf<Options, Above, Tree>, Tree> : never);

type ChildEntries<Children, Above extends Reads, Tree> = Children extends readonly unknown[]
  ? { [Index in keyof Children]: RouteEntries<Children[Index], Above, undefined, Tree> }[number]
  : { [Name in keyof Children]: RouteEntries<Children[Name], Above, Name, Tree> }[keyof Children];

export type { RouteEntry };
