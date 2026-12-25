import type { Copied } from './paths.js';

/**
 * A constructor that names the type a param or query value is coerced to.
 *
 * @see {@link https://navrouter.dev/api/route-options/#parameter-and-query-specs Parameter and query specs}
 */
export type SpecConstructor = StringConstructor | NumberConstructor | BooleanConstructor | DateConstructor;

/** The same four types by name, accepted as a spec object's `type`. */
export type SpecTypeName = 'string' | 'number' | 'boolean' | 'date';

/** A value a param or query key can hold once coerced. */
export type SpecValue = string | number | boolean | Date;

/**
 * The long form of a param or query spec.
 *
 * @see {@link https://navrouter.dev/api/route-options/#parameter-and-query-specs Parameter and query specs}
 */
export interface SpecOptions {
  /**
   * Coerces the URL's text. Read from `default` or `allowed[0]` when omitted. In `query`, a list
   * holding one type makes the key a list: `{ type: [Number] }` reads `?id=1&id=2` as `[1, 2]`.
   */
  type?: SpecConstructor | SpecTypeName | readonly [SpecConstructor | SpecTypeName];
  /**
   * Used when the key is absent, or when a query value fails its checks. A list here makes a
   * query key a list, and its values are of one kind.
   */
  default?: SpecValue | ValuesOfOneKind;
  /** The only values accepted. For a list, the only values each item may have. */
  allowed?: readonly SpecValue[];
  /** Called with the coerced value, and for a list with each item. Returning `false` rejects it. */
  validator?: (value: never) => boolean;
  /** In `query`: `false` for a key that only the page's own controls read, so that changing it does not re-run `data`. */
  load?: boolean;
}

/**
 * A constructor, a default value, or a spec object. In `query` also a list: `[String]` for a
 * key the URL may repeat, or a list of values of one kind as its default.
 */
export type Spec = SpecConstructor | SpecValue | SpecOptions | ListOfOneKind;

// a list as a spec: constructors of one kind or values of one kind. a constant kept apart from the routes reads
// as `StringConstructor[]`, which is why it is not a list of exactly one
type ListOfOneKind =
  | readonly StringConstructor[]
  | readonly NumberConstructor[]
  | readonly BooleanConstructor[]
  | readonly DateConstructor[]
  | ValuesOfOneKind;

// a list as a default
type ValuesOfOneKind = readonly string[] | readonly number[] | readonly boolean[] | readonly Date[];

/** The `params` or `query` option of a route. */
export type Specs = Record<string, Spec>;

type NamedType<Type> = Type extends StringConstructor | 'string' ? string
  : Type extends NumberConstructor | 'number' ? number
  : Type extends BooleanConstructor | 'boolean' ? boolean
  : Type extends DateConstructor | 'date' ? Date
  : string;

type Widened<Value> = Value extends string ? string
  : Value extends number ? number
  : Value extends boolean ? boolean
  : Value extends Date ? Date
  : string;

/*
  A list in `query`. The URL may repeat a key, `?tag=a&tag=b`, and a key declared as a list reads
  every value. Three ways to declare one: a list holding one of the four constructors, which
  names the kind, `[String]`. Any other list, which is the default, `['s', 'm']`, and `[]` is a
  list of strings. And a spec object whose `type` or whose `default` is a list. A key that is a
  list is never `undefined`: with nothing in the URL it reads as its default, or as `[]`.

  The router reads the kind from the first item and from no other. So a list holds one kind:
  `[String, Number]` is an error, and so is `['a', 1]`. A `type` names one kind, `{ type: [Number] }`.
*/
type IsList<S> = S extends readonly unknown[] ? true
  : Copied<S> extends { type: readonly unknown[] } ? true
  : Copied<S> extends { default: readonly unknown[] } ? true
  : false;

