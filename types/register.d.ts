import type { RouteInfo } from './route-map.js';
import type { Matching } from './paths.js';
import type {
  DataContextWith,
  HookContextWith,
  SlotProps,
  CacheContextWith,
  LifecycleContextWith,
  Reads,
  TitleContextWith,
  ViewContextWith,
} from './route-options.js';
import type { Route } from './route.js';
import type { Router, TargetArgs, UrlTarget } from './router.js';

/**
 * Tells the helpers you import, `href()`, `navigate()`, `isActive()` and the rest, which router
 * is yours. Declared once, beside the router:
 *
 * @example
 * ```ts
 * export const app = router({ ... });
 *
 * declare module 'nav-router' {
 *   interface Register {
 *     router: typeof app;
 *     user: { id: string; role: 'admin' | 'member' } | null;
 *   }
 * }
 * ```
 *
 * Until it is declared, the helpers take a `Route` or a URL written out, and not a route name:
 * they cannot know the names, and a typed helper that checked nothing would be worse than none.
 * An app whose names are not known, because its routes are added later, declares `router: Router`.
 *
 * @see {@link https://navrouter.dev/guides/installation/#typescript TypeScript}
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

/**
 * The router the app registered on `Register`. `getRouter()` returns it, and `useRouter()` hands it
 * to the function it is given.
 *
 * @see {@link https://navrouter.dev/guides/installation/#typescript TypeScript}
 */
export type RegisteredRouter = Register extends { router: infer App extends Router<any> } ? App : Router<RegisteredRoutes>;

/**
 * The routes of the registered router, by name.
 *
 * @internal The imported helpers name it. An app writes `RouteName`, `Params<'member'>` and the rest.
 */
export type RegisteredRoutes = Register extends { router: Router<infer Routes> } ? Routes : Record<DeclareRegister, RouteInfo>;

/*
  What stands where the route names would be until the app has registered its router. Two people read
  it: whoever hands a route name to an imported helper in TypeScript is told that it isn't assignable
  to this, and whoever hovers `href()` in an app without TypeScript sees it as the type. So it's short,
  and leads to the page with the lines to write. An editor and a terminal make a link of it.
*/
type DeclareRegister = 'a registered route name, see https://navrouter.dev/guides/installation/#typescript';

/**
 * The user the guards read, `unknown` until the app declares it as `user` on `Register`.
 *
 * @see {@link https://navrouter.dev/guides/guards/#resolving-the-current-user Resolving the current user}
 */
export type RegisteredUser = Register extends { user: infer User } ? User : unknown;

/**
 * Every route name of the registered router.
 *
 * @example
 * ```ts
 * const tabs: RouteName[] = ['overview', 'members', 'billing'];
 * ```
 *
 * @see {@link https://navrouter.dev/guides/installation/#typescript TypeScript}
 */
export type RouteName = keyof RegisteredRoutes & string;

type Info<Name extends RouteName, Key extends string> = RegisteredRoutes[Name] extends infer Route
  ? Key extends keyof Route ? Route[Key] : never
  : never;

/**
 * A route's params as its guards, `data` function and views read them, coerced by its `params` specs.
 *
 * @example
 * ```ts
 * function memberLabel(params: Params<'member'>) {
 *   return `${params.org} / ${params.id}`;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/routes-and-params/#typed-params-and-query-specs Typed params and query specs}
 */
export type Params<Name extends RouteName> = Info<Name, 'params'>;
/**
 * A route's query as its guards, `data` function and views read it: the keys it declares, coerced
 * by its `query` specs.
 *
 * @example
 * ```ts
 * function issueFilter(query: Query<'issues'>) {
 *   return query.status === 'closed' ? isClosed : isOpen;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/routes-and-params/#typed-params-and-query-specs Typed params and query specs}
 */
export type Query<Name extends RouteName> = Info<Name, 'query'>;
/**
 * What `href()`, `navigate()` and `preload()` take as `args` for a target: a route's params and
 * query values in one object, by the route's name or its `Route`. For a section with an index
 * route, the index route's.
 *
 * @example
 * ```ts
 * const ada: Args<'member'> = { org: 'acme', id: 42 };
 * href('member', ada);
 * ```
 *
 * @see {@link https://navrouter.dev/api/router/#href href}
 */
export type Args<To extends RouteName | Route<any> | UrlTarget> = TargetArgs<RegisteredRoutes, To>;
/**
 * The data a route's view reads: its own, and that of the routes above it.
 *
 * @example
 * ```ts
 * function memberName(data: Data<'member'>) {
 *   return data.member.name;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/loading-data/#page-data Page data}
 */
export type Data<Name extends RouteName> = Info<Name, 'data'>;

/**
 * A route's name and the args it takes, as the two props of a link: `to` and `args`. They are
 * checked together, so `to='member'` asks for member's `args`, and a route with nothing required
 * can leave them out. A component that takes them hands both on to `href()` and `isCurrent()`.
 *
 * @example
 * ```tsx
 * function NavLink({ to, args, children }: LinkTo & { children?: ReactNode }) {
 *   const current = useRouter(() => isCurrent(to, args));
 *   return <a href={href(to, args)} aria-current={current ? 'page' : undefined}>{children}</a>;
 * }
 *
 * <NavLink to='member' args={{ id: 'ada' }}>Ada</NavLink>
 * ```
 *
 * @see {@link https://navrouter.dev/guides/navigation/#styling-active-links Styling active links}
 */
export type LinkTo = {
  [Name in RouteName]: {} extends Args<Name> ? {
      /** The name of the route the link leads to. */
      to: Name;
      /** The route's params and query values. */
      args?: Args<Name>;
    }
    : {
      /** The name of the route the link leads to. */
      to: Name;
      /** The route's params and query values. This route has a param with no default, so they are required. */
      args: Args<Name>;
    };
}[RouteName];

