import { useCallback, useContext, useMemo } from 'react';
import { createContextFromObjects, evaluate } from '#shared/expression';
import { BehaviorContext } from '../context/behavior.ts';
import { ExpressionContext } from '../context/expression.ts';

export interface UseEvaluateReturn {
  (expression: string, options?: { extraContext: Record<string, unknown> }): unknown;
}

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
  const { elements } = useContext(BehaviorContext);
  const { extraContext } = useContext(ExpressionContext);

  const builtinContext = useMemo<Record<string, unknown>>(() => {
    const getState = <S = unknown>(targetId: string): S | undefined => {
      return elements.get(targetId)?.store?.get() as S | undefined;
    };

    return {
      // state:
      stateOf: (targetId: string) => {
        return getState(targetId);
      },

      valueOf: (targetId: string) => {
        return String(getState<{ value: string }>(targetId)?.value ?? '');
      },

      dataOf: (targetId: string) => {
        return getState<{ data: unknown }>(targetId)?.data;
      },

      statusOf: (targetId: string) => {
        return String(getState<{ status: unknown }>(targetId)?.status);
      },

      // std:
      concat: (...rest: unknown[]): string => {
        return rest.join('');
      },

      lastOf(value: string | unknown[]): unknown {
        return value[value.length - 1];
      },
    };
  }, [elements]);

  // IMPORTANT: cannot use useStableCallback here because function must change when extraContext change
  return useCallback<UseEvaluateReturn>(
    (expression, options): unknown => {
      const cleanExpression = expression.replace(/^{{(.+)}}$/, '$1');

      const result = evaluate(cleanExpression, {
        context: createContextFromObjects(builtinContext, extraContext, options?.extraContext),
      });

      return result;
    },
    [builtinContext, extraContext],
  );
}
