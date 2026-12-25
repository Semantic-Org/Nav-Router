import type { SpecHasDefault, SpecInputOf, SpecValue, SpecValueOf } from './specs.js';

/** `'/teams/:org/members/:id?/*'` becomes `'org' | 'id?' | '*'`. */
export type PathTokens<Path extends string> = Path extends `${infer Head}/${infer Tail}` ? PathToken<Head> | PathTokens<Tail>
  : PathToken<Path>;

type PathToken<Segment extends string> = Segment extends '*' ? '*' : Segment extends `:${infer Name}` ? Name : never;

/**
 * What a route is matched with: its full path, and the specs it declares or inherits.
 *
 * @internal The declarations work out a route's params, query and args from it.
 */
export interface Matching {
  path: string;
  params: {};
  query: {};
}

/**
 * The same object type, key by key. TypeScript before 6.0 hands over an object that was written
 * with no function in it as if it were still being written, and an object asked for one key in that
 * state is turned away for every other key it has. A copy is never in that state. Unlike a pattern
 * that allows any key, a copy also reads an object typed by an interface.
 *
 * A conditional type that asks a copy does not take a union one member at a time, as one that asks
 * a type parameter does. So wherever the routes may be a union, as in a list put together with a
 * condition, the copy is asked inside `Options extends unknown ? ... : never`.
 *
 * @internal The declarations ask a copy wherever they look for one key of what was written.
 */
export type Copied<Type> = { [Key in keyof Type]: Type[Key] };

/** Shows an object type by its keys, so an error names `{ id: number }` and not the types that built it. */
export type Shown<Type> = 0 extends 1 & Type ? Type : Type extends infer Each ? { [Key in keyof Each]: Each[Key] } : never;

type ParamValue<Specs, Name> = Name extends keyof Specs ? SpecValueOf<Specs[Name]> : string;
type ParamInput<Specs, Name> = Name extends keyof Specs ? SpecInputOf<Specs[Name]> : string | number;
type ParamHasDefault<Specs, Name> = Name extends keyof Specs ? SpecHasDefault<Specs[Name]> : false;

/**
 * `params` as a guard, a `data` function or a view reads it. A `:name?` with no default may be
 * `undefined`, a catch-all segment is a string under `'*'`, and a path that is not written as a
 * literal leaves every key open.
 */
export type ParamsOf<Route extends Matching> = string extends Route['path'] ? Record<string, SpecValue | undefined> : Shown<
  {
    -readonly [Token in PathTokens<Route['path']> as Token extends `${infer Name}?` ? Name : Token]: Token extends '*' ? string
      : Token extends `${infer Name}?`
        ? ParamHasDefault<Route['params'], Name> extends true ? ParamValue<Route['params'], Name>
        : ParamValue<Route['params'], Name> | undefined
      : ParamValue<Route['params'], Token>;
  }
>;

/** `query` as a guard, a `data` function or a view reads it: the declared keys, each `undefined` when absent with no default. */
export type QueryOf<Route extends Matching> = Shown<
  & {
    -readonly [Key in keyof Route['query']]: SpecHasDefault<Route['query'][Key]> extends true ? SpecValueOf<Route['query'][Key]>
      : SpecValueOf<Route['query'][Key]> | undefined;
  }
  & {
    /** The path a sign-in redirect came from. The router drops any value that is not a path on this origin. */
    returnTo?: `/${string}`;
  }
>;

type RequiredParams<Route extends Matching> = PathTokens<Route['path']> extends infer Token
  ? Token extends '*' | `${string}?` ? never
  : ParamHasDefault<Route['params'], Token> extends true ? never
  : Token
  : never;

type OptionalParams<Route extends Matching> = PathTokens<Route['path']> extends infer Token
  ? Token extends `${infer Name}?` ? Name
  : Token extends '*' ? '*'
  : ParamHasDefault<Route['params'], Token> extends true ? Token
  : never
  : never;

/**
 * The one flat object `href()` and `navigate()` take for a route: a param with no default is required,
 * and every other param and every declared query key is optional.
 *
 * Every route takes `returnTo`, as the router itself hands it to the sign-in route. It also means
 * no route's args are empty: an empty type would take any key, and `href('home', { hash: 'top' })`
 * would write `/?hash=top` without a word.
 */
export type ArgsOf<Route extends Matching> = string extends Route['path'] ? Record<string, unknown> : Shown<
  & { [Name in RequiredParams<Route> & string]: ParamInput<Route['params'], Name> }
  & { [Name in OptionalParams<Route> & string]?: ParamInput<Route['params'], Name> | undefined }
  & { -readonly [Key in keyof Route['query']]?: SpecInputOf<Route['query'][Key]> | undefined }
  & {
    /** The path to come back to. The router drops any value that is not a path on this origin. */
    returnTo?: string | undefined;
  }
>;
