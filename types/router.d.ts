import { IS_ROUTER } from './internal-helpers/identity.js';
import type { Added, Mapped } from './names.js';
import type { Navigator } from './navigator.js';
import type { ArgsOf, Copied } from './paths.js';
import type { HookContext, RegisteredUser } from './register.js';
import type { AnyRoutes, RouteMap } from './route-map.js';
import type {
  Described,
  HookKey,
  HooksUnread,
  IfRead,
  LifecycleContextWith,
  Reading,
  RootReads,
  RouteNode,
  RouteOption,
  RouteOptions,
} from './route-options.js';
import type { Route } from './route.js';
import type { View } from './view.js';

/*******************************
            Targets
*******************************/

/**
 * A URL written out, in place of a route: a path on this site, a query or a fragment on the
 * current page, a path relative to it, or a URL on another site.
 *
 * @see {@link https://navrouter.dev/guides/navigation/#building-urls-with-href Building URLs with href()}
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
 *
 * @see {@link https://navrouter.dev/api/router/#navigate navigate}
 */
export type Target<Routes = AnyRoutes> = (keyof Routes & string) | Route<any> | UrlTarget;

/**
 * The `args` that `href()` and `navigate()` take for a target. A URL written out takes any, as query.
 *
 * @internal The methods name it. An app writes `Args<'member'>`.
 */
export type TargetArgs<Routes, To> = To extends keyof Routes ? (Routes[To] extends { args: infer Args } ? Args : never)
  : To extends Route<infer Read> ? ArgsOf<Read['matching']>
  : Record<string, unknown>;

// args may be left out only when the target needs none. one conditional for the whole list, which TypeScript
// can compare with both branches: a component of the app's own hands on `args` for a name it doesn't know yet
type TargetRest<Args, Options> = {} extends Args ? [args?: Args, options?: Options] : [args: Args, options?: Options];

/**
 * Every key any route takes, for `update()`, which changes the args of whichever route is current.
 *
 * @internal `update()` names it.
 */
export type AnyArgs<Routes> = string extends keyof Routes ? Record<string, unknown> : {
  [Key in ArgKeys<Routes[keyof Routes]>]?: ArgValue<Routes[keyof Routes], Key> | undefined;
};
type ArgKeys<Info> = Info extends { args: infer Args } ? keyof Args : never;
type ArgValue<Info, Key> = Info extends { args: infer Args } ? (Key extends keyof Args ? Args[Key] : never) : never;

/*******************************
            Options
*******************************/

/**
 * Options for `href()`.
 *
 * @see {@link https://navrouter.dev/api/router/#href href}
 */
export interface HrefOptions {
  /** The fragment, without `#`. */
  hash?: string;
  /** Keeps the current query unless `args` says otherwise. */
  keepQuery?: boolean;
  /** Prepends `location.origin`. */
  absolute?: boolean;
}

/**
 * Options for `navigate()` and `replace()`.
 *
 * @see {@link https://navrouter.dev/api/router/#navigate navigate}
 */
export interface NavigateOptions extends HrefOptions {
  /** `'auto'` pushes on a new URL and replaces on the current one. */
  history?: 'auto' | 'push' | 'replace';
  /** State kept on the history entry. It has to survive a structured clone. */
  state?: unknown;
  /** A value handed to this navigation's `NavigateEvent.info`, and not kept. */
  info?: unknown;
  /** Scrolls to the top, or to the hash, once settled. `true` unless only the query changed. */
  resetScroll?: boolean;
  /** Resets focus once settled. `true` unless only the query changed. */
  resetFocus?: boolean;
}

/**
 * What a navigation returns. `await` it to go on when the page has settled, be it the new page or its
 * error view, or as soon as somebody goes elsewhere. It never throws. `finished` says how it ended.
 *
 * @example
 * ```ts
 * await navigate('member', { org: 'acme', id: 42 });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#navigate navigate}
 */
export interface NavigationResult extends PromiseLike<void> {
  /** Settles when the URL has changed. */
  committed: Promise<unknown>;
  /** Settles when the page has rendered, and rejects when the navigation fails or is overtaken by another. */
  finished: Promise<unknown>;
}

