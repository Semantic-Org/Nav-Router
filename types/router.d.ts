import { IS_ROUTER } from './internal-helpers/identity.js';
import type { Navigator } from './navigator.js';
import type { ArgsOf } from './paths.js';
import type { RegisteredUser } from './register.js';
import type { AnyRoutes, RouteMap } from './route-map.js';
import type { HookContextWith, LifecycleContextWith, Reading, ReadsOf, RootReads, RouteNode, RouteOption } from './route-options.js';
import type { Route } from './route.js';
import type { View } from './view.js';

/*******************************
            Targets
*******************************/

/**
 * A URL written out, in place of a route: a path on this site, a query or a fragment on the
 * current page, a path relative to it, or an address on another site.
 */
export type UrlTarget =
  | `/${string}`
  | `?${string}`
  | `#${string}`
  | `./${string}`
  | `../${string}`
  | `http://${string}`
  | `https://${string}`;

/**
 * Where `href()` and `navigate()` can lead: a route by name, a `Route`, or a URL written out.
 * The methods spell this union out, so that an error for a wrong name lists the names.
 */
export type Target<Routes = AnyRoutes> = (keyof Routes & string) | Route<any> | UrlTarget;

/** The args `href()` and `navigate()` take for a target. A URL written out takes any, as query. */
export type TargetArgs<Routes, To> = To extends keyof Routes ? (Routes[To] extends { args: infer Args } ? Args : never)
  : To extends Route<infer Read> ? ArgsOf<Read['matching']>
  : Record<string, unknown>;

// args may be left out only when the target needs none. one conditional for the whole list, which TypeScript
// can compare with both branches: a component of the app's own hands on `args` for a name it doesn't know yet
type TargetRest<Args, Options> = {} extends Args ? [args?: Args, options?: Options] : [args: Args, options?: Options];

/** Every key any route takes, for `update()`, which moves the args of whichever route is current. */
export type AnyArgs<Routes> = string extends keyof Routes ? Record<string, unknown> : {
  [Key in ArgKeys<Routes[keyof Routes]>]?: ArgValue<Routes[keyof Routes], Key> | undefined;
};
type ArgKeys<Info> = Info extends { args: infer Args } ? keyof Args : never;
type ArgValue<Info, Key> = Info extends { args: infer Args } ? (Key extends keyof Args ? Args[Key] : never) : never;

/*******************************
            Options
*******************************/

/** Options for `href()`. */
export interface HrefOptions {
  /** The fragment, without `#`. */
  hash?: string;
  /** Keeps the current query unless `args` says otherwise. */
  keepQuery?: boolean;
  /** Prepends `location.origin`. */
  absolute?: boolean;
}

/** Options for `navigate()`. */
export interface NavigateOptions extends HrefOptions {
  /** `'auto'` pushes on a new URL and replaces on the current one. */
  history?: 'auto' | 'push' | 'replace';
  /** State kept on the history entry. */
  state?: unknown;
  /** A value handed to this navigation's `NavigateEvent.info`. */
  info?: unknown;
  /** Scrolls to the top, or to the hash, once settled. */
  resetScroll?: boolean;
  /** Resets focus once settled. */
  resetFocus?: boolean;
}

/** What a navigation returns: `committed` settles when the URL has moved, `finished` when the page has loaded. */
export interface NavigationResult {
  committed: Promise<unknown>;
  finished: Promise<unknown>;
}

/** What `identity` is called with. */
export interface IdentityContext {
  /** Aborts when the navigation that asks is cancelled. */
  signal: AbortSignal;
  /** Whether `reload()` asks. */
  reload: boolean;
  /** The page on screen, or `null` on the first visit. */
  previous: Page | null;
}

/*
  The user, a promise of one, or a function returning either. `NonNullable` is there for an app that
  hasn't declared its user: a union with `unknown` is `unknown`, and the function would lose its context.
*/
type Identity =
  | NonNullable<RegisteredUser>
  | null
  | ((navigation: IdentityContext) => RegisteredUser | null | undefined | Promise<RegisteredUser | null | undefined>);

