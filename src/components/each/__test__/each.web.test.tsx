import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type ReactNode } from 'react';
import { render } from '@testing-library/react';
import { ScopeStack } from '#shared/expression';
import { ExpressionContext } from '../../../context/expression.ts';
import { useEvaluate } from '../../../hooks/use-evaluate.ts';
import { Each } from '../each.tsx';

interface ProbeProps {
  expression: string;
}

function Probe({ expression }: ProbeProps): ReactNode {
  const evaluate = useEvaluate();

  let output: string;

  try {
    output = String(evaluate(expression));
  } catch (error) {
    output = `error: ${(error as Error).message}`;
  }

  return <span data-marker='probe'>{output}</span>;
}

function renderProbes(element: ReactNode): string[] {
  const { queryAllByTestId } = render(element);

  return queryAllByTestId('probe').map(node => node.textContent ?? '');
}

describe('Each', () => {
  test('renders children for each item with item and index variables', () => {
    const scope = ScopeStack.fromObjects({
      items: [{ id: 1 }, { id: 2 }],
      prefix: 'item',
    });

    const output = renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ items }}'>
          <Probe expression='{{ prefix + $index + ":" + $item.id }}' />
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual(['item0:1', 'item1:2'], output);
  });

  test('supports custom item and index variable names', () => {
    const scope = ScopeStack.fromObjects({
      items: [{ id: 1 }, { id: 2 }],
    });

    const output = renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ items }}' as='entry' indexAs='position'>
          <Probe expression='{{ position + ":" + entry.id }}' />
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual(['0:1', '1:2'], output);
  });

  test('keeps ambient scope available inside items', () => {
    const scope = ScopeStack.fromObjects({
      items: [{ id: 1 }],
      greeting: 'hello',
    });

    const output = renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ items }}'>
          <Probe expression='{{ greeting + " " + $item.id }}' />
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual(['hello 1'], output);
  });

  test('nested Each gives priority to the innermost item and index', () => {
    const scope = ScopeStack.fromObjects({
      groups: [
        { name: 'a', items: [{ id: 1 }, { id: 2 }] },
        { name: 'b', items: [{ id: 3 }] },
      ],
    });

    const output = renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ groups }}' as='group' indexAs='groupIndex'>
          <Each of='{{ group.items }}' as='item' indexAs='itemIndex'>
            <Probe expression='{{ groupIndex + ":" + group.name + ":" + itemIndex + ":" + item.id }}' />
          </Each>
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual(['0:a:0:1', '0:a:1:2', '1:b:0:3'], output);
  });

  test('evaluates keyBy in the scope of each item', () => {
    const calls: unknown[] = [];
    const scope = ScopeStack.fromObjects({
      items: [{ id: 1 }, { id: 2 }],
      register: (id: unknown) => {
        calls.push(id);

        return id;
      },
    });

    renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ items }}' as='entry' keyBy='{{ register(entry.id) }}'>
          <Probe expression='{{ entry.id }}' />
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual([1, 2], calls);
  });

  test('renders nothing when the collection expression is empty', () => {
    const scope = ScopeStack.fromObjects({ items: [] });

    const output = renderProbes(
      <ExpressionContext value={{ scope }}>
        <Each of='{{ items }}'>
          <Probe expression='{{ $item }}' />
        </Each>
      </ExpressionContext>,
    );

    assert.deepEqual([], output);
  });
});
