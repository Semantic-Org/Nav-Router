import type { RegisteredRouter, RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { HrefOptions, Match, NavigateOptions, NavigationResult, Page, Router, TargetArgs, UrlTarget } from '../router.js';

/*
  These are functions, and not constants typed by the router's methods. TypeScript asks a constant's
  type of every call that stands on a line of its own, and here that type is the app's router. In a
  module the router itself imports, a Vue page that calls `navigate()` as it is set up, the answer
  would be a circle, and every type in the app would be `any`.
*/

/**
 * The active router: the one `start()` registered, which every imported helper calls.
 *
 * @see {@link https://navrouter.dev/api/router/#getrouter getRouter}
 */
export function getRouter(): RegisteredRouter;
/**
 * Names the router the imported helpers call, for a test or a page with more than one router.
 *
 * @param instance - The router to make active, or `null` for none
 *
 * @see {@link https://navrouter.dev/api/router/#getrouter getRouter}
 */
export function setRouter(instance: Router<any> | null): void;
/**
 * Supplies a per-request holder for the active router, used by `nav-router/server` so concurrent
 * server requests keep their own router across `await` boundaries.
 *
 * @param find - Returns the current request's `{ router }` box, or `null` outside a request
 *
 * @see {@link https://navrouter.dev/api/router/#getrouter getRouter}
 */
export function setRouterScope(find: (() => { router: Router<any> | null } | null | undefined) | null): void;

/**
 * Builds a URL for a route of the registered router. A key in `args` that the route declares as a
 * param fills the path, and every other key becomes query. A query value equal to its default is
 * left out.
 *
 * @param target - A route name, a `Route`, or a URL written out
 * @param args - The route's params, and values for the query keys it declares. Required when the route has a param with no default
 * @param options - A fragment, the current query kept, or the origin in front
 *
 * @example
 * ```ts
 * href('member', { org: 'acme', id: 42 }); // '/teams/acme/members/42'
 * href('issues', { org: 'acme', status: 'closed', archived: true }); // '/projects/acme/issues?status=closed&archived'
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#href href}
 */
export function href<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: HrefOptions]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: HrefOptions]
): UrlTarget;
/**
 * Matches a URL against the routes without navigating.
 *
 * @param url - A URL or a path. `null` and `undefined` match nothing
 *
 * @example
 * ```ts
 * match('/teams/acme/members/42')?.route.name; // 'member'
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#match match}
 */
export function match(url: string | URL | null | undefined): Match | null;

/**
 * Navigates to a route of the registered router. A key in `args` that the route declares as a
 * param fills the path, and every other key becomes query.
 *
 * @param target - A route name, a `Route`, or a URL written out
 * @param args - The route's params, and values for the query keys it declares. Required when the route has a param with no default
 * @param options - History, state, and whether scroll and focus are reset
 *
 * @example
 * ```ts
 * navigate('issues', { org: 'acme', status: 'closed' }); // '/projects/acme/issues?status=closed'
 * await navigate('/settings/profile', {}, { history: 'replace' }).finished;
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#navigate navigate}
 */
export function navigate<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: NavigateOptions]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: NavigateOptions]
): NavigationResult;
/**
 * Navigates as `navigate()` does, and replaces the current history entry where `navigate()` adds one.
 * To change the current page's params or query in place, there is `update()`.
 *
 * @param target - A route name, a `Route`, or a URL written out
 * @param args - The route's params, and values for the query keys it declares. Required when the route has a param with no default
 * @param options - State, and whether scroll and focus are reset
 *
 * @example
 * ```ts
 * replace('signIn', { returnTo: location.pathname });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#replace replace}
 */
export function replace<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: Omit<NavigateOptions, 'history'>]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: Omit<NavigateOptions, 'history'>]
): NavigationResult;
/**
 * Re-runs the guards and `data` of the current URL without a full page load, keeping scroll and focus.
 *
 * @param options - State to keep on the history entry, and a value for `NavigateEvent.info`
 *
 * @example
 * ```ts
 * await saveMember(form);
 * reload();
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#reload reload}
 */
export function reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
/**
 * Goes back one history entry when it is a route of the registered router, and navigates to
 * `fallback` when it is not, so a Back button in the app never leaves the site.
 *
 * @param fallback - Where to go when the previous entry is not this router's. The app's base path when left out
 * @param args - The params and query values of `fallback`
 *
 * @example
 * ```ts
 * closeButton.onclick = () => back('members', { org: 'acme' });
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#back back}
 */
