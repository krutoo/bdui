import { useCallback, useContext } from 'react';
import { evaluate } from '#shared/expression';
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

  // IMPORTANT: cannot use useStableCallback here because function must change when extraContext change
  return useCallback<UseEvaluateReturn>(
    (expression, options): unknown => {
      const cleanExpression = expression.replace(/^{{(.+)}}$/, '$1');

      const getState = <S = unknown>(targetId: string): S | undefined => {
        return elements.get(targetId)?.store?.get() as S | undefined;
      };

      const builtinContext: Record<string, unknown> = {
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

      const result = evaluate(cleanExpression, {
        context: {
          has(identifier) {
            return (
              identifier in builtinContext ||
              (!!extraContext && identifier in extraContext) ||
              (!!options?.extraContext && identifier in options.extraContext)
            );
          },
          get(identifier) {
            return (
              builtinContext[identifier] ??
              extraContext?.[identifier] ??
              options?.extraContext?.[identifier]
            );
          },
        },
      });

      return result;
    },
    [elements, extraContext],
  );
}
