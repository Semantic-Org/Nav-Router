import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import {
  createCache,
  each,
  extend,
  isEqual,
  isPlainObject,
  toBoolean,
  toDate,
  toDuration,
  toNumber,
  toString,
} from '../../src/internal-helpers/utils.js';

describe('internal utils', () => {
  it('compares primitives, NaN, collections, Dates, RegExps, TypedArrays, and cross-realm values', () => {
    expect(isEqual(NaN, NaN)).toBe(true);
    expect(isEqual(0, -0)).toBe(true);
    expect(isEqual({ a: [1, 2] }, { a: [1, 2] })).toBe(true);
    expect(isEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(isEqual(new Date(1000), new Date(1000))).toBe(true);
    expect(isEqual(new Date(1000), new Date(2000))).toBe(false);
    expect(isEqual(/abc/gi, /abc/gi)).toBe(true);
    expect(isEqual(/abc/g, /abc/i)).toBe(false);
    expect(isEqual(new Map([['a', { x: 1 }]]), new Map([['a', { x: 1 }]]))).toBe(true);
    expect(isEqual(new Set([1, 2]), new Set([1, 2]))).toBe(true);
    expect(isEqual(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(isEqual(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);

    // Cross-realm plain objects, arrays, and Dates
    const foreignObj = runInNewContext('({ a: 1, b: [2, 3] })');
    const foreignDate = runInNewContext('new Date(1700000000000)');
    expect(isPlainObject(foreignObj)).toBe(false); // distinct Object.prototype
    expect(isEqual(foreignDate, new Date(1700000000000))).toBe(false); // distinct Date prototype
    expect(toDate(foreignDate)?.getTime()).toBe(1700000000000);
  });

  it('coerces booleans, numbers, dates, durations, and strings cleanly', () => {
    expect(toBoolean('true')).toBe(true);
    expect(toBoolean('yes')).toBe(true);
    expect(toBoolean('false')).toBe(false);
    expect(toBoolean('0')).toBe(false);
    expect(toBoolean('maybe')).toBeNull();

    expect(toNumber('42')).toBe(42);
    expect(toNumber('-0')).toBe(0);
    expect(toNumber('')).toBeNull();
    expect(toNumber('NaN')).toBeNull();

    expect(toDate('2026-12-24')?.toISOString()).toBe('2026-12-24T00:00:00.000Z');
    expect(toDate('2026-02-30')).toBeNull(); // invalid calendar date rejected
    expect(toDate('not-a-date')).toBeNull();

    expect(toDuration('300ms')).toBe(300);
    expect(toDuration('2s')).toBe(2000);
    expect(toDuration('1.5m')).toBe(90000);
    expect(toDuration('bogus')).toBeNull();

    expect(toString(123)).toBe('123');
    expect(toString(null)).toBeNull();
  });

  it('evicts least-recently-used entries in createCache', () => {
    const cache = createCache({ maxSize: 2 });
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1); // promotes 'a'
    cache.set('c', 3); // evicts 'b'
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('a')).toBe(1);
    expect(cache.get('c')).toBe(3);
  });

  it('supports early break on false in each() and preserves accessors in extend()', () => {
    const seen = [];
    each([1, 2, 3], (v) => {
      seen.push(v);
      if (v === 2) {
        return false;
      }
    });
    expect(seen).toEqual([1, 2]);

    let count = 0;
    const target = extend({}, {
      get n() {
        return ++count;
      },
    });
    expect(target.n).toBe(1);
    expect(target.n).toBe(2);
  });
});
