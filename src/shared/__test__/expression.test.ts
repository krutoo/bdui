import assert from 'node:assert/strict';
import { describe, mock, test } from 'node:test';
import { ScopeStack, evaluate } from '../expression.ts';

type EvaluateCase = [expression: string, expected: unknown];

type ThrowCase = [expression: string, error: Error];

describe('evaluate', () => {
  describe('logical operators', () => {
    const cases: EvaluateCase[] = [
      ['true && false', false],
      ['false || true', true],
      ['!false', true],
      ['!!true', true],
      ['0 || "fallback"', 'fallback'],
      ['true && "value"', 'value'],
      ['true && false || true', true],
      ['true || false && false', true],
      ['(false || true) && false', false],
      ['!(true && false)', true],
      ['2 + 3 == 5 && 4 > 3', true],
    ];

    for (const [expression, expected] of cases) {
      test(`evaluates "${expression}"`, () => {
        assert.equal(expected, evaluate(expression));
      });
    }

    const skipRightCases: EvaluateCase[] = [
      ['false && right()', false],
      ['true || right()', true],
    ];

    for (const [expression, expected] of skipRightCases) {
      test(`skips the right operand in "${expression}"`, () => {
        const right = mock.fn();
        const context = ScopeStack.fromObjects({ right });

        assert.equal(expected, evaluate(expression, { scope: context }));
        assert.equal(0, right.mock.callCount());
      });
    }

    test('continues after a short-circuited operand', () => {
      assert.equal(true, evaluate('false && true || true'));
    });
  });

  describe('arithmetic and comparisons', () => {
    const cases: EvaluateCase[] = [
      ['2 + 3 * 4', 14],
      ['(2 + 3) * 4', 20],
      ['10 - 6 / 2', 7],
      ['10 - 3 - 2', 5],
      ['12 / 3 / 2', 2],
      ['1.5 + 0.25', 1.75],
      ['2 == 2', true],
      ['2 == "2"', false],
      ['2 != 3', true],
      ['3 > 2', true],
      ['2 < 3', true],
      ['3 >= 3', true],
      ['3 <= 3', true],
    ];

    for (const [expression, expected] of cases) {
      test(`evaluates "${expression}"`, () => {
        assert.equal(expected, evaluate(expression));
      });
    }
  });

  describe('context', () => {
    test('reads nested properties from a variable', () => {
      const context = ScopeStack.fromObjects({
        user: {
          profile: {
            name: 'Jessie',
          },
        },
      });

      assert.equal('Jessie', evaluate('user.profile.name', { scope: context }));
    });

    test('evaluates function arguments and reads a property of the result', () => {
      const lookup = mock.fn(() => ({ found: true }));
      const context = ScopeStack.fromObjects({ lookup });

      assert.equal(true, evaluate('lookup("segments", 1 + 2).found', { scope: context }));
      assert.deepEqual(['segments', 3], lookup.mock.calls[0]?.arguments);
    });

    const throwCases: ThrowCase[] = [
      ['unknownVariable', new Error('Variable "unknownVariable" is not defined')],
      ['unknownFunction()', new Error('Function "unknownFunction" is not defined')],
    ];

    for (const [expression, error] of throwCases) {
      test(`rejects ${expression}`, () => {
        assert.throws(() => evaluate(expression), error);
      });
    }

    test('handles complex expressions', () => {
      const expr = 'dataOf("query").pages[dataOf("query").currentPage].items';

      const elements: Record<string, { data: unknown }> = {
        query: {
          data: {
            currentPage: 0,
            pages: [
              {
                items: [1, 2, 3],
              },
            ],
          },
        },
      };

      const ctx = {
        dataOf(id: string) {
          return elements[id]?.data;
        },
      };

      assert.deepEqual(
        [1, 2, 3],
        evaluate(expr, {
          scope: ScopeStack.fromObjects(ctx),
        }),
      );
    });
  });

  test('evaluates null as a literal without context', () => {
    assert.equal(null, evaluate('null'));
  });

  test('returns null for the cursor before the first page is loaded', () => {
    const context = ScopeStack.fromObjects({
      dataOf: () => ({ pages: [], currentPage: 0 }),
    });

    assert.equal(
      null,
      evaluate('dataOf("list_query").pages[dataOf("list_query").currentPage]?.nextCursor || null', {
        scope: context,
      }),
    );
  });

  describe('optional chaining', () => {
    const context = ScopeStack.fromObjects({
      page: { items: [{ slug: 'segment' }], count: 0 },
      empty: undefined,
      missing: null,
      loadPage: () => undefined,
    });

    const cases: EvaluateCase[] = [
      ['page?.items?.[0].slug', 'segment'],
      ['page?.["count"]', 0],
      ['missing?.items[0].slug', undefined],
      ['empty?.items', undefined],
      ['loadPage()?.nextCursor || "first"', 'first'],
      ['"".length', 0],
      ['0?.missing', undefined],
    ];

    for (const [expression, expected] of cases) {
      test(`evaluates "${expression}"`, () => {
        assert.equal(expected, evaluate(expression, { scope: context }));
      });
    }

    const skipComputedExprs: string[] = [
      //
      'missing?.[key()]',
      'missing?.items[key()].slug',
    ];

    for (const expression of skipComputedExprs) {
      test(`skips computed key in "${expression}"`, () => {
        const key = mock.fn();
        const ctx = ScopeStack.fromObjects({ missing: null, key });

        assert.equal(undefined, evaluate(expression, { scope: ctx }));
        assert.equal(0, key.mock.callCount());
      });
    }

    const throwExprs: string[] = [
      //
      '(missing?.items).length',
      'page?.unknown.length',
    ];

    for (const expression of throwExprs) {
      test(`throws on ordinary access in "${expression}"`, () => {
        assert.throws(
          () => evaluate(expression, { scope: context }),
          'Cannot read property "length"',
        );
      });
    }

    test('checks the syntax of a skipped key', () => {
      assert.throws(
        () => evaluate('missing?.[key()', { scope: context }),
        new Error('Expected closing bracket "]"'),
      );
    });
  });

  describe('bracket access', () => {
    const context = ScopeStack.fromObjects({
      pages: [{ items: [10, 20, 30] }],
      key: 'items',
      offsets: [1],
      missing: null,
    });

    const cases: EvaluateCase[] = [
      ['pages[0]["items"][1]', 20],
      ['pages[0][key][offsets[0] + 1]', 30],
      ['pages[0].items[0] + pages[0].items[1]', 30],
      ['pages[0].items[99]', undefined],
    ];

    for (const [expression, expected] of cases) {
      test(`evaluates "${expression}"`, () => {
        assert.equal(expected, evaluate(expression, { scope: context }));
      });
    }

    const throwCases: ThrowCase[] = [
      ['pages[0', new Error('Expected closing bracket "]"')],
      ['pages[]', new Error('Unexpected token: ]')],
      ['pages[true]', new Error('Property key must be a string or a number')],
      ['missing[key]', new Error('Cannot read property "items" of null/undefined')],
    ];

    for (const [expression, error] of throwCases) {
      test(`rejects "${expression}"`, () => {
        assert.throws(() => evaluate(expression, { scope: context }), error);
      });
    }
  });
});
