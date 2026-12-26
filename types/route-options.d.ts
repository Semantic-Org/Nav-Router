import type { Html } from './helpers/html.js';
import type { Lazy } from './helpers/lazy.js';
import type { Checked, Contexts } from './names.js';
import type { Copied, Matching, ParamsOf, QueryOf, Shown } from './paths.js';
import type {
  CacheContext,
  DataContext,
  HookContext,
  LayoutContext,
  LifecycleContext,
  RegisteredUser,
  TitleContext,
  ViewContext,
} from './register.js';
import type { RootMatching, RouteMap } from './route-map.js';
import type { Route } from './route.js';
import type { ActiveRoute, Page, Router, UrlTarget } from './router.js';
import type { QuerySpecChecked, SpecChecked } from './specs.js';

/*******************************
          Reading a Route
*******************************/

/*
  What a route's hooks and views read is worked out in interfaces, and never in type aliases.
  An interface works out a member only when that member is read. An alias is worked out as soon
  as it is named, and here that would mean reading what a `data` function returns while the
  router that names the function is still being typed, which TypeScript reports as a circle.
*/

/**
 * What a route's guards, `data` function and views read: its params and query, its data with that
 * of the routes above, and every route of the router it belongs to.
 *
 * @internal The declarations read the routes with it. An app names a context by its route: `ViewContext<'member'>`.
 */
export interface Reads {
  /** The path and specs the route is matched with. */
  matching: Matching;
  /** The route's params, coerced. */
  params: unknown;
  /** The route's query, coerced. */
  query: unknown;
  /** The data of the route and of the routes above it. */
  data: unknown;
  /** The data of the routes above it alone, which is what `parent()` gives its own `data` function. */
  dataAbove: unknown;
  /** The data of the route alone, which is what its `cache` function is shown of the last load. */
  dataOwn: unknown;
  /** The names of the slots the route gives a view of its own. A framework's layout is handed each filled slot as a prop. */
  slots: PropertyKey;
  /** Every named route of the router. */
  routes: unknown;
}

/**
 * What is read where nothing is known of the route: any param, any query key, any data.
 *
 * @internal The default of every context, so a function typed without a route's name takes any route.
 */
export interface AnyReads extends Reads {
  params: Record<string, any>;
  query: Record<string, any>;
  data: any;
  dataAbove: any;
  dataOwn: any;
  slots: never;
  routes: any;
}

/**
 * What is read above the first route: nothing yet.
 *
 * @internal Where the declarations start reading a route tree.
 */
export interface RootReads<Tree = unknown> extends Reads {
  matching: RootMatching;
  params: {};
  query: {};
  data: {};
  dataAbove: {};
  dataOwn: {};
  slots: never;
  routes: RoutesOf<Tree>;
}

/**
 * What a route reads, from the options it is written with and what the route above it reads.
 * `Returned` is what its `data` function returns, where the call that made the route could say.
 *
 * @internal It shows in the type of a `Route`, and nobody writes it.
 */
export interface ReadsOf<Options, Above extends Reads, Tree = unknown, Returned = never> extends Reads {
  matching: MatchingOf<Options, Above['matching']>;
  params: ParamsOf<MatchingOf<Options, Above['matching']>>;
  query: QueryOf<MatchingOf<Options, Above['matching']>>;
  data: Shown<DataBeside<Above['data'], DataOf<Options, Returned>>>;
  dataAbove: Above['data'];
  dataOwn: DataOf<Options, Returned>;
  slots: Options extends unknown ? (Copied<Options> extends { slots: infer Slots } ? keyof Slots : never) : never;
  routes: RoutesOf<Tree>;
}

type RoutesOf<Tree> = unknown extends Tree ? any : RouteMap<Tree>;

/**
 * The path and specs a route is matched with, given those of the route it is written under.
 *
 * @internal The declarations work out a route's params and query with it.
 */
export interface MatchingOf<Options, Above extends Matching> extends Matching {
  path: Options extends unknown ? (Copied<Options> extends { path: infer Path extends string } ? Path : Above['path']) : never;
  params: Options extends unknown
    ? (Copied<Options> extends { params: infer Params } ? Omit<Above['params'], keyof Params> & Params : Above['params'])
    : never;
  query: Options extends unknown
    ? (Copied<Options> extends { query: infer Query } ? Omit<Above['query'], keyof Query> & Query : Above['query'])
    : never;
}

/*
  A route's own data beside that of the routes above. Where both have a key, the route's own is the
  one a page reads, so the other is left out. Data that takes any key hides none of those above. The
  two are taken one member at a time, since a `data` function may return a key in one case alone.
*/
type DataBeside<Above, Own> = Own extends unknown
  ? Above extends unknown
    ? ([keyof Above & keyof Own] extends [never] ? Above & Own
      : string extends keyof Own | keyof Above ? Above & Own
      : Omit<Above, keyof Own> & Own)
  : never
  : never;