/**
 * What the `identity` setting is called with, when it is a function.
 *
 * @see {@link https://navrouter.dev/guides/guards/#resolving-the-current-user Resolving the current user}
 */
export interface IdentityContext {
  /** Aborts when the navigation that asks is cancelled. */
  signal: AbortSignal;
  /** Whether `reload()` asks. */
  reload: boolean;
  /** The page on screen, or `null` on the initial load. */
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
 * The navigation `onRender` follows. The initial load has no `NavigateEvent`, so this is what both
 * have. `onRender` is handed `null` where no navigation is behind the render: a loading view taken
 * down after its navigation was cancelled.
 *
 * @see {@link https://navrouter.dev/api/router/#settings Settings}
 */
export interface RenderEvent {
  /** How the navigation moves through history. On the initial load, how the document was opened. */
  navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  /** Aborts when the navigation is cancelled. */
  signal: AbortSignal;
}

/**
 * The settings `router()` reads. Every other key it is given configures the root route.
 *
 * A plugin adds its own settings by declaring into this interface.
 *
 * @example
 * ```ts
 * const app = router({
 *   mount: '#app',
 *   signInRoute: 'signIn',
 *   identity: ({ signal }) => fetchUser({ signal }),
 *   routes,
 * });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#settings Settings}
 */
export interface RouterSettings {
  /**
   * The base path, for an app that is not served at `'/'`: `'/docs'`.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  base?: string;
  /**
   * Where the app renders: a selector, an element, or `false` when rendered by a framework `RouterView` or server. `'body'` when left out.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  mount?: string | Element | false;
  /**
   * The route a signed-out user is redirected to, with `?returnTo=`, when a `permission` guard says no.
   *
   * @see {@link https://navrouter.dev/guides/guards/#protecting-routes Protecting routes}
   */
  signInRoute?: string | Route | null;
  /**
   * The user, or a function that resolves the user before the guards run. What it gives is `router.user`.
   * The function is not called again when only the query changes.
   *
   * @see {@link https://navrouter.dev/guides/guards/#resolving-the-current-user Resolving the current user}
   */
  identity?: Identity;
  /**
   * The first value of `router.user`.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  user?: NonNullable<RegisteredUser> | null;
  /**
   * How long after the click the loading view shows, when the page is not ready by then. The URL changes with
   * whichever comes first. `'200ms'` when left out.
   *
   * @see {@link https://navrouter.dev/guides/loading-states/#the-navigation-timeline The navigation timeline}
   */
  loadingDelay?: string | number;
  /**
   * The shortest time the loading view stays once shown, so that it does not flicker. `'100ms'` when left out.
   *
   * @see {@link https://navrouter.dev/guides/loading-states/#the-navigation-timeline The navigation timeline}
   */
  loadingMin?: string | number;
  /**
   * A selector, or a list of them, for the scroll containers to restore on Back and Forward. The window's own scroll needs none.
   *
   * @see {@link https://navrouter.dev/guides/navigation/#scroll-and-focus Scroll and focus}
   */
  restoreScroll?: string | string[] | null;
  /**
   * The name the started router has on `window`. `'router'` when left out, and `false` for none.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  attachGlobal?: string | false;
  /**
   * Called after each page or loading view renders. `event` is `null` when no navigation is behind the render.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  onRender?: ((page: Page, event: RenderEvent | null) => void | Promise<void>) | null;
  /**
   * Called whenever the router's state changes.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
  onChange?: ((router: Router<any>) => void) | null;
  /**
   * Called with each error nothing else caught, and the context of the route it came from when there is one. `console.error` when left out.
   *
   * @see {@link https://navrouter.dev/guides/loading-states/#handling-uncaught-errors Handling uncaught errors}
   */
  onError?: (error: unknown, context?: HookContext) => void;
  /**
   * Says whether `user`, or `data` that ran again outside a navigation, has changed. A deep comparison when left out.
   *
   * @see {@link https://navrouter.dev/api/router/#settings Settings}
   */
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
 * An integration that declares its own `router()` passes both of its type parameters on.
 *
 * @example
 * ```ts
 * export function router<const Tree, const Written>(
 *   options?: RouterOptions<Tree, Written>,
 * ): MyRouter<RoutesOf<Tree, Written>>;
 * ```
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#package-exports Package exports}
 */
export type RouterOptions<Tree, Written = Tree> =
  & Reading<Tree>
  & NoInfer<RouterChecked<Tree>>
  & NoInfer<RouterUnread<Tree>>
  & NoInfer<Described<Tree, RouterSettings & RouteOptions, IfRead<Tree, never, HookKey | keyof RouterSettings>>>
  & Whole<Written>;

/*
  `Written` itself while TypeScript infers, and `unknown` once it has. Left in place it would be
  compared with every option, and a wrong title would be told it is not assignable to `never`.
*/
type Whole<Written> = Written extends never ? Written : unknown;

/*
  A router written with nothing but functions awaiting their context gives TypeScript nothing to
  read: `router({ layout: ({ children }) => ... })`. `Tree` is `unknown`, the type below has no keys,
  and every option was told it does not exist. This names them. It says nothing once `Tree` is read.
*/
type RouterUnread<Tree> = IfRead<Tree, unknown, RouterSettings & HooksUnread<RootReads<Tree>, Tree>>;

type RouterChecked<Tree> = {
  [Key in keyof Tree]: Key extends 'signInRoute' ? (keyof RouteMap<Tree> & string) | UrlTarget | Route | null
    : Key extends keyof RouterSettings ? RouterSettings[Key]
    : RouteOption<Key, Tree, RootReads<Tree>, Tree>;
};

/*******************************
             State
*******************************/

/**
 * A route on the rendered page, with what its `data` function returned. `page.activeRoutes` lists
 * them from the root down to the page's own route.
 *
 * @see {@link https://navrouter.dev/api/router/#properties Properties}
 */
export interface ActiveRoute {
  /** The route. */
  route: Route;
  /** What the route's own `data` gave, without that of the routes above. */
  data: Record<string, any>;
  /** The route's own title, or `null` when it has none. */
  title: string | null;
}

/**
 * A URL matched against the routes: what `match()` returns, and what `router.current` is made of.
 *
 * @see {@link https://navrouter.dev/api/router/#match match}
 */
export interface Match {
  /** The route the URL matched. */
  route: Route;
  /** The whole URL, with its origin. */
  url: UrlTarget;
  /** The URL's path, without the base path. */
  pathname: string;
  /** The URL's query string, with its `?`. */
  search: string;
  /** The URL's fragment, with its `#`. */
  hash: string;
  /** The params read from the path, coerced by the route's `params` specs. */
  params: Record<string, any>;
  /** The query, coerced by the route's `query` specs. */
  query: Record<string, any>;
  /** From the root down to the matched route. */
  routes: Route[];
  /** The matched route's `redirect` as it was written, or `null`. */
  redirect: unknown;
}

/**
 * A pending navigation: where it is going, and how far it has got.
 *
 * @see {@link https://navrouter.dev/api/router/#properties Properties}
 */
export interface Pending {
  /** The route it is going to. */
  route: Route;
  /** The URL it is going to. */
  url: UrlTarget;
  /** The params of that URL. */
  params: Record<string, any>;
  /** The query of that URL. */
  query: Record<string, any>;
  /** From the root down to the route it is going to. */
  routes: Route[];
  /** `'push'`, `'replace'`, `'reload'` or `'traverse'`. */
  navigationType: string;
  /** Whether the loading view is showing. */
  loading: boolean;
  /** Whether the URL has changed yet. */
  committed: boolean;
}

/**
 * The page the router has rendered: the view inside its layouts, with its params, data, status
 * and title.
 *
 * @example
 * ```ts
 * app.subscribe(({ page }) => {
 *   if (page?.status === 'ok') { track(page.url, page.title); }
 * });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#properties Properties}
 */
export interface Page {
  /** The page's own route. `undefined` when no route matched the URL. */
  route: Route | undefined;
  /** The page's whole URL, with its origin. */
  url: UrlTarget;
  /** The params read from the path, coerced by the route's `params` specs. */
  params: Record<string, any>;
  /** The query, coerced by the route's `query` specs. */
  query: Record<string, any>;
  /** The data of every route on the page, merged from the root down. */
  data: Record<string, any>;
  /** What kind of page is showing. Every value but `'ok'` shows a status view in place of the route's own. */
  status: 'ok' | 'loading' | 'notFound' | 'forbidden' | 'error';
  /** The page's title, as written to `document.title`. */
  title: string;
  /** The titles of the routes on the page, nearest first: the page's own, then each route above it. */
  titles: string[];
  /** What was thrown, when `status` is `'error'`. */
  error?: unknown;
  /** The status view showing, or `null` when `status` is `'ok'`. */
  view: unknown;
  /** Every route on the page, from the root down, with what its `data` returned. */
  activeRoutes: ActiveRoute[];
  /** The user the page was rendered for. */
  user: RegisteredUser;
}

/*******************************
             Router
*******************************/

declare const ROUTES: unique symbol;

/**
 * Options for `router.start()`.
 *
 * @see {@link https://navrouter.dev/api/router/#start start}
 */
export interface StartOptions {
  /** The initial URL to resolve in place of `location.href`, for server rendering or tests. */
  url?: string | URL;
}

/**
 * Matches URLs against your routes and renders the active page.
 *
 * `Routes` is every named route with its params, query and args. `router()` reads it from the
 * routes it is given, so `href()` and `navigate()` take only names that exist, with the right args.
 *
 * @example
 * ```ts
 * const app = router({ mount: '#app', routes });
 *
 * await app.start();
 * app.navigate('member', { org: 'acme', id: 42 });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/ Router Documentation}
 */
export class Router<Routes = AnyRoutes> {
  /** @internal */
  readonly [IS_ROUTER]: true;
  /** @internal types only: the routes, so that a router made by an integration's subclass can be read too */
  readonly [ROUTES]?: Routes;

  /**
   * Creates a router. Prefer `router()`, which reads the route names from `options`.
   *
   * @param options - The settings, and the root route's options beside them
   *
   * @see {@link https://navrouter.dev/api/router/#router router}
   */
  constructor(options?: object);

  /** The resolved settings. */
  config: Required<RouterSettings>;
  /**
   * The user the guards, `data` functions and views read. Assign it after a sign-in or a sign-out, and the
   * page on screen is checked again: in place on a reactive router, by loading it again on any other.
   * It stands until `identity` answers with another user than it did before.
   */
  user: RegisteredUser;
  /** The `onRender` setting. */
  onRender: RouterSettings['onRender'];
  /** The `onChange` setting. */
  onChange: RouterSettings['onChange'];
  /** The `onError` setting. */
  onError: NonNullable<RouterSettings['onError']>;

  /** The root route, which the router's own options configure. */
  root: Route;
  /** The kind of view this router renders with: its class's `View`, or the one a server set for a request. */
  View: typeof View | null;
  /**
   * The root view: a view of the router's kind with no component of its own. A view with no layout
   * above it fills its `default` slot. Plain DOM has the element at `mount` there, and an
   * integration renders it at `mount` or in its `RouterView`.
   */
  rootView: View | null;
  /** The router's connection to the browser's Navigation API. */
  navigator: Navigator;
  /** The committed URL's match. Moves ahead of `page` while slow data loads. */
  current: (Match & { entry: unknown; key: string | null; id: string | null; state: unknown }) | null;
  /** The rendered page, or `null` before the first render. */
  page: Page | null;
  /** The pending navigation, or `null` when there is none. */
  pending: Pending | null;
  /** The last navigation error, cleared once a later navigation succeeds. */
  error: { error: unknown; from: unknown; url: UrlTarget | null } | null;
  /** Whether the previous history entry is a route of this router. */
  readonly canGoBack: boolean;
  /** Whether there is a history entry to go forward to. */
  readonly canGoForward: boolean;
  /** The browser's current history entry. */
  readonly entry: unknown;
  /** Every history entry of this session. */
  readonly entries: unknown[];
  /** How the document was opened. */
  readonly activation: unknown;
  /** The browser's navigation while one is pending. */
  readonly transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;

  /**
   * Renders the current URL and begins intercepting links and history navigation.
   *
   * @param options - Optional initial `url` override and `server` flag
   *
   * @example
   * ```ts
   * await app.start(); // settles once the first page has rendered
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#start start}
   */
  start(options?: StartOptions): Promise<this>;
  /**
   * Unmounts the rendered views and stops listening for navigation. For a test, or an app
   * embedded in a page that outlives it.
   *
   * @see {@link https://navrouter.dev/api/router/#stop stop}
   */
  stop(): void;
  /**
   * Calls `listener` whenever the router's state changes. Returns a function that stops it.
   *
   * @param listener - Called with the router after each change
   *
   * @example
   * ```ts
   * const unsubscribe = app.subscribe((router) => {
   *   progress.hidden = !router.pending;
   * });
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#subscribe subscribe}
   */
  subscribe(listener: (router: this) => void): () => void;

  /*
    The extension points: what an integration overrides on its own router, and what a plugin wraps
    on `Router.prototype`, passing every argument on to the original. `start()` and `stop()` above
    are two more. An app calls none of these, and every member of the class that is neither here
    nor part of what an app calls may change in any release.
  */

  /** An extension point: the view a route's layout, slots and page are made with. An integration sets its own. */
  static View: typeof View | null;
  /** An extension point: the settings and their defaults. A plugin adds its own here. */
  static defaults: Required<RouterSettings>;
  /**
   * An extension point for an integration. Runs `fn` so that everything it writes is one update.
   * Plain DOM has rendered when `fn` returns, so this calls `rendered()`. An integration that
   * overrides it calls `rendered()` after its framework has rendered.
   *
   * @param fn - The writes to run as one
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#routers Routers}
   */
  batch<Result>(fn: () => Result): Result;
  /**
   * An integration calls it after each render. The router waits for it before it calls `onRender`
   * and restores scroll, since a view that is kept does not call its own `rendered()` again.
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#routers Routers}
   */
  rendered(): void;
  /**
   * Adds a view with no layout above it to a slot of the root view.
   *
   * @param name - The slot's name. The page's slot is `'default'`
   * @param view - The view that fills it
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  fillSlot(name: string, view: View): void;
  /**
   * Removes a view from a slot of the root view.
   *
   * @param name - The slot's name
   * @param view - The view to remove
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#views Views}
   */
  emptySlot(name: string, view: View): void;
  /**
   * An extension point for an integration. Runs `fn` with nothing it reads tracked.
   *
   * @param fn - The reads to run without tracking
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#routers Routers}
   */
  untrack<Result>(fn: () => Result): Result;
  /**
   * An extension point for a plugin: a navigation has started.
   *
   * @param matched - The match the navigation is going to
   * @param event - The navigation
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  intercepted(matched: Match, event: RenderEvent): void;
  /**
   * An extension point for a plugin: a navigation has finished.
   *
   * @param event - The navigation
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  settled(event: unknown): void;
  /**
   * An extension point for a plugin: a navigation has failed, or was cancelled.
   *
   * @param error - What was thrown. An `AbortError` when the navigation was cancelled
   * @param event - The navigation
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  failed(error: unknown, event: unknown): Promise<void>;
  /**
   * An extension point for a plugin: the change from one page to the next. Code before the
   * original runs with the old page still on screen.
   *
   * @param matched - The match the page is made from
   * @param resolved - The router's own, and nothing a plugin may read: pass it on
   * @param event - The navigation, or `null` when none is behind the change
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  applyCascade(matched: Match, resolved: unknown, event?: RenderEvent | null): Promise<void>;
  /**
   * An extension point for a plugin: the page's view, or its loading view, is rendered.
   *
   * @param page - The page to render. Its `status` is `'loading'` for a loading view
   * @param event - The navigation, or `null` when none is behind the render
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  renderView(page: Page, event?: RenderEvent | null): Promise<void>;
  /**
   * An extension point for a plugin: a route has entered the page. Calls its `onCreated`.
   *
   * @param route - The route that entered
   * @param context - What its lifecycle callback is called with
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  onRouteCreated(route: Route, context: LifecycleContextWith): void;
  /**
   * An extension point for a plugin: a route on the page has new params, query or data. Calls
   * its `onUpdated`.
   *
   * @param route - The route that updated
   * @param context - What its lifecycle callback is called with
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  onRouteUpdated(route: Route, context: LifecycleContextWith): void;
  /**
   * An extension point for a plugin: a route has left the page. Calls its `onDestroyed`.
   *
   * @param route - The route that left
   * @param context - What its lifecycle callback is called with
   *
   * @see {@link https://navrouter.dev/guides/writing-an-integration/#plugins Plugins}
   */
  onRouteDestroyed(route: Route, context: LifecycleContextWith): void;
  /**
   * An extension point for a plugin. Reads a route option that may be a function: calls it with
   * `context`, or hands back the value. A plugin reads its own options through it, so that a
   * reactive router can re-run the function when what it read changes.
   *
   * @param route - The route the option is written on
   * @param option - The option's value, or the function that gives it
   * @param context - What the function is called with
   * @param run - `kind` says when it runs, with the guards or with the data. `changed` is handed each later answer
   *
   * @example
   * ```js
   * const tags = this.evaluateHook(route, route.meta, context, {
   *   kind: 'data',
   *   changed: (next) => this.writeTags(route, next),
   * });
   * ```
   *
   * @see {@link https://navrouter.dev/guides/writing-a-plugin/#reactive-route-hooks Reactive route hooks}
   */
  evaluateHook<Context, Answer>(
    route: Route,
    option: Answer | ((context: Context) => Answer),
    context: Context,
    run: { kind: 'guard' | 'data'; changed: (answer: Answer) => unknown },
  ): Answer;

  /**
   * Defines the `'/'` page. Its route can be passed to `href()` in place of a name.
   *
   * @param options - The route options of the index route
   *
   * @see {@link https://navrouter.dev/api/router/#index index}
   */
  index<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, RootReads, Returned, Keys>,
  ): Route<Added<Options, RootReads, Returned>['reads']>;
  /**
   * Adds a section to the root: routes that share a path, a layout, a guard or `data`. Its route
   * can be passed to `href()` in place of a name.
   *
   * @param options - The route options of the section
   *
   * @example
   * ```ts
   * const settings = app.section({ path: '/settings', layout: SettingsLayout });
   * settings.route({ name: 'profile', path: '/settings/profile', view: ProfileView });
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#section section}
   */
  section<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, RootReads, Returned, Keys>,
  ): Route<Added<Options, RootReads, Returned>['reads']>;
  /**
   * Adds a route to the root. Its route can be passed to `href()` in place of a name.
   *
   * @param options - The route options
   *
   * @see {@link https://navrouter.dev/api/router/#route route}
   */
  route<const Options, Returned = never, Keys extends string = never>(
    options?: RouteNode<Options, RootReads, Returned, Keys>,
  ): Route<Added<Options, RootReads, Returned>['reads']>;

  /**
   * Matches a URL against the routes without navigating.
   *
   * @param url - A URL or a path. `null` and `undefined` match nothing
   *
   * @example
   * ```ts
   * app.match('/teams/acme/members/42')?.params; // { org: 'acme', id: 42 }
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#match match}
   */
  match(url: string | URL | null | undefined): Match | null;
  /**
   * The route a target names, or `null` for a URL written out.
   *
   * @param target - A route name or a `Route`
   *
   * @see {@link https://navrouter.dev/api/router/#urls-and-matching URLs and matching}
   */
  routeFor(target: unknown): Route | null;

  /**
   * Builds a URL for a route. A key in `args` that the route declares as a param fills the path,
   * and every other key becomes query.
   *
   * @param target - A route name, a `Route`, or a URL written out
   * @param args - The route's params, and values for the query keys it declares. Required when the route has a param with no default
   * @param options - A fragment, the current query kept, or the origin in front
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

  /**
   * Navigates to a route. A key in `args` that the route declares as a param fills the path, and
   * every other key becomes query.
   *
   * @param target - A route name, a `Route`, or a URL written out
   * @param args - The route's params, and values for the query keys it declares. Required when the route has a param with no default
   * @param options - History, state, and whether scroll and focus are reset
   *
   * @example
   * ```ts
   * app.navigate('issues', { org: 'acme', status: 'closed' }); // '/projects/acme/issues?status=closed'
   * await app.navigate('/settings/profile', {}, { history: 'replace' });
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#navigate navigate}
   */
  navigate<const To extends (keyof Routes & string) | Route<any> | UrlTarget>(
    target: To,
    ...rest: TargetRest<TargetArgs<Routes, To>, NavigateOptions>
  ): NavigationResult;

  /**
   * Re-runs the guards and `data` of the current URL without a full page load, keeping scroll and focus.
   *
   * @param options - State to keep on the history entry, and a value for `NavigateEvent.info`
   *
   * @see {@link https://navrouter.dev/api/router/#reload reload}
   */
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  /**
   * Forgets what a route loaded, so that its `data` is called again, and loads the current page
   * afresh where that route is on it. With no route, forgets what every route loaded. While another
   * page is loading, `await` goes on at once, and the data loads again when that page lands.
   *
   * @param target - A route name or a `Route`. Every route when left out
   *
   * @example
   * ```ts
   * await saveMember(form);
   * await app.invalidate('member'); // the new data is on screen
   * ```
   *
   * @see {@link https://navrouter.dev/guides/loading-data/#when-data-re-runs When data re-runs}
   */
  invalidate(target?: (keyof Routes & string) | Route<any>): NavigationResult;
  /**
   * Goes back one history entry when it is a route of this router, and navigates to `fallback`
   * when it is not, so a Back button in the app never leaves the site.
   *
   * @param fallback - Where to go when the previous entry is not this router's. The app's base path when left out
   * @param args - The params and query values of `fallback`
   *
   * @example
   * ```ts
   * app.back('members', { org: 'acme' });
   * ```
   *
   * @see {@link https://navrouter.dev/api/router/#back back}
   */
  back<const To extends (keyof Routes & string) | Route<any> | UrlTarget>(
    fallback?: To,
    args?: TargetArgs<Routes, To>,
  ): NavigationResult;
  /**
   * Goes forward one history entry, when `canGoForward` is `true`.
   *
   * @see {@link https://navrouter.dev/api/router/#forward forward}
   */
  forward(): NavigationResult;
  /**
   * Goes to a history entry of this session by its key.
   *
   * @param key - The `key` of an entry in `router.entries`
   * @param options - A value for `NavigateEvent.info`
   *
   * @see {@link https://navrouter.dev/api/router/#traverseto traverseTo}
   */
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}

/**
 * Creates a router from its settings and its routes. Also exported as `createRouter`, for a
 * module that exports its own `router`.
 *
 * The names are those of the routes written here. A router given no `routes` and no `index` has
 * its routes added later, with `route()` and `section()`, so it takes any name.
 *
 * @param options - The settings, and the root route's options beside them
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
 *
 * @see {@link https://navrouter.dev/guides/writing-an-integration/#package-exports Package exports}
 */
export type RoutesOf<Tree, Written = Tree> = NamedRoutes<unknown extends Written ? Tree : Written>;

type NamedRoutes<Tree> = Tree extends unknown ? (Copied<Tree> extends { index: unknown } ? Mapped<Tree>['routes']
    : Copied<Tree> extends { routes: infer Children }
      ? [keyof Children] extends [never] ? AnyRoutes : Children extends readonly [] ? AnyRoutes : Mapped<Tree>['routes']
    : AnyRoutes)
  : never;

/**
 * The same function as `router()`, for a module that exports its own `router`.
 *
 * @see {@link https://navrouter.dev/api/router/#router router}
 */
export const createRouter: typeof router;
