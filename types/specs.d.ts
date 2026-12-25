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
  /** Coerces the URL's text. Read from `default` or `allowed[0]` when omitted. */
  type?: SpecConstructor | SpecTypeName;
  /** Used when the key is absent, or when a query value fails its checks. */
  default?: SpecValue;
  /** The only values accepted. */
  allowed?: readonly SpecValue[];
  /** Called with the coerced value. Returning `false` rejects it. */
  validator?: (value: never) => boolean;
}

/** A constructor, a default value, or a spec object. */
export type Spec = SpecConstructor | SpecValue | SpecOptions;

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

/** The type a spec coerces to: `Number` is `number`, `1` is `number`, `{ allowed: ['a', 'b'] }` is `'a' | 'b'`. */
export type SpecValueOf<S> = S extends SpecConstructor ? NamedType<S>
  : S extends Date ? Date
  : S extends { allowed: readonly (infer Allowed)[] } ? Allowed
  : S extends { type: infer Type } ? NamedType<Type>
  : S extends { default: infer Default } ? Widened<Default>
  : S extends SpecValue ? Widened<S>
  : string;

/** Whether a spec carries a default, so its key is always present once matched. */
export type SpecHasDefault<S> = S extends SpecConstructor ? false
  : S extends Date ? true
  : S extends { default: infer Default } ? (undefined extends Default ? false : true)
  : S extends SpecValue ? true
  : false;

/** What `href()` accepts for a spec. A text param also takes a number, since both are written into the URL as text. */
export type SpecInputOf<S> = SpecValueOf<S> extends infer Value ? (string extends Value ? string | number : Value) : never;

/**
 * What a spec may hold as it is written: a `validator` is given the value its spec coerces to.
 * Any function but the four constructors, and any list, is an error: the router would take either
 * for a default value.
 */
export type SpecChecked<S> = S extends SpecConstructor | SpecValue ? S
  : S extends Function | readonly unknown[] ? Spec
  : { [Option in keyof S]: SpecOption<Option, S> };

type SpecOption<Option extends keyof S, S> = Option extends 'type' ? SpecConstructor | SpecTypeName
  : Option extends 'default' ? SpecValue
  : Option extends 'allowed' ? readonly SpecValue[]
  : Option extends 'validator' ? (value: SpecValueOf<S>) => boolean
  : S[Option];