/**
 * What a route's `data` gives the routes below.
 *
 * A `data` function that reads its context without saying its type is not read by the time the
 * routes below ask, so what it returns is not in `Options`. `section()` and `route()` type one
 * route a call, and can say what it returned as `Returned`. Inside one nested object nothing
 * can, and the data is `Unread`.
 *
 * A route written with nothing but functions is not read at all, and `Options` is `unknown`. Its
 * data is then what `Returned` says, and with `never` there it has none of its own: a wrong key of
 * the data above it is still an error. `index()`, `section()` and `route()` read the names of the
 * keys they are given, and say `OpenData` where a `data` function was written.
 *
 * @internal The declarations work out a route's data with it. An app writes `Data<'member'>`.
 */
export type DataOf<Options, Returned = never> = unknown extends Options
  ? ([Returned] extends [never] ? {} : DataReturned<Awaited<Returned>>)
  : Options extends unknown ? (Copied<Options> extends { data: infer Data }
      ? unknown extends Data ? ([Returned] extends [never] ? Unread : DataReturned<Awaited<Returned>>)
      : Data extends (...args: never[]) => infer Result ? DataReturned<Awaited<Result>>
      : Data extends object ? Data
      : {}
    : {})
  : never;

// what a `data` function gave when it was written and nobody has read it: any key. the keys of the routes
// above keep their types beside it
type OpenData = { [key: string]: Unread };

/**
 * Data that is there when the app runs and that TypeScript had not read yet. It is `any`: a function
 * that reads `data.member.name` compiles, and a wrong key in it is not caught.
 *
 * Only a function or view written inside the routes meets it, beside or below a `data` function that
 * takes its context without a type: `data: ({ params }) => ...`. A view in a function of its own,
 * typed by its route's name, reads the data as it is: `function MemberPage({ data }: ViewContext<'member'>)`.
 *
 * A type written by hand on the `data` function's argument is not compared with the route, so
 * `({ params }: { params: { id: string } })` on a route whose `id` is a `Number` is not caught.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Unread = any;

// data is read by key, so a list, a Map, a Set or a function is not data. a plain object is, whatever its keys
type DataObject = object & { readonly [Symbol.iterator]?: never; readonly [Symbol.hasInstance]?: never };

/**
 * What a `data` function may return: an object of values by key, `notFound()`, or nothing.
 *
 * @see {@link https://navrouter.dev/guides/loading-data/#page-data Page data}
 */
export type DataResult = DataObject | NotFound | null | undefined | void;

// a function that returns nothing but `notFound()` gives no data, and so an empty object. `never` would make
// the whole route's data `never`, and that of the routes below
type DataReturned<Returned> = [DataOfEach<Returned>] extends [never] ? {} : DataOfEach<Returned>;

// a function that returns `any` gives data that is `any`, and not the two halves `any` would be split into below
type DataOfEach<Returned> = 0 extends 1 & Returned ? Returned
  : Returned extends NotFound ? never
  : Returned extends object ? { -readonly [Key in keyof Returned]: Awaited<Returned[Key]> }
  : {};

/*******************************
            Contexts
*******************************/

/*
  Each context is declared twice. The ones here take what the route reads as a type argument,
  which is how the router gives a hook its context where the hook is written. The ones in
  register.d.ts take a route's name, which is how a function written elsewhere asks for the same.
*/

interface Context<Read extends Reads> {
  /** The URL's path params, coerced by the route's `params` specs. */
  params: Read['params'];
  /** The URL's query, coerced by the route's `query` specs. */
  query: Read['query'];
  /** Aborts when the navigation is cancelled, or when the route leaves the page. */
  signal: AbortSignal;
  /** The user the guards read. Declare its type once on `Register`. */
  user: RegisteredUser;
  /** The route the function or view is written on. */
  route: Route;
  /** The router. Its `href()` and `navigate()` know the route names. */
  router: Router<Read['routes']>;
  /** The active routes, from the root down, each with what its `data` returned. */
  activeRoutes: ActiveRoute[];
}

/**
 * What `permission` and `redirect` are called with. A guard answers before any data has loaded,
 * so it reads none.
 *
 * @see {@link https://navrouter.dev/api/route-options/#data-and-guards Data and guards}
 */
export interface HookContextWith<Read extends Reads = AnyReads> extends Context<Read> {
  /**
   * The whole URL this is being decided for, with its origin and any base path. `new URL(url).hash` is where the
   * reader is going. When `canAccess()` is called without a param the path needs, that param stays as `:org`.
   */
  url: UrlTarget;
  /** Empty: a guard runs before any `data` function. */
  data: {};
}

