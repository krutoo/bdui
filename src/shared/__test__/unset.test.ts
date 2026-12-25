import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { unset } from '../unset.ts';

describe('unset', () => {
  describe('result', () => {
    test('returns true when target is nullish or not an object', () => {
      assert.equal(unset(undefined, 'a'), true);
      assert.equal(unset(null, 'a'), true);
      assert.equal(unset(42, 'a'), true);
      assert.equal(unset('str', 'a'), true);
      assert.equal(unset(false, 'a'), true);
    });

    test('returns true when path does not exist', () => {
      const target = { a: { b: 1 } };

      assert.equal(unset(target, 'missing'), true);
      assert.equal(unset(target, 'a.missing'), true);
      assert.equal(unset(target, 'a.b.c'), true);
      assert.equal(unset(target, 'missing.a.b'), true);
      assert.deepEqual({ a: { b: 1 } }, target);

      assert.equal(unset({}, ''), true);
    });

    test('returns false when property is non-configurable', () => {
      const target: Record<string, unknown> = {};

      Object.defineProperty(target, 'a', {
        value: 1,
        configurable: false,
        enumerable: true,
        writable: true,
      });

      assert.equal(unset(target, 'a'), false);
      assert.deepEqual({ a: 1 }, target);
    });
  });

  describe('deletion', () => {
    test('removes own property and keeps other properties', () => {
      const target = { id: 234, name: 'theme', value: 'dark' };

      assert.equal(unset(target, 'value'), true);
      assert.deepEqual({ id: 234, name: 'theme' }, target);
    });

    test('removes nested property', () => {
      const target = { id: 234, settings: [{ name: 'theme', value: 'dark' }] };

      assert.equal(unset(target, 'settings[0].value'), true);
      assert.deepEqual({ id: 234, settings: [{ name: 'theme' }] }, target);
    });

    test('mutates target in place', () => {
      const nested = { name: 'theme', value: 'dark' };
      const target = { settings: [nested] };

      assert.equal(unset(target, 'settings[0].value'), true);
      assert.equal(target.settings[0], nested);
    });

    test('deletes array element leaving a hole instead of splicing', () => {
      const settings = [{ name: 'theme' }, { name: 'layout' }];
      const target = { id: 234, settings };

      assert.equal(unset(target, 'settings[1]'), true);
      assert.equal(target.settings, settings);
      assert.equal(target.settings.length, 2);
      assert.equal(1 in target.settings, false);

      const expected = new Array(2);
      expected[0] = { name: 'theme' };

      assert.deepEqual({ id: 234, settings: expected }, target);
    });

    test('deletes element of root array leaving a hole', () => {
      const target = [1, 2, 3];

      assert.equal(unset(target, '[1]'), true);
      assert.equal(target.length, 3);
      assert.equal(1 in target, false);

      const expected = new Array(3);
      expected[0] = 1;
      expected[2] = 3;

      assert.deepEqual(expected, target);
    });
  });

  describe('path syntax', () => {
    test('supports dot and bracket notation with numeric indexes', () => {
      const target = {
        items: ['a', 'b'],
        '0': 'root-zero',
        keep: true,
      };
      const expectedItems = new Array(2);
      expectedItems[1] = 'b';

      assert.equal(unset(target, 'items.0'), true);
      assert.equal(unset(target, '[0]'), true);
      assert.deepEqual({ items: expectedItems, keep: true }, target);
    });

    test('supports quoted bracket keys with dots, brackets and escaped quotes', () => {
      const target = {
        a: { 'b.c': 1, 'b[0]': 2, "b'c": 3, d: 4 },
        keep: true,
      };

      assert.equal(unset(target, "a['b.c']"), true);
      assert.equal(unset(target, 'a["b[0]"]'), true);
      assert.equal(unset(target, "a['b\\'c']"), true);
      assert.deepEqual({ a: { d: 4 }, keep: true }, target);
    });

    test('handles empty path segments', () => {
      const target = {
        '': { a: 1, b: 2 },
        c: { '': { d: 1, e: 2 }, f: { '': 1, g: 2 } },
      };

      assert.equal(unset(target, '.a'), true);
      assert.equal(unset(target, 'c..d'), true);
      assert.equal(unset(target, 'c.f[]'), true);
      assert.deepEqual({ '': { b: 2 }, c: { '': { e: 2 }, f: { g: 2 } } }, target);
    });

    test('treats keys without deep-path syntax as a single key', () => {
      const target = { 'a-b': 1, 'a b': 2, 'a:b': 3, keep: true };

      assert.equal(unset(target, 'a-b'), true);
      assert.equal(unset(target, 'a b'), true);
      assert.equal(unset(target, 'a:b'), true);
      assert.deepEqual({ keep: true }, target);
    });

    test('treats non-index bracket keys as object keys', () => {
      const target = { a: { '-1': 1, '1.5': 2, '01': 3, keep: true } };

      assert.equal(unset(target, 'a[-1]'), true);
      assert.equal(unset(target, 'a[1.5]'), true);
      assert.equal(unset(target, 'a[01]'), true);
      assert.deepEqual({ a: { keep: true } }, target);
    });

    test('prefers an existing own key over parsing it as a deep path', () => {
      const target = { 'a.b': 1, a: { b: 2 } };

      assert.equal(unset(target, 'a.b'), true);
      assert.deepEqual({ a: { b: 2 } }, target);
    });
  });

  describe('prototype pollution', () => {
    test('ignores forbidden keys and does not delete prototype properties', () => {
      const protoKey = 'unsetTestProp';

      Object.defineProperty(Object.prototype, protoKey, {
        value: 'built-in-like',
        configurable: true,
        enumerable: false,
      });

      try {
        const target = { a: 1 };

        assert.equal(unset(target, `__proto__.${protoKey}`), false);
        assert.equal(unset(target, `constructor.prototype.${protoKey}`), false);
        assert.equal(unset(target, `prototype.${protoKey}`), false);
        assert.equal(unset(target, `['__proto__'].${protoKey}`), false);
        assert.equal(unset(target, `a.__proto__.${protoKey}`), false);

        assert.equal(protoKey in Object.prototype, true);
        assert.deepEqual({ a: 1 }, target);
      } finally {
        Reflect.deleteProperty(Object.prototype, protoKey);
      }
    });
  });
});
