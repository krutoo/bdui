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

  // @todo не создавать в каждом хука а поднять на уровень провайдера
  const builtinContext = useMemo<Record<string, unknown>>(() => {
    const getState = <S = unknown>(targetId: string): S | undefined => {
      return elements.get(targetId)?.store?.get() as S | undefined;
    };

    return {
      // collections:
      firstOf(value: string | unknown[]) {
        return value?.[0];
      },

      lastOf(value: string | unknown[]) {
        return value?.[value.length - 1];
      },

      concat: (...rest: unknown[]) => {
        return rest.join('');
      },

      // state:
      stateOf: (targetId: string) => {
        return getState(targetId);
      },

      valueOf: (targetId: string) => {
        return getState<{ value?: string }>(targetId)?.value;
      },

      dataOf: (targetId: string) => {
        return getState<{ data: unknown }>(targetId)?.data;
      },

      statusOf: (targetId: string) => {
        return getState<{ status?: unknown }>(targetId)?.status;
      },

      // status:
      isPending: (targetId: string) => {
        return getState<{ status?: unknown }>(targetId)?.status === 'pending';
      },

      isSuccessful: (targetId: string) => {
        return getState<{ status?: unknown }>(targetId)?.status === 'success';
      },

      isFailed: (targetId: string) => {
        return getState<{ status?: unknown }>(targetId)?.status === 'failure';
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