// the symbol alone would be widened to any `symbol` where a function returns nothing else, as in
// `load().then(...).catch(() => notFound())`, and its data would then be read as an empty object
declare const NOT_FOUND: unique symbol;

/**
 * What `notFound()` returns. Returning it from `data` shows the not found view.
 *
 * @example
 * ```ts
 * data: async ({ params, notFound }) => {
 *   const member = await loadMember(params.id);
 *   return member ? { member } : notFound();
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/loading-data/#missing-pages-and-errors Missing pages and errors}
 */
export type NotFound = typeof NOT_FOUND & { readonly [NOT_FOUND]?: never };

/**
 * What a `data` function is called with.
 *
 * @see {@link https://navrouter.dev/api/route-options/#data-and-guards Data and guards}
 */
export interface DataContextWith<Read extends Reads = AnyReads> extends Context<Read> {
  /** The whole URL this is being decided for, with its origin and any base path. `new URL(url).hash` is where the reader is going. */
  url: UrlTarget;
  /**
   * The data of the routes above, once it has loaded. Every route's `data` starts at the same
   * time, so a route that needs what the route above loaded waits for it here. A `data` function
   * is handed no `data` of its own to read: on a first load there is none yet.
   *
   * @example
   * ```ts
   * data: async ({ params, parent }) => {
   *   const { team } = await parent();
   *   return { member: await loadMember(team.id, params.id) };
   * }
   * ```
   *
   * @see {@link https://navrouter.dev/guides/loading-data/#layout-data Layout data}
   */
  parent(): Promise<Read['dataAbove']>;
  /**
   * Return its result to show `statusViews.notFound` in place of the page.
   *
   * @see {@link https://navrouter.dev/guides/loading-data/#missing-pages-and-errors Missing pages and errors}
   */
  notFound(): NotFound;
}

/**
 * What a `title` function is called with. It runs after `data`.
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export interface TitleContextWith<Read extends Reads = AnyReads> extends Context<Read> {
  /** The whole URL this is being decided for, with its origin and any base path. `new URL(url).hash` is where the reader is going. */
  url: UrlTarget;
  /** The route's own data, and that of the routes above. */
  data: Read['data'];
  /** The titles of the routes above, nearest first. */
  titles: string[];
}

/**
 * The route options a plugin adds. Empty here. A plugin declares its own into it, and a function
 * written for one in the routes is then given its argument: the head plugin's `meta`, whose
 * function reads what a view reads, is `meta?: Tags | ((context: Context) => Tags)`.
 *
 * `Context` is what a view of the route is rendered with. An option whose function is called
 * with something else, confirm-leave's `canLeave`, says so itself and leaves `Context` unused.
 *
 * @example
 * ```ts
 * declare module 'nav-router' {
 *   interface RouteExtensions<Context> {
 *     track?: boolean | ((context: Context) => boolean);
 *   }
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/writing-a-plugin/#router-settings-and-route-options Router settings and route options}
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
export interface RouteExtensions<Context> {}

/**
 * What an integration hands every view beside its context. Empty here. An integration declares
 * into it: React's adds `children`, which is how a layout places what goes inside it.
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#subclassing-view Subclassing View}
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ViewProps {}

/**
 * What a view, a layout or a slot's view is rendered with.
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export interface ViewContextWith<Read extends Reads = AnyReads> extends Context<Read>, ViewProps {
  /** The route's own data, and that of the routes above. */
  data: Read['data'];
  /** The rendered page: its URL, status, title and every active route. */
  page: Page;
  /**
   * The route the view is written on. A status view is given the route that stopped the navigation: the
   * one whose guard said no, whose data said not found, or that failed, and the root when no route matched.
   */
  route: Route;
}

/**
 * What fills a slot, as a layout is handed it. A framework's layout takes its slots as props, and
 * this is the type of `children`, which the integration declares. With no integration a layout
 * writes `<slot>` in its markup, and is handed nothing.
 *
 * @see {@link https://navrouter.dev/guides/layouts-and-slots/#named-slots Named slots}
 */
export type SlotContent = ViewProps extends { children?: infer Content } ? Content : never;

/**
 * What a layout is rendered with: the view's context, and a prop for each named slot that a route
 * fills. Nothing declares the names, so any prop that is not the context's own is a slot: its
 * content, or `undefined` while nothing fills it.
 *
 * @see {@link https://navrouter.dev/guides/layouts-and-slots/#named-slots Named slots}
 */
export type LayoutContextWith<Read extends Reads = AnyReads> =
  & ViewContextWith<Read>
  & ([SlotContent] extends [never] ? unknown : { [Slot in Read['slots']]?: SlotContent } & SlotProps);

/**
 * A prop for any slot. A filled slot goes to the nearest layout, whatever its name. The slots the
 * layout's own route gives a view are listed by name above, and this takes any other. With no
 * integration there is no content to hand over, `SlotContent` is `unknown`, and a layout is
 * handed nothing more.
 *
 * @internal `LayoutContext` names it, for a layout typed by its route's name.
 */