/*
  The contexts by route name, for a function written apart from the routes:

    function MemberPage({ params, data }: ViewContext<'member'>) { ... }

  They are interfaces, and so is what they read, so naming one reads nothing until a member is
  used. That matters: the routes name the function, and the function names the routes.

  The function has to stand on its own, as a declaration or a constant. Written inside the object
  that holds the routes, TypeScript reads its destructured parameter at once, while that object
  is still being read, and reports a circle.
*/

/*
  What the route a name is written on reads. With no name given, what any route reads: any params,
  any query, any data.

  Each member asks whether there is a name before it asks the registry. A context with no name is
  what a status view written inside the routes is typed with, `error: ({ page }: ViewContext) => ...`,
  and there the registry is still being worked out. Asked, it would answer with a circle.
*/
interface NamedReads<Name extends RouteName> extends Reads {
  matching: Matching;
  params: 0 extends 1 & Name ? Record<string, any> : Params<Name>;
  query: 0 extends 1 & Name ? Record<string, any> : Query<Name>;
  data: 0 extends 1 & Name ? any : Data<Name>;
  dataAbove: 0 extends 1 & Name ? any : Info<Name, 'dataAbove'>;
  dataOwn: 0 extends 1 & Name ? any : Info<Name, 'dataOwn'>;
  slots: 0 extends 1 & Name ? never : Info<Name, 'slots'> & PropertyKey;
  routes: RegisteredRoutes;
}

/**
 * What a route's view or layout is rendered with, by the route's name.
 *
 * A name means the route it is written on. An index route that declares params or data of its own
 * needs a name of its own to be typed this way. With no name, `ViewContext` is any route's: every
 * param, query key and data key is open, and `page`, `route`, `router` and `user` are as ever.
 *
 * @example
 * ```ts
 * export function MemberPage({ params, data }: ViewContext<'member'>) {
 *   return `<h1>${data.member.name}</h1>`;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export interface ViewContext<Name extends RouteName = any> extends ViewContextWith<NamedReads<Name>> {}

/*
  A layout's context by name is the view's context and a prop for any slot. `ViewContext` is an
  interface, which reads nothing of the routes until one of its members is used, and the slots do
  not depend on the name. So a component can be typed with it as a whole, in the file the routes
  import: `const TeamLayout: FC<LayoutContext<'team'>> = ...`. Listing the route's own slot names
  here would read the routes as soon as the type is named, and TypeScript reports a circle.
*/
/**
 * What a route's layout is rendered with, by the route's name: the view's context, `children`, and
 * a prop for each named slot that a route fills. Any name is taken, since nothing declares them.
 *
 * @example
 * ```tsx
 * // a route below says `slots: { sidebar: TeamMenu }`, and the nearest layout is handed it as `sidebar`
 * export function TeamLayout({ data, children, sidebar }: LayoutContext<'team'>) {
 *   return <div><aside>{sidebar}</aside><main>{children}</main></div>;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/layouts-and-slots/#named-slots Named slots}
 */
export type LayoutContext<Name extends RouteName = any> = ViewContext<Name> & SlotProps;

/**
 * What a route's `data` function is called with, by the route's name. Its `parent()` resolves to
 * the data of the routes above.
 *
 * Say what the function returns when a function written inside the routes reads its data. The
 * routes name the function and the function names the route, and TypeScript cannot work out both
 * at once.
 *
 * @example
 * ```ts
 * export async function loadMember({ params, parent, signal, notFound }: DataContext<'member'>): Promise<{ member: Member } | NotFound> {
 *   const { team } = await parent();
 *   const response = await fetch(`/api/teams/${team.id}/members/${params.id}`, { signal });
 *   return response.ok ? { member: await response.json() } : notFound();
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#data-and-guards Data and guards}
 */
export interface DataContext<Name extends RouteName = any> extends DataContextWith<NamedReads<Name>> {}

/**
 * What a route's `title` function is called with, by the route's name.
 *
 * @example
 * ```ts
 * export function memberTitle({ data, titles }: TitleContext<'member'>) {
 *   return [data.member.name, ...titles].join(' | ');
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#rendering-and-nesting Rendering and nesting}
 */
export interface TitleContext<Name extends RouteName = any> extends TitleContextWith<NamedReads<Name>> {}

/**
 * What a route's `permission` or `redirect` is called with, by the route's name. A guard reads no data.
 *
 * @example
 * ```ts
 * export function canSeeBilling({ user, params }: HookContext<'billing'>) {
 *   return user?.role === 'admin' && user.org === params.org;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#data-and-guards Data and guards}
 */
export interface HookContext<Name extends RouteName = any> extends HookContextWith<NamedReads<Name>> {}

/**
 * What the lifecycle callbacks `onCreated`, `onUpdated` and `onDestroyed` are called with, by the
 * route's name.
 *
 * @example
 * ```ts
 * export function pollDeployments({ router, interval }: LifecycleContext<'deployments'>) {
 *   interval(() => router.reload(), 15_000);
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/api/route-options/#lifecycle-callbacks Lifecycle callbacks}
 */
export interface LifecycleContext<Name extends RouteName = any> extends LifecycleContextWith<NamedReads<Name>> {}

/**
 * What a route's `cache` function is called with, by the route's name.
 *
 * @example
 * ```ts
 * export function freshForAMinute({ changed, previous }: CacheContext<'member'>) {
 *   return !changed && Date.now() - previous.at < 60_000;
 * }
 * ```
 *
 * @see {@link https://navrouter.dev/guides/loading-data/#when-data-re-runs When data re-runs}
 */
export interface CacheContext<Name extends RouteName = any> extends CacheContextWith<NamedReads<Name>> {}
