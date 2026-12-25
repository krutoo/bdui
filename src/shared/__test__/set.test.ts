import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { set } from '../set.ts';

describe('set', () => {
  describe('target', () => {
    test('returns nullish target unchanged without creating a root container', () => {
      assert.equal(set(undefined, 'foo', 'bar'), undefined);
      assert.equal(set(null, 'foo', 'bar'), null);
    });

    test('returns primitive target unchanged', () => {
      assert.equal(set(42, 'foo', 'bar'), 42);
      assert.equal(set('str', 'foo', 'bar'), 'str');
      assert.equal(set(false, 'foo', 'bar'), false);
    });

    test('mutates and returns the same object', () => {
      const target = {
        id: 123,
        settings: [{ name: 'theme', value: 'dark' }],
      };

      const returned = set(target, 'settings[0].value', 'light');

      assert.equal(returned, target);
      assert.deepEqual({ id: 123, settings: [{ name: 'theme', value: 'light' }] }, target);
    });

    test('mutates and returns the same array', () => {
      const target = [{ role: 'guest' }];

      const returned = set(target, '[0].role', 'admin');

      assert.equal(returned, target);
      assert.deepEqual([{ role: 'admin' }], target);
    });

    test('assigns undefined as an own property', () => {
      assert.deepEqual({ a: undefined }, set({}, 'a', undefined));
      assert.ok('a' in set({}, 'a', undefined));
    });
  });

  describe('container creation', () => {
    test('creates missing objects for non-index keys', () => {
      assert.deepEqual({ foo: 'bar' }, set({}, 'foo', 'bar'));
      assert.deepEqual({ foo: { bar: { baz: 'qux' } } }, set({}, 'foo.bar.baz', 'qux'));
    });

    test('creates arrays for numeric index keys', () => {
      assert.deepEqual([{ role: 'guest' }], set([], '[0].role', 'guest'));
      assert.deepEqual({ '0': { role: 'guest' } }, set({}, '[0].role', 'guest'));
      assert.deepEqual({ items: [{ name: 'a' }] }, set({}, 'items[0].name', 'a'));
      assert.deepEqual({ items: [{ name: 'a' }] }, set({}, 'items.0.name', 'a'));
      assert.deepEqual({ items: [{ name: 'a' }] }, set({}, 'items["0"].name', 'a'));
      assert.deepEqual({ items: [['a']] }, set({}, 'items[0][0]', 'a'));
    });

    test('creates sparse arrays when index skips elements', () => {
      const expected = new Array(3);
      expected[2] = { name: 'a' };

      assert.deepEqual(expected, set([], '[2].name', 'a'));

      const nested = new Array(2);
      nested[1] = 'x';

      assert.deepEqual({ items: [nested] }, set({}, 'items[0][1]', 'x'));
    });

    test('reuses existing object and array containers', () => {
      const target = { nested: { x: 1 }, list: [1, 2] };

      set(target, 'nested.y', 2);
      set(target, 'list[0]', 9);

      assert.deepEqual({ nested: { x: 1, y: 2 }, list: [9, 2] }, target);

      const plainObject = { a: {} };

      assert.deepEqual({ a: { '0': { b: 2 } } }, set(plainObject, 'a[0].b', 2));
    });

    test('replaces non-object intermediate values with a new container', () => {
      assert.deepEqual({ a: { b: 2 } }, set({ a: 1 }, 'a.b', 2));
      assert.deepEqual({ a: { b: 2 } }, set({ a: null }, 'a.b', 2));
      assert.deepEqual({ a: { b: 2 } }, set({ a: undefined }, 'a.b', 2));
      assert.deepEqual({ a: [2] }, set({ a: 'str' }, 'a[0]', 2));
    });
  });

  describe('path syntax', () => {
    test('supports quoted bracket keys with dots, brackets and escaped quotes', () => {
      assert.deepEqual({ a: { 'b.c': 1 } }, set({}, "a['b.c']", 1));
      assert.deepEqual({ a: { 'b.c': 1 } }, set({}, 'a["b.c"]', 1));
      assert.deepEqual({ a: { 'b[0]': 1 } }, set({}, 'a["b[0]"]', 1));
      assert.deepEqual({ a: { "b'c": 1 } }, set({}, "a['b\\'c']", 1));
      assert.deepEqual(
        { users: [{ address: { 'city.name': 'SPb' } }] },
        set({}, 'users[0].address["city.name"]', 'SPb'),
      );
    });

    test('handles empty path segments', () => {
      assert.deepEqual({ '': { a: 1 } }, set({}, '.a', 1));
      assert.deepEqual({ a: { '': { b: 1 } } }, set({}, 'a..b', 1));
      assert.deepEqual({ a: { '': 1 } }, set({}, 'a.', 1));
      assert.deepEqual({ a: { '': 1 } }, set({}, 'a[]', 1));
      assert.deepEqual({ a: { '': { b: 1 } } }, set({}, 'a[].b', 1));
    });

    test('treats keys without deep-path syntax as a single key', () => {
      assert.deepEqual({ 'a-b': 1 }, set({}, 'a-b', 1));
      assert.deepEqual({ 'a b': 1 }, set({}, 'a b', 1));
      assert.deepEqual({ 'a:b': 1 }, set({}, 'a:b', 1));
    });

    test('treats non-index bracket keys as object keys', () => {
      assert.deepEqual({ a: { '-1': 1 } }, set({}, 'a[-1]', 1));
      assert.deepEqual({ a: { '1.5': 1 } }, set({}, 'a[1.5]', 1));
      assert.deepEqual({ a: { '01': 1 } }, set({}, 'a[01]', 1));
    });

    test('prefers an existing own key over parsing it as a deep path', () => {
      assert.deepEqual({ 'a.b': 2 }, set({ 'a.b': 1 }, 'a.b', 2));
    });
  });

  describe('prototype pollution', () => {
    test('ignores forbidden keys at any position of the path', () => {
      const target = {};

      assert.equal(set(target, '__proto__.pollutedBySet', true), target);
      assert.equal(set(target, 'constructor.prototype.pollutedBySet', true), target);
      assert.equal(set(target, 'prototype.pollutedBySet', true), target);
      assert.equal(set(target, "['__proto__'].pollutedBySet", true), target);
      assert.deepEqual({ a: {} }, set(target, 'a.__proto__.pollutedBySet', true));

      assert.equal(({} as Record<string, unknown>).pollutedBySet, undefined);
      assert.equal('pollutedBySet' in target, false);
      assert.equal(Object.getPrototypeOf(target), Object.prototype);
    });
  });
});