export type SlotProps = unknown extends SlotContent ? unknown : { [slot: string]: SlotContent | undefined };

/**
 * What `onCreated`, `onUpdated` and `onDestroyed` are called with.
 *
 * `params`, `query` and `data` are those of the page ahead. For `onCreated` and `onUpdated` that
 * page holds the route, so they are the route's own. For `onDestroyed` it is the page being
 * entered, and the page being left is `previous`.
 *
 * @example
 * ```ts
 * onCreated({ router, interval }) {
 *   interval(() => router.reload(), 15_000);
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#lifecycle-callbacks Lifecycle callbacks}
 */
export interface LifecycleContextWith<Read extends Reads = AnyReads> {
  /** The router. */
  router: Router<Read['routes']>;
  /** The route the callback is written on. */
  route: Route;
  /** The params of the page ahead. */
  params: Read['params'];
  /** The query of the page ahead. */
  query: Read['query'];
  /** The data of the page ahead. */
  data: Read['data'];
  /** The page before this one, or `null` on the initial load. */
  previous: Page | null;
  /** Aborts when the route leaves the page. Pass it to a `fetch` or a listener to have it cleaned up. */
  abortSignal: AbortSignal;
  /** The controller behind `abortSignal`. */
  abortController: AbortController;
  /**
   * `setTimeout`, cleared if the route leaves the page first.
   *
   * @param fn - The function to call
   * @param ms - How long to wait, in milliseconds
   *
   * @see {@link https://navrouter.dev/api/route/#timeout timeout}
   */
  timeout(fn: () => void, ms: number): ReturnType<typeof setTimeout>;
  /**
   * `setInterval`, cleared when the route leaves the page.
   *
   * @param fn - The function to call
   * @param ms - How long between calls, in milliseconds
   *
   * @see {@link https://navrouter.dev/api/route/#interval interval}
   */
  interval(fn: () => void, ms: number): ReturnType<typeof setInterval>;
}

/**
 * What a `cache` function is called with, to say whether what the route loaded last time may be
 * used again. It is called only for a route that has loaded before, so `previous` is always there.
 *
 * @example
 * ```ts
 * // good for a minute, for the same params, query and user
 * cache: ({ changed, previous }) => !changed && Date.now() - previous.at < 60_000
 * ```
 *
 * @see {@link https://navrouter.dev/guides/loading-data/#when-data-re-runs When data re-runs}
 */
export interface CacheContextWith<Read extends Reads = AnyReads> {
  /** The params of the page being loaded. */
  params: Read['params'];
  /** The query of the page being loaded. */
  query: Read['query'];
  /** The whole URL being loaded, with its origin and any base path. */
  url: UrlTarget;
  /** The user the page is being loaded for. */
  user: RegisteredUser;
  /** The route the option is written on, or the one that takes it from a route above. */
  route: Route;
  /** The router. */
  router: Router<Read['routes']>;
  /** Whether the route is on the page now. */
  active: boolean;
  /** How the navigation moves through history. Never `reload`: a page that loads again in place asks no `cache`. */
  navigationType: 'push' | 'replace' | 'traverse';
  /** Whether anything the route's `data` reads has changed since it last loaded: its params, its declared query keys, or the user. */
  changed: boolean;
  /** Which of the three changed. */
  changes: {
    /** Whether a param of the route changed. */
    params: boolean;
    /** Whether a declared query key of the route changed. A key with `load: false` does not count. */
    query: boolean;
    /** Whether the user changed. */
    user: boolean;
  };
  /** What the route loaded last time, and what it was loaded for. */
  previous: {
    /** The params it was loaded for. */
    params: Read['params'];
    /** The query it was loaded for. */
    query: Read['query'];
    /** What its own `data` function returned, with its promises settled. The data of the routes above is not in it. */
    data: Read['dataOwn'];
    /** The user it was loaded for. */
    user: RegisteredUser;
    /** The whole URL it was loaded for. */
    url: UrlTarget;
    /** When it loaded, as `Date.now()` gave it. */
    at: number;
  };
}

/*******************************
             Views
*******************************/

/**
 * The kinds of view a route can show, by the context each is rendered with. The core knows the
 * DOM's: markup, a node, or a function returning either. An integration adds its component type
 * by declaring another key here.
 *
 * @example
 * ```ts
 * declare module 'nav-router' {
 *   interface ViewKinds<Context> {
 *     mine: (props: Context) => MyElement;
 *   }
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#subclassing-view Subclassing View}
 */
export interface ViewKinds<Context> {
  /** The DOM's kind: markup, a node, or a function of the context returning either, or an array of one of them. */
  dom: string | Html | Node | ((context: Context) => string | Html | Node | MarkupList | readonly Node[]);
}

