// private internal utilities for nav-router and lockstep @nav-router/plugins (no semver guarantee).
// copied or narrowed from @semantic-ui/utils so core and plugins ship zero runtime dependencies.
// every helper keeps its upstream name, arguments and behavior on the inputs nav-router passes,
// while omitting unused options (isEqual options, coercion .config/options, each context/array-likes,
// and createCache fifo/flush/onEvict/iterators)

const objProto = Object.prototype;
const objValueOf = objProto.valueOf;
const objToString = objProto.toString;
const getProto = Object.getPrototypeOf;
const hasTag = (value, tag) => objToString.call(value) === tag;

/*******************************
             Types
*******************************/

export const isObject = (x) => x !== null && typeof x === 'object';

export const isPlainObject = (x) => {
  if (!isObject(x)) {
    return false;
  }
  const proto = getProto(x);
  return proto === null || proto === objProto;
};

export const isString = (x) => typeof x === 'string';

export const isBoolean = (x) => typeof x === 'boolean';

export const isNumber = (x) => typeof x === 'number';

export const isArray = (x) => Array.isArray(x);

export const isFunction = (x) => typeof x === 'function';

export const isPromise = (x) => Boolean(x && isFunction(x.then));

export const isDate = (x) => hasTag(x, '[object Date]');

/*******************************
       Arrays & Functions
*******************************/

export const inArray = (value, array = []) => array.includes(value);

export const noop = () => {};

// narrowed from @semantic-ui/utils each: arrays, Sets, Maps and objects (works across realms;
// drops context binding, strings and array-likes that nav-router never passes)
export const each = (obj, func) => {
  if (obj == null) {
    return obj;
  }
  if (isArray(obj) || ArrayBuffer.isView(obj)) {
    for (let i = 0; i < obj.length; i++) {
      if (func(obj[i], i, obj) === false) {
        break;
      }
    }
  }
  else if (hasTag(obj, '[object Set]')) {
    let i = 0;
    for (const value of obj) {
      if (func(value, i++, obj) === false) {
        break;
      }
    }
  }
  else if (hasTag(obj, '[object Map]')) {
    for (const [key, value] of obj) {
      if (func(value, key, obj) === false) {
        break;
      }
    }
  }
  else {
    for (const key of Object.keys(obj)) {
      if (func(obj[key], key, obj) === false) {
        break;
      }
    }
  }
  return obj;
};

// copied from @semantic-ui/utils extend so getters and setters stay intact across merges
export const extend = (obj, ...sources) => {
  for (const source of sources) {
    if (!source) {
      continue;
    }
    for (const prop in source) {
      const desc = Object.getOwnPropertyDescriptor(source, prop);
      if (desc?.get || desc?.set) {
        Object.defineProperty(obj, prop, desc);
      }
      else if (prop in obj) {
        Object.defineProperty(obj, prop, {
          value: source[prop],
          writable: true,
          enumerable: true,
          configurable: true,
        });
      }
      else {
        obj[prop] = source[prop];
      }
    }
  }
  return obj;
};

// copied from @semantic-ui/utils wait
export const wait = (ms, { abortController, rejectOnAbort = true } = {}) =>
  new Promise((resolve, reject) => {
    const signal = abortController?.signal ?? abortController;
    const onAbort = rejectOnAbort
      ? () => reject(signal.reason ?? new DOMException('Aborted', 'AbortError'))
      : resolve;
    if (signal?.aborted) {
      return onAbort();
    }
    const id = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(id);
      onAbort();
    }, { once: true });
  });

/*******************************
             Cache
*******************************/

// narrowed from @semantic-ui/utils createCache: bounded LRU Map only (drops fifo/flush strategies,
// onEvict hooks, runtime validation and iterators that nav-router never uses)
export const createCache = ({ maxSize } = {}) => {
  const store = new Map();
  return {
    get(key) {
      if (!store.has(key)) {
        return undefined;
      }
      const value = store.get(key);
      store.delete(key);
      store.set(key, value);
      return value;
    },
    set(key, value) {
      if (maxSize <= 0) {
        return;
      }
      if (store.has(key)) {
        store.delete(key);
      }
      else if (store.size >= maxSize) {
        store.delete(store.keys().next().value);
      }
      store.set(key, value);
    },
    has: (key) => store.has(key),
    delete: (key) => store.delete(key),
    clear: () => store.clear(),
  };
};

/*******************************
            Equality
*******************************/

