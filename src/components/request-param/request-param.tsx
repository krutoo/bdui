import { useContext, useEffect } from 'react';
import { useLatestRef } from '@krutoo/utils/react';
import type { CoreComponent } from '#types/core';
import type { RequestParamDefinition } from '#types/http';
import { type EvaluatableParamDefinition, ParamPoolContext } from '../../context/param.ts';
import { isExpressionNotation } from '../../hooks/use-evaluate.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import type { RequestParamProps } from './types.ts';

export const RequestParam: CoreComponent<'RequestParam', RequestParamProps> = ({
  in: inProp,
  path,
  type,
  value,
}) => {
  const { registerParam } = useContext(ParamPoolContext);
  const evaluate = useParamEval();
  const evaluateRef = useLatestRef(evaluate);

  useEffect(() => {
    if (typeof value === 'undefined') {
      return;
    }

    const param: EvaluatableParamDefinition & RequestParamDefinition = {
      in: inProp ?? 'query',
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
  }, [registerParam, path, type, value, inProp, evaluateRef]);

  return null;
};

RequestParam.displayName = 'RequestParam';
RequestParam.skipExpressionIntercept = true;