/**
 * The navigation `onRender` follows. The first visit has no `NavigateEvent`, so this is what both
 * have. `onRender` is handed `null` where no navigation is behind the render: a loading view taken
 * down after its navigation was cancelled.
 */
export interface RenderEvent {
  navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  signal: AbortSignal;
}

/**
 * The settings `router()` reads. Every other key it is given configures the root route.
 *
 * @see {@link https://navrouter.dev/api/router/#settings Settings}
 */
export interface RouterSettings {
  base?: string;
  mount?: string | Element;
  signInRoute?: string | Route | null;
  identity?: Identity;
  user?: NonNullable<RegisteredUser> | null;
  holdCommit?: string | number;
  loadingDelay?: string | number;
  loadingMin?: string | number;
  restoreScroll?: string | string[] | null;
  attachGlobal?: string | false;
  onRender?: ((page: Page, event: RenderEvent | null) => void | Promise<void>) | null;
  onChange?: ((router: Router<any>) => void) | null;
  onError?: (error: unknown, context?: HookContextWith) => void;
  dataChanged?: (previous: unknown, next: unknown) => boolean;
}

/*
  The routes are read twice, into two type parameters, because TypeScript types a call in two goes.

  In the first it skips every function that takes its context as it comes, `data: ({ params }) => ...`.
  `Tree` is what it knows then, read key by key, and it has to settle there, because `Tree` is what
  gives each of those functions its context. `Written` is the options whole, as one type. An object
  that still holds an untyped function gives a type parameter standing alone nothing, so `Written`
  is empty after the first go and is filled in the second, when every function has its type: what
  each `data` function returns included. The router's own type is made from `Written`.

  With `Tree` alone the router's type was whichever reading TypeScript happened to keep. It keeps
  the second when something in the call asks for the app's own type before the call is typed, as a
  `lazy()` view typed by its route's name does, and the first otherwise. So a page's `data` was
  typed or not by what else was in the file.

  Neither parameter may have a default. With one, TypeScript gives the functions it does not skip
  their context before it has read anything, and `redirect: () => 'home'` is read as a `string`.
*/

/**
 * What `router()` is given: its settings, and the root route written beside them. The routes are
 * read as they are written, so nothing has to be declared twice.
 *
 * An integration that declares its own `router()` passes both of its type parameters on:
 * `router<const Tree, const Written>(options?: RouterOptions<Tree, Written>): Router<RoutesOf<Tree, Written>>`.
 */
export type RouterOptions<Tree, Written = Tree> = Reading<Tree> & NoInfer<RouterChecked<Tree>> & Whole<Written>;

/*
  `Written` itself while TypeScript infers, and `unknown` once it has. Left in place it would be
  compared with every option, and a wrong title would be told it is not assignable to `never`.
*/
type Whole<Written> = Written extends never ? Written : unknown;

type RouterChecked<Tree> = {
  [Key in keyof Tree]: Key extends 'signInRoute' ? (keyof RouteMap<Tree> & string) | UrlTarget | Route | null
    : Key extends keyof RouterSettings ? RouterSettings[Key]
    : RouteOption<Key, Tree, RootReads<Tree>, Tree>;
};

/*******************************
             State
*******************************/

/** A route on the rendered page, with what its `data` returned. */
export interface ActiveRoute {
  route: Route;
  data: Record<string, any>;
  title: string | null;
}

/** A URL matched against the routes. */
export interface Match {
  route: Route;
  url: UrlTarget;
  pathname: string;
  search: string;
  hash: string;
  params: Record<string, any>;
  query: Record<string, any>;
  routes: Route[];
  redirect: unknown;
}

/** A navigation in flight: where it is going, and how far it has got. */
export interface Pending {
  route: Route;
  url: UrlTarget;
  params: Record<string, any>;
  query: Record<string, any>;
  routes: Route[];
  navigationType: string;
  /** Whether the loading view is showing. */
  loading: boolean;
  /** Whether the URL has moved. */
  committed: boolean;
}

/** The page the router has rendered. */
export interface Page {
  route: Route | undefined;
  url: UrlTarget;
  params: Record<string, any>;
  query: Record<string, any>;
  data: Record<string, any>;
  status: 'ok' | 'loading' | 'notFound' | 'forbidden' | 'error';
  title: string;
  titles: string[];
  error?: unknown;
  view: unknown;
  activeRoutes: ActiveRoute[];
  user: RegisteredUser;
}

