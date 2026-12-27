/*
  nav-router for TypeScript older than 5.9.

  The full declarations read an app's routes from the options `router()` is given. They are run on
  5.9 and later and on nothing older, and an older version is not promised to read the routes
  rightly: names can go missing and literal paths widen, so correct code is told it is wrong.
  These declarations read nothing. Every name is a string and every params, query
  and data is open, so an app compiles on an older TypeScript, without its routes checked.

  Everything an app can import from the full declarations is here under the same name. A file
  written against them compiles here too, with one exception: where it leaned on typed data to
  type a callback, as in `data.members.map((member) => ...)`, the callback's parameter now needs
  its type written, since `data` is `any`.
*/

declare const NOT_FOUND: unique symbol;
declare const LAZY: unique symbol;
declare const HTML: unique symbol;

/*******************************
            By Name
*******************************/

/** Declared by the app beside its router. Only `user` is read here. */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

type RegisteredUser = Register extends { user: infer User } ? User : unknown;

export type RouteName = string;
export type UrlTarget = string;
export type Params<Name extends string = string> = Record<string, any>;
export type Query<Name extends string = string> = Record<string, any>;
export type Args<To = string> = Record<string, unknown>;
export type Data<Name extends string = string> = any;
export type LinkTo = { to: string; args?: Record<string, unknown> };

interface Context {
  params: Record<string, any>;
  query: Record<string, any>;
  signal: AbortSignal;
  user: RegisteredUser;
  route: Route;
  router: Router;
  activeRoutes: ActiveRoute[];
}

export interface HookContext<Name extends string = string> extends Context {
  url: string;
  data: {};
}
export interface DataContext<Name extends string = string> extends Context {
  url: string;
  parent(): Promise<any>;
  notFound(): NotFound;
}
export interface TitleContext<Name extends string = string> extends Context {
  url: string;
  data: any;
  titles: string[];
}
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface ViewProps {}
export interface RouteExtensions<Context> {}

export interface ViewContext<Name extends string = string> extends Context, ViewProps {
  data: any;
  page: Page;
}
export type LayoutContext<Name extends string = string> = ViewContext<Name> & Record<string, any>;
export interface LifecycleContext<Name extends string = string> {
  router: Router;
  route: Route;
  params: Record<string, any>;
  query: Record<string, any>;
  data: any;
  previous: Page | null;
  abortSignal: AbortSignal;
  abortController: AbortController;
  timeout(fn: () => void, ms: number): ReturnType<typeof setTimeout>;
  interval(fn: () => void, ms: number): ReturnType<typeof setInterval>;
}
export interface CacheContext<Name extends string = string> {
  params: Record<string, any>;
  query: Record<string, any>;
  url: string;
  user: RegisteredUser;
  route: Route;
  router: Router;
  active: boolean;
  navigationType: 'push' | 'replace' | 'traverse';
  previous: { params: Record<string, any>; query: Record<string, any>; data: Record<string, any>; user: RegisteredUser; url: string; at: number };
}

/*******************************
            Options
*******************************/

export type NotFound = typeof NOT_FOUND;

export interface Lazy<Loaded = unknown> {
  (): Promise<Loaded>;
  readonly [LAZY]: true;
}

export interface Html extends String {
  readonly [HTML]: true;
}

export interface ViewKinds<Context> {
  dom: string | Html | Node | ((context: Context) => string | Html | Node | MarkupList | readonly Node[]);
}

interface MarkupList extends ReadonlyArray<string | number | Html | MarkupList | false | null | undefined> {}

type AnyView = ViewKinds<any>[keyof ViewKinds<any>];
type ViewOption = AnyView | Lazy<AnyView> | Promise<AnyView | { default: AnyView }> | { default: AnyView };

// a spec as written, with nothing read from it: a constructor, a default value, or a spec object
type Spec =
  | string
  | number
  | boolean
  | Date
  | (new(...args: any[]) => unknown)
  | readonly unknown[]
  | { type?: unknown; default?: unknown; allowed?: readonly unknown[]; validator?: (value: any) => boolean; load?: boolean };

export interface RouteOptions extends RouteExtensions<ViewContext> {
  name?: string;
  id?: string;
  path?: string;
  params?: Record<string, Spec>;
  query?: Record<string, Spec>;
  view?: ViewOption | null | false;
  layout?: ViewOption;
  slots?: Record<string, ViewOption | null | false>;
  statusViews?: Partial<Record<'loading' | 'notFound' | 'forbidden' | 'error', ViewOption | null | false>>;
  index?: RouteOptions;
  routes?: readonly RouteOptions[] | Record<string, RouteOptions>;
  title?: string | ((context: TitleContext) => string | null | undefined | Promise<string | null | undefined>);
  data?: object | ((context: DataContext) => unknown);
  redirect?:
    | string
    | Route
    | ((context: HookContext) => string | Route | null | undefined | Promise<string | Route | null | undefined>);
  permission?: boolean | ((context: HookContext) => boolean | Promise<boolean>);
  cache?: boolean | ((context: CacheContext) => boolean);
  onCreated?: (context: LifecycleContext) => void;
  onUpdated?: (context: LifecycleContext) => void;
  onDestroyed?: (context: LifecycleContext) => void;
  [option: string]: unknown;
}

