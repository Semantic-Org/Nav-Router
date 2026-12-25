/*
  The names an editor shows. What a route reads is worked out from the whole tree the route is
  written in, and TypeScript prints a generic type with everything in its brackets, so the hover on
  `title` was forty lines of routes. A type declared inside a generic class has no brackets of its
  own, and is printed by its name alone: `(context: TitleContext) => string`. It is still the type
  of that very route, and nothing is any looser for it.

  Only a class or a function with a body can hold such a type, and a .d.ts can hold neither. So this
  one file is a .ts. Nothing imports it when an app runs, and TypeScript never writes it out.

  One rule, or the brackets are back: from outside, a type is asked for by its property, as in
  `Contexts<Read>['title']`, and not through a generic alias, which would lend it its own name.
*/
import type { RouteEntries, RouteInfo } from './route-map.js';
import type {
  CacheContextWith,
  DataContextWith,
  Described,
  HookContextWith,
  LayoutContextWith,
  LifecycleContextWith,
  Reads,
  ReadsOf,
  RootReads,
  RouteOption,
  RouteOptions as DocumentedOptions,
  TitleContextWith,
  ViewContextWith,
} from './route-options.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const typed: any;

/*
  A union has a name of its own, where an interface keeps the one it has. So each context stands
  beside a second one that nobody is ever given: every key of it is `never`, and a key read off the
  two together has the type it has in the first. An object written out would be named as well, and
  TypeScript would then compare every hook with its route key by key, twice the work in a large app.
*/
type Nobody<Context> = { [Key in keyof Context]: never };

/** The context of each function a route is written with, for one route. */
class Contexts<Read extends Reads> {
  data = (() => {
    type DataContext = DataContextWith<Read> | Nobody<DataContextWith>;
    return typed as DataContext;
  })();
  hook = (() => {
    type HookContext = HookContextWith<Read> | Nobody<HookContextWith>;
    return typed as HookContext;
  })();
  title = (() => {
    type TitleContext = TitleContextWith<Read> | Nobody<TitleContextWith>;
    return typed as TitleContext;
  })();
  view = (() => {
    type ViewContext = ViewContextWith<Read> | Nobody<ViewContextWith>;
    return typed as ViewContext;
  })();
  layout = (() => {
    type LayoutContext = LayoutContextWith<Read> | Nobody<LayoutContextWith>;
    return typed as LayoutContext;
  })();
  lifecycle = (() => {
    type LifecycleContext = LifecycleContextWith<Read> | Nobody<LifecycleContextWith>;
    return typed as LifecycleContext;
  })();
  cache = (() => {
    type CacheContext = CacheContextWith<Read> | Nobody<CacheContextWith>;
    return typed as CacheContext;
  })();
}

type RouteChecked<Options, Above extends Reads, Tree> =
  & { [Key in keyof Options]: RouteOption<Key, Options, Above, Tree> }
  & Described<Options, DocumentedOptions>;

/** A route as it is written under `index` or in `routes`, and the routes below one, each checked against what it means. */
class Checked<Options, Above extends Reads, Tree> {
  route = (() => {
    type RouteOptions = { [Key in keyof RouteChecked<Options, Above, Tree>]: RouteChecked<Options, Above, Tree>[Key] };
    return typed as RouteOptions;
  })();
  routes = (() => {
    type Routes = { [Child in keyof Options]: Checked<Options[Child], Above, Tree>['route'] };
    return typed as Routes;
  })();
}

/** Every named route in a tree, by name. */
class Mapped<Tree> {
  routes = (() => {
    type Routes = {
      [Entry in RouteEntries<Tree, RootReads<Tree>, undefined, Tree> as Entry['name']]: RouteInfo<Entry['route'], Entry['page']>;
    };
    return typed as Routes;
  })();
}

/** What a route added with `section()`, `route()` or `index()` reads, for `href()` and for the routes added below it. */
class Added<Options, Above extends Reads, Returned> {
  reads = (() => {
    type RouteReads = ReadsOf<Options, Above, unknown, Returned> | Nobody<Reads>;
    return typed as RouteReads;
  })();
}

// as types only, so that it is read the same under every module setting an app may have
export type { Added, Checked, Contexts, Mapped };