/** An array of markup, however deep, read as one piece. What `&&` and `?.` leave behind in it shows nothing. */
export interface MarkupList extends ReadonlyArray<string | number | Html | MarkupList | false | null | undefined> {}

/**
 * Any view the installed kinds allow.
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export type View<Context = ViewContextWith> = ViewKinds<Context>[keyof ViewKinds<Context>];

/**
 * A view, or a way to load one: a lazy view, a promise, or a module with a `default` export.
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export type ViewOption<Context = ViewContextWith> =
  | View<Context>
  | Lazy<View<Context>>
  | Promise<View<Context> | { default: View<Context> }>
  | { default: View<Context> };

/**
 * The status views: what is shown in place of a page that is loading, not found, forbidden or failed.
 * `null` or `false` clears one a route above set.
 *
 * @see {@link https://navrouter.dev/guides/loading-states/#status-views Status views}
 */
export type StatusViews = Partial<
  Record<'loading' | 'notFound' | 'forbidden' | 'error', ViewOption<Contexts<AnyReads>['view']> | null | false>
>;

/*******************************
          Writing a Route
*******************************/

/*
  How the routes are read as they are written, with nothing declared twice.

  TypeScript infers a call's type parameter before it types any function in the call that takes
  an unannotated parameter. One type parameter for the whole object would be inferred as nothing
  as soon as a route had a hook, and a hook could never be told its own params. What TypeScript
  can do is infer an object key by key, through a mapped type over the type parameter, skipping
  the functions and coming back to them once the rest is known.

  So the options are given two types at once. `Reading` infers and knows nothing: every key keeps
  the type it was written with, at any depth. `Checked` knows what each key means and infers
  nothing: it gives a hook its context and says what each option may hold. `NoInfer` keeps the two
  apart, since a second inference for the same value would be merged with the first into nothing.
*/

/**
 * Options with every key's type kept as written, at any depth. It is there to be inferred from
 * and nothing else: once the options are read it accepts anything, and `Checked` alone says what
 * each option may hold.
 *
 * @internal Half of how `router()` reads the routes it is given.
 */
export type Reading<Options> = { [Key in keyof Options]: Inferred<Options[Key]> | Reading<Options[Key]> };

/*
  The value's own type while TypeScript infers, and `unknown` once it has. It must not stay.
  Two types for one array make TypeScript compare them method by method, `map` against `map`,
  and that reads what every function in the array returns, a view that calls `href()` included.
  And a literal kept here turns a wrong name's error into `'signin' & Route`.
*/
type Inferred<Value> = Value extends never ? Value : unknown;

/*
  The comments, and what else could be written. An option is typed from what was written, and what
  was written has no comments and no other options, so an editor had nothing to say about
  `permission`, and nothing to offer in an empty route. This sets the documented interface beside it.
  A key that was written is `unknown` here, which says nothing about what it may hold, and its comment
  is what an editor reads. A key that wasn't has its documented type, for the list an editor offers.
*/
/**
 * The options of `Documented` with their comments: `unknown` for those of `Written` and of `Typed`,
 * which have their type from somewhere else, and the documented type for the rest.
 *
 * @internal `router()` names it, for the settings.
 */
export type Described<Written, Documented, Typed extends PropertyKey = never> = {
  [Key in keyof Known<Documented>]?: Key extends keyof Written | Typed ? unknown : Known<Documented>[Key];
};

// the keys an interface names, without the open end that takes any other
type Known<Documented> = {
  [Key in keyof Documented as string extends Key ? never : number extends Key ? never : Key]: Documented[Key];
};

/**
 * The options that are functions, or may be one, a plugin's among them. Where a route is written with nothing else they are typed apart.
 *
 * @internal `router()` names it, for a root route written with nothing but functions.
 */
export type HookKey = keyof Hooks<Reads, unknown> | keyof RouteExtensions<unknown>;

type SpecsChecked<Specs> = { [Name in keyof Specs]: SpecChecked<Specs[Name]> };
type QuerySpecsChecked<Specs> = { [Name in keyof Specs]: QuerySpecChecked<Specs[Name]> };

type Target<Tree> = unknown extends Tree ? string | Route : (keyof RouteMap<Tree> & string) | UrlTarget | Route;

/**
 * What one option of a route may hold. A key the router does not know is the app's own, and holds anything.
 *
 * A function written in place is given its context. A function or an object written elsewhere and
 * named here is taken as written, and not compared with the route. Comparing it would mean reading
 * its types while the router's own type is still being worked out, and a view that calls `href()`
 * needs the router's type to have its own.
 *
 * @internal The other half of how `router()` reads the routes it is given.
 */