export function back<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  fallback?: To,
  args?: TargetArgs<RegisteredRoutes, To>,
): NavigationResult;
/**
 * Goes forward one history entry, when `router.canGoForward` is `true`.
 *
 * @see {@link https://navrouter.dev/api/router/#forward forward}
 */
export function forward(): NavigationResult;
/**
 * Goes to a history entry of this session by its key.
 *
 * @param key - The `key` of an entry in `router.entries`
 * @param options - A value for `NavigateEvent.info`
 *
 * @see {@link https://navrouter.dev/api/router/#traverseto traverseTo}
 */
export function traverseTo(key: string, options?: { info?: unknown }): NavigationResult;

/*
  The three below call a method a plugin adds to the router. The core's entry exports them whether
  or not the plugin is imported, so their types are here. Without its plugin each throws when called.
*/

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
 * Every route in the route tree, in tree order. Needs `@nav-router/plugins/sitemap`, and throws
 * without it.
 *
 * @example
 * ```ts
 * import '@nav-router/plugins/sitemap';
 *
 * const pages = sitemap().filter((entry) => entry.type !== 'section' && !entry.permission);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/sitemap/#sitemap sitemap}
 */
export function sitemap(): SitemapEntry[];

/**
 * Loads a route's lazy views ahead of a navigation to it. Needs
 * `@nav-router/plugins/preload-intent`, and throws without it.
 *
 * @param target - A route name, a `Route`, or a URL written out
 * @param args - The route's params. Required when the route has a param with no default
 *
 * @example
 * ```ts
 * import '@nav-router/plugins/preload-intent';
 *
 * row.addEventListener('pointerenter', () => preload('member', { org: 'acme', id: 42 }));
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/preload-intent/#preload preload}
 */
export function preload<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To> ? [args?: TargetArgs<RegisteredRoutes, To>]
    : [args: TargetArgs<RegisteredRoutes, To>]
): Promise<void>;

/**
 * What a `confirmLeave()` guard, a route's `canLeave` and the `confirm` setting are told about
 * the navigation that would leave the page.
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export interface LeaveContext {
  /** The router. */
  router: Router<any>;
  /** The page being left. */
  from: Page | null;
  /**
   * Where the navigation leads: the match, or the URL alone when no route matches it or the link
   * leaves the app. `null` when the tab is closing.
   */
  destination: Match | { url: string | null; route?: undefined } | null;
  /** `'unload'` when the tab is closing or the document is reloaded by the browser. */
  navigationType: 'push' | 'replace' | 'reload' | 'traverse' | 'unload';
  /** The browser's event: a `NavigateEvent`, or a `BeforeUnloadEvent` when the tab is closing. */
  event: unknown;
}

/**
 * What a `confirmLeave()` guard answers. `false` keeps the page. A message asks the user, through
 * the `confirm` setting. Anything else lets the navigation go. A promise is waited for, except
 * when the tab is closing, where the browser takes only an answer given at once.
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export type LeaveAnswer = boolean | string | undefined | Promise<boolean | string | undefined>;

/**
 * A check run before the page is left: what `confirmLeave()` is given.
 *
 * @example
 * ```ts
 * const unsaved: LeaveGuard = ({ from }) => (form.dirty ? `Leave ${from?.title} without saving?` : true);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export type LeaveGuard = (context: LeaveContext) => LeaveAnswer;

/**
 * Confirms before leaving: holds the page until `guard` lets it go, on link clicks, Back and
 * Forward, links out of the app, and tab close. Returns a function that takes the guard away again.
 * Needs `@nav-router/plugins/confirm-leave`, and throws without it.
 *
 * @param guard - Called before the page is left. `false` keeps the page, and a message asks the user
 * @param options - `signal` takes the guard away when it aborts
 *
 * @example
 * ```ts
 * import '@nav-router/plugins/confirm-leave';
 *
 * const release = confirmLeave(() => (form.dirty ? 'Discard your changes?' : true));
 * form.addEventListener('submit', release);
 * ```
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/#confirmleave confirmLeave}
 */
export function confirmLeave(guard: LeaveGuard, options?: { signal?: AbortSignal }): () => void;
