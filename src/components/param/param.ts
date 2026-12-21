import { useContext, useEffect } from 'react';
import type { CoreComponent } from '#types/core';
import { ParamPoolContext } from '../../context/param.ts';
import type { ParamProps } from './types.ts';

export const Param: CoreComponent<'Param', ParamProps> = ({ path, type, value }) => {
  const { registerParam } = useContext(ParamPoolContext);

  useEffect(() => {
    if (typeof value === 'undefined') {
      return;
    }

    return registerParam({
      key: path,
      type,
      value,
    });
  }, [registerParam, path, type, value]);

  return null;
};

Param.displayName = 'Param';
Param.skipExpressionIntercept = true;
