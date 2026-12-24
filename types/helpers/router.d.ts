import type { RegisteredRouter, RegisteredRoutes } from '../register.js';
import type { Route } from '../route.js';
import type { HrefOptions, Match, NavigateOptions, NavigationResult, Page, Router, TargetArgs, UrlTarget } from '../router.js';

/*
  These are functions, and not constants typed by the router's methods. TypeScript asks a constant's
  type of every call that stands on a line of its own, and here that type is the app's router. In a
  module the router itself imports, a Vue page that calls `navigate()` as it is set up, the answer
  would be a circle, and every type in the app would be `any`.
*/

/** The router `start()` registered. */
export function getRouter(): RegisteredRouter;
/** Names the router the helpers reach, for a second router or a test. */
export function setRouter(instance: Router<any> | null): void;

/**
 * Builds a URL for a route of the registered router.
 *
 * @see {@link https://navrouter.dev/api/router/#href href}
 */
export function href<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: HrefOptions]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: HrefOptions]
): UrlTarget;
export { href as url, href as urlFor };
/** Matches a URL against the routes without navigating. */
export function match(url: string | URL | null | undefined): Match | null;

/**
 * Navigates to a route of the registered router.
 *
 * @see {@link https://navrouter.dev/api/router/#navigate navigate}
 */
export function navigate<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: NavigateOptions]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: NavigateOptions]
): NavigationResult;
/** `navigate()`, replacing the current history entry. */
export function replace<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To>
    ? [args?: TargetArgs<RegisteredRoutes, To>, options?: Omit<NavigateOptions, 'history'>]
    : [args: TargetArgs<RegisteredRoutes, To>, options?: Omit<NavigateOptions, 'history'>]
): NavigationResult;
export function reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
export function back<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  fallback?: To,
  args?: TargetArgs<RegisteredRoutes, To>,
): NavigationResult;
export function forward(): NavigationResult;
export function traverseTo(key: string, options?: { info?: unknown }): NavigationResult;

/*
  The three below call a method a plugin adds to the router. The core's entry exports them whether
  or not the plugin is imported, so their types are here. Without its plugin each throws when called.
*/

/** One route of the tree, as `sitemap()` lists it. */
export interface SitemapEntry {
  /** The route's `name`, or `null` when it has none. */
  name: string | null;
  /** The full path pattern with `base` in front. Params stay as written: `'/blog/:slug'`. */
  path: string;
  type: 'index' | 'section' | 'route';
  /** The route's `title` when it is a string. `null` when it is a function, or there is none. */
  title: string | null;
  /** Whether the route has a `permission` guard. */
  permission: boolean;
  /** The route's `redirect` as it was written, or `null`. */
  redirect: unknown;
}

/**
 * Every route in the tree, in tree order. Needs `@nav-router/plugins/sitemap`.
 *
 * @see {@link https://navrouter.dev/plugins/sitemap/ sitemap Documentation}
 */
export function sitemap(): SitemapEntry[];

/**
 * Loads a route's views ahead of a navigation to it. Takes what `href()` takes.
 * Needs `@nav-router/plugins/preload-intent`.
 *
 * @see {@link https://navrouter.dev/plugins/preload-intent/ preload-intent Documentation}
 */
export function preload<const To extends (keyof RegisteredRoutes & string) | Route<any> | UrlTarget>(
  target: To,
  ...rest: {} extends TargetArgs<RegisteredRoutes, To> ? [args?: TargetArgs<RegisteredRoutes, To>]
    : [args: TargetArgs<RegisteredRoutes, To>]
): Promise<void>;

/** What a leave guard, a route's `canLeave` and the `confirm` setting are told of the leaving. */
export interface LeaveContext {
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
 * What a leave guard answers. `false` refuses. A message asks the user, through the `confirm`
 * setting. Anything else lets the navigation go. A promise is waited for, except when the tab is
 * closing, where the browser takes only an answer given at once.
 */
export type LeaveAnswer = boolean | string | undefined | Promise<boolean | string | undefined>;

/** A check run before the page is left. */
export type LeaveGuard = (context: LeaveContext) => LeaveAnswer;

/**
 * Holds the page until `guard` lets it go: on link clicks, Back and Forward, links out of the app,
 * and tab close. Returns a function that takes the guard away again.
 * Needs `@nav-router/plugins/confirm-leave`.
 *
 * @see {@link https://navrouter.dev/plugins/confirm-leave/ confirm-leave Documentation}
 */
export function confirmLeave(guard: LeaveGuard, options?: { signal?: AbortSignal }): () => void;