// narrowed from @semantic-ui/utils isEqual: full deep structural equality across JS value types
// (drops unused loose, ignoreKeys, deepIgnore and partial option branches)
export const isEqual = (a, b) => {
  if (a === b || (a !== a && b !== b)) {
    return true;
  }
  if (a == null || b == null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }
  const proto = getProto(a);
  if (proto !== getProto(b)) {
    return false;
  }

  if (isArray(a)) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!isEqual(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }

  if (hasTag(a, '[object Map]')) {
    if (a.size !== b.size) {
      return false;
    }
    for (const [key, val] of a) {
      if (!b.has(key) || !isEqual(val, b.get(key))) {
        return false;
      }
    }
    return true;
  }

  if (hasTag(a, '[object Set]')) {
    if (a.size !== b.size) {
      return false;
    }
    for (const val of a) {
      if (!b.has(val)) {
        return false;
      }
    }
    return true;
  }

  if (isDate(a)) {
    return a.getTime() === b.getTime();
  }

  if (hasTag(a, '[object RegExp]')) {
    return a.source === b.source && a.flags === b.flags;
  }

  if (ArrayBuffer.isView(a)) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        return false;
      }
    }
    return true;
  }

  if (proto !== objProto && proto !== null && isFunction(a.equals) && isFunction(b.equals)) {
    return a.equals(b);
  }

  if (isFunction(a.valueOf) && a.valueOf !== objValueOf) {
    try {
      return a.valueOf() === b.valueOf();
    }
    catch {
      // fall through to custom toString below
    }
  }

  if (isFunction(a.toString) && a.toString !== objToString) {
    return a.toString() === b.toString();
  }

  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) {
    return false;
  }
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    if (!Object.hasOwn(b, key) || !isEqual(a[key], b[key])) {
      return false;
    }
  }
  return true;
};

/*******************************
            Coercion
*******************************/

// narrowed from @semantic-ui/utils coercion helpers: drops mutable .config wrappers and unused
// per-call options while preserving every accepted input form and null-on-invalid contract
const normalizeZero = (number) => (number === 0 ? 0 : number);

const TRUTHY_TOKENS = new Set(['true', 't', 'yes', 'y', 'on', 'enabled', 'enable']);
const FALSY_TOKENS = new Set(['false', 'f', 'no', 'n', 'off', 'disabled', 'disable', 'null', 'undefined', 'nan']);

export const toBoolean = (value) => {
  if (isBoolean(value)) {
    return value;
  }
  if (isNumber(value)) {
    return !Number.isNaN(value) && value !== 0;
  }
  if (isString(value)) {
    const normalized = value.trim().toLowerCase();
    if (FALSY_TOKENS.has(normalized)) {
      return false;
    }
    if (TRUTHY_TOKENS.has(normalized)) {
      return true;
    }
    if (normalized !== '') {
      const asNumber = Number(normalized);
      if (!Number.isNaN(asNumber)) {
        return asNumber !== 0;
      }
    }
  }
  return null;
};

export const toNumber = (value) => {
  if (isNumber(value)) {
    return Number.isFinite(value) ? normalizeZero(value) : null;
  }
  if (isBoolean(value)) {
    return value ? 1 : 0;
  }
  if (isString(value)) {
    const trimmed = value.trim();
    if (trimmed === '') {
      return null;
    }
    const asNumber = Number(trimmed);
    return Number.isFinite(asNumber) ? normalizeZero(asNumber) : null;
  }
  return null;
};

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/;

export const toDate = (value) => {
  if (isDate(value)) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (isNumber(value) && !Number.isNaN(value)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (isString(value)) {
    const trimmed = value.trim();
    if (!ISO_DATE_RE.test(trimmed)) {
      return null;
    }
    const spec = trimmed.replace(' ', 'T').replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
    const date = new Date(spec);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    const [year, month, day] = trimmed.slice(0, 10).split('-').map(Number);
    const probe = new Date(0);
    probe.setUTCFullYear(year, month - 1, day);
    return probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day ? date : null;
  }
  return null;
};

const QUANTITY_RE = /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*([a-z]*)$/i;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEEK = 7 * DAY;

const DURATION_UNITS = {
  ms: 1,
  msec: 1,
  msecs: 1,
  millisecond: 1,
  milliseconds: 1,
  s: SECOND,
  sec: SECOND,
  secs: SECOND,
  second: SECOND,
  seconds: SECOND,
  m: MINUTE,
  min: MINUTE,
  mins: MINUTE,
  minute: MINUTE,
  minutes: MINUTE,
  h: HOUR,
  hr: HOUR,
  hrs: HOUR,
  hour: HOUR,
  hours: HOUR,
  d: DAY,
  day: DAY,
  days: DAY,
  w: WEEK,
  week: WEEK,
  weeks: WEEK,
};

export const toDuration = (value) => {
  if (isNumber(value)) {
    return Number.isFinite(value) ? normalizeZero(value) : null;
  }
  if (isString(value)) {
    const match = QUANTITY_RE.exec(value.trim());
    if (match) {
      const unit = match[2].toLowerCase() || 'ms';
      if (Object.hasOwn(DURATION_UNITS, unit)) {
        const milliseconds = Number(match[1]) * DURATION_UNITS[unit];
        if (Number.isFinite(milliseconds)) {
          return normalizeZero(milliseconds);
        }
      }
    }
  }
  return null;
};

export const toString = (value) => {
  if (isString(value)) {
    return value;
  }
  if (isNumber(value)) {
    return Number.isFinite(value) ? String(value) : null;
  }
  if (isBoolean(value) || typeof value === 'bigint') {
    return String(value);
  }
  return null;
};