export type RouteOption<Key extends keyof Options, Options, Above extends Reads, Tree> = Key extends 'name' | 'id' | 'path'
  ? string
  : Key extends 'params' ? SpecsChecked<Options[Key]>
  : Key extends 'query' ? QuerySpecsChecked<Options[Key]>
  : Key extends 'index'
    ? IfRead<Options[Key], Checked<Options[Key], ReadsOf<Options, Above, Tree>, Tree>['route'], IndexHooks<Options, Above, Tree>>
  : Key extends 'routes' ? Checked<Options[Key], ReadsOf<Options, Above, Tree>, Tree>['routes']
  : Key extends 'slots' ? IfRead<
      Options[Key],
      { [Slot in keyof Options[Key]]: AsWritten<Options[Key][Slot], SlotView<Options, Above, Tree>> },
      Record<string, SlotView<Options, Above, Tree>>
    >
  : Key extends 'statusViews' ? IfRead<
      Options[Key],
      {
        [Status in keyof Options[Key]]: Status extends keyof StatusViews ? AsWritten<Options[Key][Status], StatusViews[Status]>
          : never;
      },
      StatusViews
    >
  : Key extends 'view' | 'layout' ? AsWritten<Options[Key], Hooks<ReadsOf<Options, Above, Tree>, Tree>[Key]>
  : Key extends 'data' ? DataAsWritten<Options[Key], Hooks<ReadsOf<Options, Above, Tree>, Tree>[Key]>
  : Key extends keyof Hooks<Reads, Tree> ? HookAsWritten<Options[Key], Hooks<ReadsOf<Options, Above, Tree>, Tree>[Key]>
  : Key extends keyof RouteExtensions<unknown>
    ? HookAsWritten<Options[Key], RouteExtensions<Contexts<ReadsOf<Options, Above, Tree>>['view']>[Key]>
  : Options[Key];

/*
  An object in which every value is a function awaiting its context gives TypeScript nothing to
  read, and it comes out as `unknown`: `index: { view: ({ data }) => ... }` is the common one.
  Its functions are then given their context from what the key means alone.

  It happens wherever a route can be written: under `index`, in what `index()`, `section()` and
  `route()` are handed, and at the root, `router({ layout: ({ children }) => ... })`.
*/
/**
 * One type where the options were read, and another where there was nothing to read.
 *
 * @internal `router()` names it, for a root route written with nothing but functions.
 */
export type IfRead<Value, Read, Otherwise> = unknown extends Value ? Otherwise : Read;

/**
 * The functions of a route written with nothing else, each with its context. The route has no
 * path or specs that anybody read, so it reads what the route above reads, and its own data is
 * open. The options a plugin adds are among them: `index: { meta: ({ data }) => ..., view }`.
 *
 * @internal `router()` names it, for a root route written with nothing but functions.
 */
export type HooksUnread<Above extends Reads, Tree, Returned = never> =
  & Partial<Hooks<ReadsOf<unknown, Above, Tree, Returned>, Tree>>
  & RouteExtensions<Contexts<ReadsOf<unknown, Above, Tree, Returned>>['view']>;

/*
  An index page written under `index` with functions alone reads what its section reads, and no
  data of its own. So a wrong key of the section's data is still an error there, and a `data`
  function of its own beside its view is not seen: the view is told the key does not exist.
*/
type IndexHooks<Options, Above extends Reads, Tree> =
  & Partial<Hooks<ReadsOf<{}, ReadsOf<Options, Above, Tree>, Tree>, Tree>>
  & Described<unknown, RouteOptions, HookKey>
  & RouteExtensions<Contexts<ReadsOf<{}, ReadsOf<Options, Above, Tree>, Tree>>['view']>;

type SlotView<Options, Above extends Reads, Tree> = Hooks<ReadsOf<Options, Above, Tree>, Tree>['view'] | null | false;

/*
  A function written elsewhere and named here is accepted as it is, and not compared with the
  route. Anything else, an object, a list, a number, has to be what the option expects.
*/
type AsWritten<Value, Expected> = Value extends Function ? Value | Expected : Expected;

/*
  For a hook, only a function that takes its context is accepted as it is. One that takes nothing,
  `title: () => 42`, is compared like any value: with no parameter there is nothing typed by
  route name in it, which is what makes comparing a function circular. A view is not held to
  this, because a view that takes nothing still calls `href()`.
*/
type HookAsWritten<Value, Expected> = Value extends () => void ? Expected : AsWritten<Value, Expected>;

/*
  A plain object written as `data` is taken as it is. `DataObject` says what data may not be and
  names no key, so an object compared with it where it is written, `data: { plan: 'pro' }`, would
  be told that `plan` is not a known property.
*/
type DataAsWritten<Value, Expected> = IsDataObject<Value> extends true ? Value : HookAsWritten<Value, Expected>;

