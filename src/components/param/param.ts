import { useContext, useEffect } from 'react';
import { useLatestRef } from '@krutoo/utils/react';
import type { CoreComponent } from '#types/core';
import { type EvaluatableParamDefinition, ParamPoolContext } from '../../context/param.ts';
import { isExpressionNotation } from '../../hooks/use-evaluate.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import type { ParamProps } from './types.ts';

export const Param: CoreComponent<'Param', ParamProps> = ({ path, type, value }) => {
  const { registerParam } = useContext(ParamPoolContext);
  const evaluate = useParamEval();
  const evaluateRef = useLatestRef(evaluate);

  useEffect(() => {
    if (typeof value === 'undefined') {
      return;
    }

    const param: EvaluatableParamDefinition = {
      key: path,
      type,
      value,
    };

    if (isExpressionNotation(path) || isExpressionNotation(value)) {
      return registerParam({
        ...param,
        evaluate: () => evaluateRef.current(param),
      });
    }

    return registerParam(param);
  }, [registerParam, path, type, value, evaluateRef]);

  return null;
};

Param.displayName = 'Param';
Param.skipExpressionIntercept = true;