export interface IdentityContext {
  signal: AbortSignal;
  reload: boolean;
  previous: Page | null;
}
export interface RenderEvent {
  navigationType: 'push' | 'replace' | 'reload' | 'traverse';
  signal: AbortSignal;
}
export interface RouterSettings {
  base?: string;
  mount?: string | Element | false;
  signInRoute?: string | Route | null;
  identity?: {} | null | ((navigation: IdentityContext) => unknown);
  user?: unknown;
  loadingDelay?: string | number;
  loadingMin?: string | number;
  restoreScroll?: string | string[] | null;
  attachGlobal?: string | false;
  onRender?: ((page: Page, event: RenderEvent | null) => void | Promise<void>) | null;
  onChange?: ((router: Router) => void) | null;
  onError?: (error: unknown, context?: HookContext) => void;
  dataChanged?: (previous: unknown, next: unknown) => boolean;
}

export type RouterOptions<Tree = unknown, Written = unknown> = RouterSettings & RouteOptions;
export type AnyRoutes = Record<string, unknown>;
export type RouteMap<Tree = unknown> = AnyRoutes;
export type RoutesOf<Tree = unknown, Written = unknown> = AnyRoutes;
export type RegisteredRouter = Router;

export interface HrefOptions {
  hash?: string;
  keepQuery?: boolean;
  absolute?: boolean;
}
export interface NavigateOptions extends HrefOptions {
  history?: 'auto' | 'push' | 'replace';
  state?: unknown;
  info?: unknown;
  resetScroll?: boolean;
  resetFocus?: boolean;
}
export interface NavigationResult extends PromiseLike<void> {
  committed: Promise<unknown>;
  finished: Promise<unknown>;
}

export interface StartOptions {
  url?: string | URL;
}

