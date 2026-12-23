import { useContext, useEffect } from 'react';
import type { CoreComponent } from '#types/core';
import type { RequestParamDefinition } from '#types/http';
import { ParamPoolContext } from '../../context/param.ts';
import type { RequestParamProps } from './types.ts';

export const RequestParam: CoreComponent<'RequestParam', RequestParamProps> = ({
  in: inProp,
  path,
  type,
  value,
}) => {
  const { registerParam } = useContext(ParamPoolContext);

  useEffect(() => {
    if (typeof value === 'undefined') {
      return;
    }

    const param: RequestParamDefinition = {
      in: inProp ?? 'query',
      key: path,
      type,
      value,
    };

    return registerParam(param);
  }, [registerParam, path, type, value, inProp]);

  return null;
};

RequestParam.displayName = 'RequestParam';
RequestParam.skipExpressionIntercept = true;