// what one item of a list is. `allowed` says it exactly, then the kind, then what the default holds
type ItemOf<S> = S extends readonly (infer Item)[] ? ItemWritten<Item>
  : Copied<S> extends { allowed: readonly (infer Allowed)[] } ? Allowed
  : Copied<S> extends { type: readonly (infer Type)[] } ? NamedType<Type>
  : Copied<S> extends { type: infer Type } ? NamedType<Type>
  : Copied<S> extends { default: readonly (infer Default)[] } ? ItemWritten<Default>
  : string;

// the items of a list as written: a constructor names the kind, a value is a default of its kind, and none is text
type ItemWritten<Item> = [Item] extends [never] ? string : [Item] extends [SpecConstructor] ? NamedType<Item> : Widened<Item>;

/** The type a spec coerces to: `Number` is `number`, `1` is `number`, `{ allowed: ['a', 'b'] }` is `'a' | 'b'`, `[String]` is `string[]`. */
export type SpecValueOf<S> = IsList<S> extends true ? ItemOf<S>[] : SingleValueOf<S>;

type SingleValueOf<S> = S extends SpecConstructor ? NamedType<S>
  : S extends Date ? Date
  : Copied<S> extends { allowed: readonly (infer Allowed)[] } ? Allowed
  : Copied<S> extends { type: infer Type } ? NamedType<Type>
  : Copied<S> extends { default: infer Default } ? Widened<Default>
  : S extends SpecValue ? Widened<S>
  : string;

/** Whether a spec carries a default, so its key is always present once matched. A list always does. */
export type SpecHasDefault<S> = IsList<S> extends true ? true
  : S extends SpecConstructor ? false
  : S extends Date ? true
  : Copied<S> extends { default: infer Default } ? (undefined extends Default ? false : true)
  : S extends SpecValue ? true
  : false;

/**
 * What `href()` accepts for a spec. A text param also takes a number, since both are written into
 * the URL as text. A list takes a list, and writes the key once for each item.
 */
export type SpecInputOf<S> = IsList<S> extends true ? readonly InputOf<ItemOf<S>>[] : InputOf<SingleValueOf<S>>;

type InputOf<Value> = string extends Value ? string | number : Value;

/**
 * What a `params` spec may hold as it is written: a `validator` is given the value its spec
 * coerces to. Any function but the four constructors is an error, since the router would take it
 * for a default value. So is a list, and `load`: a path has one value for a param, and a param
 * always loads.
 */
export type SpecChecked<S> = S extends SpecConstructor | SpecValue ? S
  : S extends Function | readonly unknown[] ? SpecConstructor | SpecValue | SingleOptions
  : { [Option in keyof S]: SpecOption<Option, S> };

// the long form of a spec for one value, which is all a param can be
interface SingleOptions {
  type?: SpecConstructor | SpecTypeName;
  default?: SpecValue;
  allowed?: readonly SpecValue[];
  validator?: (value: never) => boolean;
}

type SpecOption<Option extends keyof S, S> = Option extends 'type' ? SpecConstructor | SpecTypeName
  : Option extends 'default' ? SpecValue
  : Option extends 'allowed' ? readonly SpecValue[]
  : Option extends 'validator' ? (value: SingleValueOf<S>) => boolean
  : Option extends 'load' ? never
  : S[Option];

/**
 * What a `query` spec may hold as it is written. As a `params` spec, and also a list, which the
 * URL can repeat a key for, and `load`. A list holds constructors of one kind or values of one
 * kind, and its `validator` is given one item.
 */
export type QuerySpecChecked<S> = S extends SpecConstructor | SpecValue ? S
  : S extends readonly unknown[] ? ListOfOneKind
  : S extends Function ? Spec
  : { [Option in keyof S]: QuerySpecOption<Option, S> };

type QuerySpecOption<Option extends keyof S, S> = Option extends 'type'
  ? SpecConstructor | SpecTypeName | readonly [SpecConstructor | SpecTypeName]
  : Option extends 'default' ? SpecValue | ValuesOfOneKind
  : Option extends 'allowed' ? readonly SpecValue[]
  : Option extends 'validator' ? (value: IsList<S> extends true ? ItemOf<S> : SingleValueOf<S>) => boolean
  : Option extends 'load' ? boolean
  : S[Option];
