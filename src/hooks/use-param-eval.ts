import { useStableCallback } from '@krutoo/utils/react';
import type { EvaluatableParamDefinition, EvaluatedParamFields } from '../context/param.ts';
import { isExpressionNotation, useEvaluate } from './use-evaluate.ts';

export type EvaluatedParam<T extends EvaluatableParamDefinition> = Omit<
  T,
  'key' | 'value' | 'evaluate'
> &
  EvaluatedParamFields;

export interface ParamEvaluator {
  <T extends EvaluatableParamDefinition>(param: T): EvaluatedParam<T>;
}

/**
 * Returns map-function for params that evaluates expressions in value fields.
 * @returns Function to map param.
 */
export function useParamEval(): ParamEvaluator {
  const evaluate = useEvaluate();

  return useStableCallback(<T extends EvaluatableParamDefinition>(param: T): EvaluatedParam<T> => {
    const { evaluate: evaluateParam, ...rest } = param;

    const fields = evaluateParam?.() ?? {
      key: isExpressionNotation(param.key) ? String(evaluate(param.key)) : param.key,
      value: isExpressionNotation(param.value) ? String(evaluate(param.value)) : param.value,
    };

    return { ...rest, ...fields } as EvaluatedParam<T>;
  }) as ParamEvaluator;
}