/*******************************
             Router
*******************************/

declare const ROUTES: unique symbol;

/**
 * Matches URLs against your routes and renders the active page.
 *
 * `Routes` is every named route with its params, query and args. `router()` reads it from the
 * routes it is given, so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @see {@link https://navrouter.dev/api/router/ Router Documentation}
 */
export class Router<Routes = AnyRoutes> {
  /** @internal */
  readonly [IS_ROUTER]: true;
  /** @internal types only: the routes, so that a router made by an integration's subclass can be read too */
  readonly [ROUTES]?: Routes;

  constructor(options?: object);

  /** The resolved settings. */
  config: Required<RouterSettings>;
  user: RegisteredUser;
  onRender: RouterSettings['onRender'];
  onChange: RouterSettings['onChange'];
  onError: NonNullable<RouterSettings['onError']>;

  root: Route;
  navigator: Navigator;
  /** The committed URL's match. Moves ahead of `page` while slow data loads. */
  current: (Match & { entry: unknown; key: string | null; id: string | null; state: unknown }) | null;
  /** The rendered page, or `null` before the first render. */
  page: Page | null;
  /** The navigation in flight, or `null`. */
  pending: Pending | null;
  /** The last navigation error, cleared once a later navigation succeeds. */
  error: { error: unknown; from: unknown; url: UrlTarget | null } | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  /** The browser's current history entry. */
  readonly entry: unknown;
  /** Every history entry of this session. */
  readonly entries: unknown[];
  /** How the document was opened. */
  readonly activation: unknown;
  /** The browser's navigation while one is in flight. */
  readonly transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;

  /** Renders the current URL and begins intercepting navigation. */
  start(): Promise<this>;
  /** Unmounts the rendered views and stops listening. */
  stop(): void;
  /** Calls `listener` whenever the router's state changes. Returns a function that stops it. */
  subscribe(listener: (router: this) => void): () => void;

  /*
    The extension points: what an integration overrides on its own router, and what a plugin wraps
    on `Router.prototype`, passing every argument on to the original. `start()` and `stop()` above
    are two more. An app calls none of these, and every member of the class that is neither here
    nor part of what an app calls may change in any release.
  */

  /** The view a route's layout, slots and page are made with. */
  static View: typeof View | null;
  /** The settings and their defaults. A plugin adds its own here. */
  static defaults: Required<RouterSettings>;
  /**
   * Runs `fn` with its writes told as one. An integration whose framework renders later returns a
   * promise, and the router waits for it before it calls `onRender` and restores scroll.
   */
  batch<Result>(fn: () => Result): Result;
  /** Runs `fn` with nothing it reads tracked. */
  untrack<Result>(fn: () => Result): Result;
  /** A navigation has started. */
  intercepted(matched: Match, event: RenderEvent): void;
  /** A navigation has finished. */
  settled(event: unknown): void;
  /** A navigation has failed, or was cancelled: then `error` is an `AbortError`. */
  failed(error: unknown, event: unknown): Promise<void>;
  /**
   * The change from one page to the next. Code before the original runs with the old page still
   * on screen. `resolved` is the router's own and says nothing a plugin may read: pass it on.
   */
  applyCascade(matched: Match, resolved: unknown, event?: RenderEvent | null): Promise<void>;
  /** A page, or its loading view, is rendered. */
  renderPage(page: Page, event?: RenderEvent | null): Promise<void>;
  /** A route has entered the page. Calls its `onCreated`. */
  onRouteCreated(route: Route, context: LifecycleContextWith): void;
  /** A route on the page has new params, query or data. Calls its `onUpdated`. */
  onRouteUpdated(route: Route, context: LifecycleContextWith): void;
  /** A route has left the page. Calls its `onDestroyed`. */
  onRouteDestroyed(route: Route, context: LifecycleContextWith): void;
  /**
   * Reads a route option that may be a function: calls it with `context`, or hands back the value.
   * A plugin reads its own options through it, so that a reactive router can run the function
   * again when what it read moves, and hand each later answer to `changed`.
   */
  evaluateHook<Context, Answer>(
    route: Route,
    option: Answer | ((context: Context) => Answer),
    context: Context,
    run: { kind: 'guard' | 'data'; changed: (answer: Answer) => unknown },
  ): Answer;