/*
  Whether what was written as `data` is a plain object. It is asked of a copy of the type, made key
  by key. TypeScript before 6.0 hands over the type of an object that `Reading` read as if it were
  still being written, and compared like that every key in it is one that `DataObject` does not know.
  A copy of a function's type has no keys, so a function is turned away first.
*/
type IsDataObject<Value> = unknown extends Value ? false
  : [Value] extends [Function] ? false
  : [Shown<Value>] extends [DataObject] ? true
  : false;

interface Hooks<Read extends Reads, Tree> {
  // `| Promise<DataResult>` is left out on purpose. a promise is an object, so `DataResult` takes it. with the word
  // there, `load().then(...)` would read from it what a failure turns into, and lose the type of what it gives
  data: DataObject | ((context: Contexts<Read>['data']) => DataResult);
  permission: boolean | ((context: Contexts<Read>['hook']) => boolean | Promise<boolean>);
  redirect:
    | Target<Tree>
    | ((context: Contexts<Read>['hook']) => Target<Tree> | null | undefined | Promise<Target<Tree> | null | undefined>);
  title: string | ((context: Contexts<Read>['title']) => string | null | undefined | Promise<string | null | undefined>);
  view: ViewOption<Contexts<Read>['view']> | null | false;
  layout: ViewOption<Contexts<Read>['layout']>;
  onCreated: (context: Contexts<Read>['lifecycle']) => void;
  onUpdated: (context: Contexts<Read>['lifecycle']) => void;
  // the page ahead is another route's, or none when the router stops, so nothing of this route's is promised
  onDestroyed: (context: Contexts<AnyReads>['lifecycle']) => void;
  cache: boolean | ((context: Contexts<Read>['cache']) => boolean);
}

/**
 * What `section()`, `route()` and `index()` take, under a route whose reads are known.
 *
 * One call makes one route, so TypeScript can do here what it cannot inside a nested object: read
 * what the route's `data` function returns, as `Returned`, after it has given the function its context.
 * The functions written after `data` in the same call are given it with its type. One written
 * before `data` is given any key, since nothing is known yet.
 *
 * `Keys` is the names of the keys that were written. They can be read where their values cannot, in
 * a route written with nothing but functions, and they say whether a `data` function is among them.
 *
 * @internal `section()`, `route()` and `index()` name it.
 */
export type RouteNode<Options, Above extends Reads, Returned, Keys extends string = never> =
  & Reading<Options>
  & NoInfer<{ [Key in keyof Options]: Key extends 'data' | BesideKey ? unknown : RouteOption<Key, Options, Above, unknown> }>
  & Beside<NoInfer<ReadsOf<Options, Above, unknown, Own<Returned, Keys>>>>
  & NoInfer<Described<Options, RouteOptions, HookKey>>
  // the names of the keys can be read where their values cannot, and say whether a `data` function was written
  & { [Key in Keys]?: unknown }
  & {
    data?:
      | NoInfer<Options extends { data: infer Data } ? (IsDataObject<Data> extends true ? Data : DataObject) : DataObject>
      // `| DataResult` is for a view written before `data`: by then `Returned` is settled as nothing, and
      // what the function returns still has to be taken
      | ((context: NoInfer<Contexts<ReadsOf<Options, Above>>['data']>) => Returned | DataResult);
  };

/*
  The functions written beside `data` in one call, each with its context: the view, the layout, the
  title, the guards, the lifecycle callbacks and what a plugin adds.

  They are plain types, and not conditional ones, on purpose. TypeScript fills a conditional type
  in before it has counted what a function earlier in the same object returned, and a plain one
  after. So a view written after `data` is given what `data` returned, with its type. It also means
  each of these is compared with what the route expects, wherever it was written.
*/
type Beside<Read extends Reads> =
  & Partial<Omit<Hooks<Read, unknown>, 'data'>>
  & RouteExtensions<Contexts<Read>['view']>;
type BesideKey = Exclude<keyof Hooks<Reads, unknown>, 'data'> | keyof RouteExtensions<unknown>;

// what `data` gave, for the functions beside it: its type once TypeScript has it, and any key while a
// `data` key is written whose function has not been read yet, as when the view comes first
type Own<Returned, Keys> = [Returned] extends [never] ? ('data' extends Keys ? OpenData : never) : Returned;

/**
 * A route written without its types being read: for a list of routes built in code, or a plugin
 * that walks them. `router()` reads the routes it is given directly, so an app rarely names this.
 *
 * @example
 * ```ts
 * const routes: RouteOptions[] = pages.map((page) => ({
 *   name: page.slug,
 *   path: `/docs/${page.slug}`,
 *   view: () => page.html,
 * }));
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/ Route options}
 */
