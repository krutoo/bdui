import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { fill } from '../param.ts';

describe('fill', () => {
  test('works correctly with no initial value', () => {
    assert.deepEqual(
      //
      'hello',
      fill(undefined, [{ value: 'hello' }]),
    );

    assert.deepEqual(
      //
      { user: { age: 24 } },
      fill(undefined, [{ key: 'user.age', value: '24', type: 'int' }]),
    );

    assert.deepEqual(
      //
      { foo: 123, bar: { baz: 234.456 } },
      fill(undefined, [
        {
          key: 'foo',
          value: '123',
          type: 'int',
        },
        {
          key: 'bar.baz',
          value: '234.456',
          type: 'float',
        },
      ]),
    );
  });

  test('work correctly with initial value', () => {
    const input = {
      user: {
        name: 'Jason',
      },
      meta: {
        hash: 'foobar',
      },
    };

    const expected = {
      user: {
        name: 'Jason',
        age: 32,
      },
      meta: {
        hash: 'baz',
      },
    };

    const result = fill(input, [
      {
        key: 'user.age',
        value: '32',
        type: 'int',
      },
      {
        key: 'meta.hash',
        value: 'baz',
      },
    ]);

    assert.equal(input, result);
    assert.deepEqual(expected, result);
  });
});
