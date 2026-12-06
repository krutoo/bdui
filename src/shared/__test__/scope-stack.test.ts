import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ScopeStack } from '../expression.ts';

describe('ScopeStack', () => {
  test('resolves own properties of source objects', () => {
    const scope = ScopeStack.fromObjects({ name: 'Jessie', nested: { value: 1 } });
    const notFound = Symbol('not-found');

    assert.equal('Jessie', scope.resolve('name', notFound));
    assert.deepEqual({ value: 1 }, scope.resolve('nested', notFound));
  });

  test('does not resolve inherited properties', () => {
    const scope = ScopeStack.fromObjects({});
    const notFound = Symbol('not-found');

    assert.equal(notFound, scope.resolve('toString', notFound));
    assert.equal(notFound, scope.resolve('constructor', notFound));
    assert.equal(notFound, scope.resolve('__proto__', notFound));
  });

  test('distinguishes undefined value from a missing identifier', () => {
    const scope = ScopeStack.fromObjects({ present: undefined });
    const notFound = Symbol('not-found');

    assert.equal(undefined, scope.resolve('present', notFound));
    assert.equal(notFound, scope.resolve('missing', notFound));
  });

  test('returns the provided sentinel when identifier is missing', () => {
    const scope = ScopeStack.fromObjects({});
    const notFound = { reason: 'not-found' };

    assert.equal(notFound, scope.resolve('missing', notFound));
  });

  test('combine gives priority to earlier scopes', () => {
    const scope = ScopeStack.combine(
      ScopeStack.fromObjects({ value: 'first' }),
      ScopeStack.fromObjects({ value: 'second', other: 'second-only' }),
    );
    const notFound = Symbol('not-found');

    assert.equal('first', scope.resolve('value', notFound));
    assert.equal('second-only', scope.resolve('other', notFound));
  });

  test('resolves through nested combined scopes', () => {
    const scope = ScopeStack.combine(
      ScopeStack.fromObjects({ $index: 1, $item: 'inner' }),
      ScopeStack.fromObjects({ $index: 0, $item: 'outer', extra: true }),
    );
    const notFound = Symbol('not-found');

    assert.equal('inner', scope.resolve('$item', notFound));
    assert.equal(1, scope.resolve('$index', notFound));
    assert.equal(true, scope.resolve('extra', notFound));
  });
});