export interface RouteOptions extends RouteExtensions<ViewContext> {
  /**
   * The name `navigate()`, `href()`, `isActive()` and `canAccess()` find the route by. Unique in the router.
   *
   * @see {@link https://navrouter.dev/api/route-options/#identity-and-matching Identity and matching}
   */
  name?: string;
  /**
   * The route's identifier. `name` when left out, or `path` when there is no name.
   *
   * @see {@link https://navrouter.dev/api/route-options/#identity-and-matching Identity and matching}
   */
  id?: string;
  /**
   * The full path, starting with `'/'`: `:name` segments, optional `:name?` segments, and a trailing `*` catch-all segment.
   *
   * @see {@link https://navrouter.dev/guides/routes-and-params/#path-patterns Path patterns}
   */
  path?: string;
  /**
   * A spec for each `:name` in the path: its type, default and allowed values. Routes below inherit them.
   *
   * @see {@link https://navrouter.dev/api/route-options/#parameter-and-query-specs Parameter and query specs}
   */
  params?: Record<string, unknown>;
  /**
   * A spec for each query key the route reads. Changing a declared key re-runs the route's `data`.
   *
   * @see {@link https://navrouter.dev/api/route-options/#parameter-and-query-specs Parameter and query specs}
   */
  query?: Record<string, unknown>;
  /**
   * What the route shows when the URL ends at it, or `null` to show nothing.
   *
   * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
   */
  view?: ViewOption<ViewContext> | null | false;
  /**
   * A view that wraps the routes below, and stays mounted while they change.
   *
   * @see {@link https://navrouter.dev/guides/layouts-and-slots/#root-and-nested-layouts Root and nested layouts}
   */
  layout?: ViewOption<LayoutContext>;
  /**
   * Views for the named slots of a layout above. `null` or `false` shows the layout's fallback content.
   *
   * @see {@link https://navrouter.dev/guides/layouts-and-slots/#named-slots Named slots}
   */
  slots?: Record<string, ViewOption<ViewContext> | null | false>;
  /**
   * The status views for this route and the routes below: `loading`, `notFound`, `forbidden` and `error`.
   *
   * @see {@link https://navrouter.dev/guides/loading-states/#status-views Status views}
   */
  statusViews?: StatusViews;
  /**
   * The index route: the page shown at this route's own path.
   *
   * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
   */
  index?: RouteOptions;
  /**
   * The routes below this one, as a list, or by name.
   *
   * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
   */
  routes?: readonly RouteOptions[] | Record<string, RouteOptions>;
  /**
   * The page's title, or a function that gives it once `data` has loaded.
   *
   * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
   */
  title?: string | ((context: TitleContext) => string | null | undefined | Promise<string | null | undefined>);
  /**
   * Loads what the route needs before it renders. The routes below read what it returns.
   *
   * @see {@link https://navrouter.dev/guides/loading-data/#page-data Page data}
   */
  data?: object | ((context: DataContext) => unknown);
  /**
   * A guard that sends the navigation to another route, before `permission` and `data` run.
   *
   * @see {@link https://navrouter.dev/guides/guards/#redirecting-routes Redirecting routes}
   */
  redirect?:
    | string
    | Route
    | ((context: HookContext) => string | Route | null | undefined | Promise<string | Route | null | undefined>);
  /**
   * The guard that decides who may enter. `false` redirects to `signInRoute`, or shows the forbidden view.
   *
   * @see {@link https://navrouter.dev/guides/guards/#protecting-routes Protecting routes}
   */
  permission?: boolean | ((context: HookContext) => boolean | Promise<boolean>);
  /**
   * Whether what the route loaded may be used again without calling `data`. Left out, it is kept
   * while the route stays on the page and nothing its `data` reads has changed. `true` keeps it
   * across Back, Forward and a later visit too, `false` never, and a function decides each time.
   * The routes below take it from the nearest route above that says.
   *
   * @see {@link https://navrouter.dev/guides/loading-data/#keeping-data-longer Keeping data longer}
   */
  cache?: boolean | ((context: CacheContext) => boolean);
  /**
   * Called after the route enters the page and its views are mounted.
   *
   * @see {@link https://navrouter.dev/api/route-options/#lifecycle-callbacks Lifecycle callbacks}
   */
  onCreated?: (context: LifecycleContext) => void;
  /**
   * Called when the route stays on the page and its params, declared query keys, user or data change.
   *
   * @see {@link https://navrouter.dev/api/route-options/#lifecycle-callbacks Lifecycle callbacks}
   */
  onUpdated?: (context: LifecycleContext) => void;
  /**
   * Called just before the route leaves the page, the route furthest from the root first.
   *
   * @see {@link https://navrouter.dev/api/route-options/#lifecycle-callbacks Lifecycle callbacks}
   */
  onDestroyed?: (context: LifecycleContext) => void;
  /** Any other key is copied onto the `Route`, for a plugin or the app to read. */
  [option: string]: unknown;
}
