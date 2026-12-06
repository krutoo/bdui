import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { type ReactNode } from 'react';
import { render } from '@testing-library/react';
import { type EvaluateScope, ScopeStack } from '#shared/expression';
import { ExpressionContext } from '../../context/expression.ts';
import { useEvaluate } from '../use-evaluate.ts';

interface ProbeProps {
  expression: string;
  scope?: EvaluateScope;
}

function Probe({ expression, scope }: ProbeProps): ReactNode {
  const evaluate = useEvaluate();

  let output: string;

  try {
    output = String(evaluate(expression, scope ? { scope } : undefined));
  } catch (error) {
    output = `error: ${(error as Error).message}`;
  }

  return <span data-marker='result'>{output}</span>;
}

describe('useEvaluate', () => {
  test('evaluates expression in the ambient scope and strips notation braces', () => {
    const scope = ScopeStack.fromObjects({ greetings: 'hello' });

    const { getByTestId } = render(
      <ExpressionContext value={{ scope }}>
        <Probe expression='{{ greetings + " world" }}' />
      </ExpressionContext>,
    );

    assert.equal('hello world', getByTestId('result').textContent);
  });

  test('evaluates functions from the ambient scope', () => {
    const scope = ScopeStack.fromObjects({ double: (value: number) => value * 2 });

    const { getByTestId } = render(
      <ExpressionContext value={{ scope }}>
        <Probe expression='{{ double(21) }}' />
      </ExpressionContext>,
    );

    assert.equal('42', getByTestId('result').textContent);
  });

  test('uses explicit scope instead of the ambient one', () => {
    const ambient = ScopeStack.fromObjects({ fromAmbient: 'ambient' });
    const explicit = ScopeStack.fromObjects({ fromExplicit: 'explicit' });

    const { getByTestId } = render(
      <ExpressionContext value={{ scope: ambient }}>
        <Probe expression='{{ fromExplicit }}' scope={explicit} />
      </ExpressionContext>,
    );

    assert.equal('explicit', getByTestId('result').textContent);
  });

  test('explicit scope replaces the ambient scope entirely', () => {
    const ambient = ScopeStack.fromObjects({ fromAmbient: 'ambient' });
    const explicit = ScopeStack.fromObjects({ fromExplicit: 'explicit' });

    const { getByTestId } = render(
      <ExpressionContext value={{ scope: ambient }}>
        <Probe expression='{{ fromAmbient }}' scope={explicit} />
      </ExpressionContext>,
    );

    assert.equal(
      'error: Variable "fromAmbient" is not defined',
      getByTestId('result').textContent,
    );
  });

  test('explicit scope can be combined with the ambient scope explicitly', () => {
    const ambient = ScopeStack.fromObjects({ base: 'B' });
    const explicit = ScopeStack.combine(ScopeStack.fromObjects({ local: 'L' }), ambient);

    const { getByTestId } = render(
      <ExpressionContext value={{ scope: ambient }}>
        <Probe expression='{{ local + base }}' scope={explicit} />
      </ExpressionContext>,
    );

    assert.equal('LB', getByTestId('result').textContent);
  });
});