export interface ActiveRoute {
  route: Route;
  data: Record<string, any>;
  title: string | null;
}
export interface Match {
  route: Route;
  url: string;
  pathname: string;
  search: string;
  hash: string;
  params: Record<string, any>;
  query: Record<string, any>;
  routes: Route[];
  redirect: unknown;
}
export interface Pending {
  route: Route;
  url: string;
  params: Record<string, any>;
  query: Record<string, any>;
  routes: Route[];
  navigationType: string;
  loading: boolean;
  committed: boolean;
}
export interface Page {
  route: Route | undefined;
  url: string;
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
            Classes
*******************************/

type Target = string | Route;
type Bag = Record<string, unknown>;

export class Route<Read = any> {
  static defaults: { params: {}; query: {}; slots: {} };
  constructor(options?: RouteOptions, parent?: Route | null, router?: Router | null);
  name?: string;
  id: string;
  path: string;
  router: Router | null;
  parent: Route | null;
  children: Route[];
  indexRoute: Route | null;
  ancestors: Route[];
  active: boolean;
  abortSignal?: AbortSignal;
  abortController?: AbortController;
  isLeaf?: boolean;
  isSection?: boolean;
  isIndex?: boolean;
  index(options?: RouteOptions): Route;
  section(options?: RouteOptions): Route;
  route(options?: RouteOptions): Route;
  timeout(fn: () => void, ms: number): ReturnType<typeof setTimeout>;
  interval(fn: () => void, ms: number): ReturnType<typeof setInterval>;
}
export function route(options?: RouteOptions, parent?: Route | null): Route;

export class Router<Routes = any> {
  static View: typeof View | null;
  static defaults: Required<RouterSettings>;
  constructor(options?: object);
  config: Required<RouterSettings>;
  user: RegisteredUser;
  onRender: RouterSettings['onRender'];
  onChange: RouterSettings['onChange'];
  onError: NonNullable<RouterSettings['onError']>;
  root: Route;
  View: typeof View | null;
  rootView: View | null;
  navigator: Navigator;
  current: (Match & { entry: unknown; key: string | null; id: string | null; state: unknown }) | null;
  page: Page | null;
  pending: Pending | null;
  error: { error: unknown; from: unknown; url: string | null } | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  readonly entry: unknown;
  readonly entries: unknown[];
  readonly activation: unknown;
  readonly transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;
  start(options?: StartOptions): Promise<this>;
  stop(): void;
  subscribe(listener: (router: this) => void): () => void;
  batch<Result>(fn: () => Result): Result;
  rendered(): void;
  fillSlot(name: string, view: View): void;
  emptySlot(name: string, view: View): void;
  untrack<Result>(fn: () => Result): Result;
  intercepted(matched: Match, event: RenderEvent): void;
  settled(event: unknown): void;
  failed(error: unknown, event: unknown): Promise<void>;
  applyCascade(matched: Match, resolved: unknown, event?: RenderEvent | null): Promise<void>;
  renderPage(page: Page, event?: RenderEvent | null): Promise<void>;
  onRouteCreated(route: Route, context: LifecycleContext): void;
  onRouteUpdated(route: Route, context: LifecycleContext): void;
  onRouteDestroyed(route: Route, context: LifecycleContext): void;
  evaluateHook<Context, Answer>(
    route: Route,
    option: Answer | ((context: Context) => Answer),
    context: Context,
    run: { kind: 'guard' | 'data'; changed: (answer: Answer) => unknown },
  ): Answer;
  index(options?: RouteOptions): Route;
  section(options?: RouteOptions): Route;
  route(options?: RouteOptions): Route;
  match(url: string | URL | null | undefined): Match | null;
  routeFor(target: unknown): Route | null;
  href(target: Target, args?: Bag, options?: HrefOptions): string;
  navigate(target: Target, args?: Bag, options?: NavigateOptions): NavigationResult;
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  invalidate(target?: Target): NavigationResult;
  back(fallback?: Target, args?: Bag): NavigationResult;
  forward(): NavigationResult;
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}
export function router(options?: RouterOptions): Router;
export const createRouter: typeof router;

export class Navigator {
  constructor(router: Router);
  router: Router;
  attached: boolean;
  entry: unknown;
  entries: unknown[];
  activation: unknown;
  transition: { navigationType: string; from: unknown; destination: unknown; url: string } | null;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
  attach(): void;
  detach(): void;
  navigate(url: string, options?: { state?: unknown; info?: unknown; history?: 'auto' | 'push' | 'replace'; resetScroll?: boolean; resetFocus?: boolean }): NavigationResult;
  reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
  back(fallbackUrl?: string): NavigationResult;
  forward(): NavigationResult;
  traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
}
export function createNavigator(router: Router): Navigator;

export class View {
  static updatesInPlace: boolean;
  constructor(options: { router: Router; view: unknown; placement: { parent: View | null; slot: string | undefined } });
  router: Router;
  view: unknown;
  placement: { parent: View | null; slot: string | undefined };
  parent: View | null;
  slot: string;
  context: ViewContext;
  failed?: boolean;
  readonly ancestors: View[];
  renderCount: number | undefined;
  readonly isRendered: boolean;
  create(options: { view: unknown; context: ViewContext }): void;
  update(context: ViewContext): View | void;
  destroy(): void;
  fillSlot(name: string, view: View): void;
  emptySlot(name: string, view: View): void;
  rendered(): void;
  destroyed(): void;
  errored(error: unknown): void;
  findLayout(): View | Router;
}
export class DomView extends View {
  readonly nodes: Node[];
}

/*******************************
            Helpers
*******************************/

export function getRouter(): Router;
export function setRouter(instance: Router | null): void;
export function setRouterScope(find: (() => { router: Router | null } | null | undefined) | null): void;
export function href(target: Target, args?: Bag, options?: HrefOptions): string;
export function match(url: string | URL | null | undefined): Match | null;
export function navigate(target: Target, args?: Bag, options?: NavigateOptions): NavigationResult;
export function replace(target: Target, args?: Bag, options?: Omit<NavigateOptions, 'history'>): NavigationResult;
export function reload(options?: { state?: unknown; info?: unknown }): NavigationResult;
export function invalidate(target?: Target): NavigationResult;
export function back(fallback?: Target, args?: Bag): NavigationResult;
export function forward(): NavigationResult;
export function traverseTo(key: string, options?: { info?: unknown }): NavigationResult;
export function isActive(target: Target, args?: Bag | null): boolean;
export function isCurrent(target: Target, args?: Bag | null): boolean;
export function canAccess(target: Target, args?: Bag): boolean | Promise<boolean>;
export function update<Name extends string = string>(
  args?: Bag,
  options?: Pick<NavigateOptions, 'state' | 'info' | 'hash' | 'absolute'>,
): NavigationResult;
export function html(strings: TemplateStringsArray, ...values: unknown[]): Html;
export namespace html {
  function unsafe(markup: string | null | undefined): Html;
}
export function lazy<Loaded>(load: () => Loaded | { default: Loaded } | Promise<Loaded | { default: Loaded }>): Lazy<Loaded>;
export function isLazy(value: unknown): value is Lazy;
