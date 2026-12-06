import { useCallback, useContext } from 'react';
import { type EvaluateScope, evaluate } from '#shared/expression';
import { ExpressionContext } from '../context/expression.ts';

export interface UseEvaluateReturn {
  /**
   * Evaluates expression.
   * @param expression Expression.
   * @param options.scope Scope that replaces the ambient `ExpressionContext` scope entirely.
   */
  (expression: string, options?: { scope: EvaluateScope }): unknown;
}

const CLEAN_EXPR_REGEX = /^{{(.+)}}$/;

/**
 * Checks that value is in expression notation like `{{...}}`.
 * @param value Value.
 * @returns True if value is string in expression notation, false otherwise.
 */
export function isExpressionNotation(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('{{') && value.endsWith('}}');
}

/**
 * Returns evaluate function.
 * @returns Evaluate function.
 */
export function useEvaluate(): UseEvaluateReturn {
  const { scope } = useContext(ExpressionContext);

  // IMPORTANT: cannot use `useStableCallback` here because function must change when `scope` change
  return useCallback<UseEvaluateReturn>(
    (expression, options) => {
      const cleanExpression = expression.replace(CLEAN_EXPR_REGEX, '$1');

      return evaluate(cleanExpression, {
        scope: options?.scope ?? scope,
      });
    },
    [scope],
  );
}
