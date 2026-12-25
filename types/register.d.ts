import type { RouteInfo } from './route-map.js';
import type { Matching } from './paths.js';
import type {
  DataContextWith,
  HookContextWith,
  LayoutContextWith,
  LifecycleContextWith,
  Reads,
  TitleContextWith,
  ViewContextWith,
} from './route-options.js';
import type { Router } from './router.js';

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
 * Until it is declared, the helpers take a `Route` or a URL written out, and refuse a route name:
 * they cannot know the names, and a typed helper that checked nothing would be worse than none.
 * An app whose names are not known, because its routes are added later, declares `router: Router`.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface Register {}

/** The router the app registered. */
export type RegisteredRouter = Register extends { router: infer App extends Router<any> } ? App : Router<RegisteredRoutes>;

/** The routes of the registered router, by name. */
export type RegisteredRoutes = Register extends { router: Router<infer Routes> } ? Routes : Record<DeclareRegister, RouteInfo>;

/*
  What stands where the route names would be until the app has registered its router. It is
  written to be read in an error, since that is the only place anyone meets it: a route name
  given to an imported helper is told it is not assignable to this sentence.
*/
type DeclareRegister =
  "a route name, once the app has said which router is its own: declare module 'nav-router' { interface Register { router: typeof app } }";

/** The user the guards read, `unknown` until the app declares it. */
export type RegisteredUser = Register extends { user: infer User } ? User : unknown;

/** Every route name the app declared. */
export type RouteName = keyof RegisteredRoutes & string;

type Info<Name extends RouteName, Key extends string> = RegisteredRoutes[Name] extends infer Route
  ? Key extends keyof Route ? Route[Key] : never
  : never;

/** A route's params as its hooks and views read them: `Params<'member'>`. */
export type Params<Name extends RouteName> = Info<Name, 'params'>;
/** A route's query as its hooks and views read it. */
export type Query<Name extends RouteName> = Info<Name, 'query'>;
/** The one bag `href()` and `navigate()` take for a route. For a section with an index page, the index page's. */
export type Args<Name extends RouteName> = Info<Name, 'args'>;
/** The data a route's view reads: its own, and that of the routes above it. */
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
 */
export type LinkTo = {
  [Name in RouteName]: {} extends Args<Name> ? { to: Name; args?: Args<Name> } : { to: Name; args: Args<Name> };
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
  slots: 0 extends 1 & Name ? never : Info<Name, 'slots'> & PropertyKey;
  routes: RegisteredRoutes;
}

/**
 * What a route's view or layout is rendered with, by the route's name.
 *
 * A name means the route it is written on. An index page that declares params or data of its own
 * needs a name of its own to be typed this way. With no name, `ViewContext` is any route's: every
 * param, query key and data key is open, and `page`, `route`, `router` and `user` are as ever.
 *
 * @example
 * ```ts
 * export function MemberPage({ params, data }: ViewContext<'member'>) {
 *   return `<h1>${data.member.name}</h1>`;
 * }
 * ```
 */
export interface ViewContext<Name extends RouteName = any> extends ViewContextWith<NamedReads<Name>> {}

/**
 * What a route's layout is rendered with, by the route's name: the view's context, `children`, and
 * a prop for each named slot the route declares.
 *
 * @example
 * ```tsx
 * // the route says `slots: { sidebar: null }`, so its layout is handed a `sidebar`
 * export function TeamLayout({ data, children, sidebar }: LayoutContext<'team'>) {
 *   return <div><aside>{sidebar}</aside><main>{children}</main></div>;
 * }
 * ```
 */
export type LayoutContext<Name extends RouteName = any> = LayoutContextWith<NamedReads<Name>>;

/** What a route's `data` is called with, by the route's name. Its `data` is that of the routes above. */
export interface DataContext<Name extends RouteName = any> extends DataContextWith<NamedReads<Name>> {}

/** What a route's `title` is called with, by the route's name. */
export interface TitleContext<Name extends RouteName = any> extends TitleContextWith<NamedReads<Name>> {}

/** What a route's `permission` or `redirect` is called with, by the route's name. A guard reads no data. */
export interface HookContext<Name extends RouteName = any> extends HookContextWith<NamedReads<Name>> {}

/** What `onCreated`, `onUpdated` and `onDestroyed` are called with, by the route's name. */
export interface LifecycleContext<Name extends RouteName = any> extends LifecycleContextWith<NamedReads<Name>> {}