  /** Defines the `'/'` page. Its route can be passed to `href()` in place of a name. */
  index<const Options, Returned = never>(
    options?: RouteNode<Options, RootReads, Returned>,
  ): Route<ReadsOf<Options, RootReads, unknown, Returned>>;
  /** Adds a section to the root. Its route can be passed to `href()` in place of a name. */
  section<const Options, Returned = never>(
    options?: RouteNode<Options, RootReads, Returned>,
  ): Route<ReadsOf<Options, RootReads, unknown, Returned>>;
  /** Adds a page to the root. Its route can be passed to `href()` in place of a name. */
  route<const Options, Returned = never>(
    options?: RouteNode<Options, RootReads, Returned>,
  ): Route<ReadsOf<Options, RootReads, unknown, Returned>>;

  /** Matches a URL against the routes without navigating. */
  match(url: string | URL | null | undefined): Match | null;
  /** The route a target names, or `null` for a URL written out. */
  routeFor(target: unknown): Route | null;

  /**
   * Builds a URL for a route. A key in `args` that the route declares as a param fills the path,
   * and every other key becomes query.
   *
   * @example
   * ```ts
   * app.href('member', { org: 'acme', id: 42 }); // '/teams/acme/members/42'
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#href href}
   */
  href<const To extends (keyof Routes & string) | Route<any> | UrlTarget>(
    target: To,
    ...rest: TargetRest<TargetArgs<Routes, To>, HrefOptions>
  ): UrlTarget;
  /** The same function as `href()`. */
  url: this['href'];
  /** The same function as `href()`. */
  urlFor: this['href'];

  /**
   * Navigates to a route.
   *
   * @see {@link https://navrouter.dev/api/router/#navigate navigate}
   */
  navigate<const To extends (keyof Routes & string) | Route<any> | UrlTarget>(
    target: To,
    ...rest: TargetRest<TargetArgs<Routes, To>, NavigateOptions>
  ): NavigationResult;

  /** Runs the guards and data of the current URL again, keeping scroll and focus. */
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  /** Steps back inside the app, or navigates to `fallback` when the previous entry is not ours. */
  back<const To extends (keyof Routes & string) | Route<any> | UrlTarget>(
    fallback?: To,
    args?: TargetArgs<Routes, To>,
  ): NavigationResult;
  forward(): NavigationResult;
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}

/**
 * Creates a router from its settings and its routes.
 *
 * @example
 * ```ts
 * const app = router({
 *   mount: '#app',
 *   routes: {
 *     member: { path: '/teams/:org/members/:id', params: { id: Number }, view: MemberPage },
 *   },
 * });
 *
 * app.href('member', { org: 'acme', id: 42 });
 * ```
 *
 * The names are those of the routes written here. A router given no `routes` and no `index` has
 * its routes added later, with `route()` and `section()`, so it takes any name.
 *
 * @see {@link https://navrouter.dev/api/router/#router router}
 */
export function router<const Tree, const Written>(options?: RouterOptions<Tree, Written>): Router<RoutesOf<Tree, Written>>;

/**
 * The routes `router()` was given, by name. A router given no routes of its own, none at all or
 * an empty `routes`, has them added later with `route()` and `section()`, so it takes any name.
 *
 * They are those of `Written`, the options whole. While the call that wrote them has an error
 * TypeScript does not get as far as `Written`, and they are those of `Tree`: the names and params
 * are still known, and what a `data` function returns may not be.
 */
export type RoutesOf<Tree, Written = Tree> = NamedRoutes<unknown extends Written ? Tree : Written>;

type NamedRoutes<Tree> = Tree extends { index: unknown } ? RouteMap<Tree>
  : Tree extends { routes: infer Children }
    ? [keyof Children] extends [never] ? AnyRoutes : Children extends readonly [] ? AnyRoutes : RouteMap<Tree>
  : AnyRoutes;

/** The same function as `router()`. */
export const site: typeof router;

