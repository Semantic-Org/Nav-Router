import type { Router } from './router.js';
import { View } from './view.js';

/**
 * The server-rendered result of resolving and serializing a request URL.
 *
 * @see {@link https://navrouter.dev/api/router/#lifecycle Lifecycle}
 */
export interface ServerPage<AppRouter extends Router<any> = Router<any>> {
  /** HTTP status code: `200`, `302` (redirect), `403` (forbidden), `404` (not found), or `500` (error). */
  status: 200 | 302 | 403 | 404 | 500;
  /** Redirect destination URL when `status` is `302`, otherwise `null`. */
  location: string | null;
  /** Resolved document title, or `''` when untitled or redirected. */
  title: string;
  /** Rendered HTML markup for the page, or `''` on redirect. */
  html: string;
  /** Resolved route `data` keyed by `route.id`, ready to pass to `hydrate(router, { data })`. */
  data: Record<string, any>;
  /** The per-request router instance (stopped once rendering completes). */
  router: AppRouter;
}

/**
 * Extension hooks passed to `resolvePage()` by framework `/server` integrations.
 *
 * @see {@link https://navrouter.dev/api/router/#lifecycle Lifecycle}
 */
export interface ResolvePageOptions<AppRouter extends Router<any> = Router<any>> {
  /** Custom server `View` subclass (`ServerDomView` when left out on plain `Router`). */
  View?: typeof View;
  /** Runs inside the request scope before `router.start()` to prepare framework render roots. */
  prepare?: (router: AppRouter) => void | Promise<void>;
  /** Serializes the started router's view tree to HTML. */
  render?: (router: AppRouter) => string | Promise<string>;
}

/**
 * Server `View` for plain DOM string views, composing `<slot>` and `<slot name="...">` output
 * while preserving Declarative Shadow DOM `<template shadowrootmode="open">` markup.
 *
 * @see {@link https://navrouter.dev/api/view/ View}
 */
export class ServerDomView extends View {
  /** Child views grouped by slot name (`'default'` for the default slot). */
  fills: Record<string, ServerDomView[]>;
  /** Raw markup returned by this view before `<slot>` composition. */
  raw: string;
  /**
   * Composes this view's markup with all filled child `<slot>` views.
   *
   * @see {@link https://navrouter.dev/api/view/ View}
   */
  toHtml(): string;
}

/**
 * Runs `fn` inside a `node:async_hooks` `AsyncLocalStorage` request scope so `getRouter()`,
 * `href()`, `canAccess()`, and framework hooks stay isolated across concurrent requests.
 *
 * @param router - A per-request router instance, or the request callback itself to open an empty scope box
 * @param fn - Callback to run when `router` is passed as the first argument
 *
 * @see {@link https://navrouter.dev/api/router/#getrouter getRouter}
 */
export function withRouter<Result>(router: Router<any>, fn: () => Result): Result;
/**
 * Runs `fn` in a request scope of its own, for the router it creates.
 *
 * @param fn - Callback that creates a router and uses it
 *
 * @see {@link https://navrouter.dev/api/router/#getrouter getRouter}
 */
export function withRouter<Result>(fn: () => Result): Result;

/**
 * Configures a per-request router instance for server execution so browser listeners, globals,
 * loading timers, and DOM lifecycle callbacks do not run on the server.
 *
 * @param router - Per-request router instance
 * @param options - Optional server `View` and framework `prepare` hook
 *
 * @see {@link https://navrouter.dev/api/router/#lifecycle Lifecycle}
 */
export function prepareServerRouter<AppRouter extends Router<any> = Router<any>>(
  router: AppRouter,
  options?: Pick<ResolvePageOptions<AppRouter>, 'View' | 'prepare'>,
): () => string | null;

/**
 * Resolves `url` against a per-request router inside `AsyncLocalStorage`, returning `{ status, location, title, html, data, router }`
 * and stopping the router before returning.
 *
 * @param url - Request URL or path to render
 * @param createApp - Creates the router for this request. A router in its place is refused
 * @param options - Optional integration hooks (`View`, `prepare`, `render`)
 *
 * @see {@link https://navrouter.dev/api/router/#lifecycle Lifecycle}
 */
export function resolvePage<AppRouter extends Router<any> = Router<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: ResolvePageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;

/**
 * Renders `url` on the server using a per-request plain DOM router, returning `{ status, location, title, html, data, router }`.
 *
 * @param url - Request URL or path to render
 * @param createApp - Per-request router factory returning a fresh router instance
 * @param options - Optional render hooks
 *
 * @see {@link https://navrouter.dev/api/router/#lifecycle Lifecycle}
 */
export function renderPage<AppRouter extends Router<any> = Router<any>>(
  url: string | URL,
  createApp: () => AppRouter | Promise<AppRouter>,
  options?: ResolvePageOptions<AppRouter>,
): Promise<ServerPage<AppRouter>>;
