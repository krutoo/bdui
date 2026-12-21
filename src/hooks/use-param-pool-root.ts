import { useMemo } from 'react';
import { useShallowMemo } from '@krutoo/utils/react';
import type { ParamDefinition } from '#types/dto';
import type { ParamPoolContextValue } from '../context/param.ts';

export interface UseParamPoolRootReturn {
  items: Set<ParamDefinition>;
  context: ParamPoolContextValue;
}

/**
 * Creates pool and context value to use in components that collects params from children.
 * @returns Pool and context.
 */
export function useParamPoolRoot(): UseParamPoolRootReturn {
  const items = useMemo(() => new Set<ParamDefinition>(), []);

  const context = useMemo<ParamPoolContextValue>(() => {
    return {
      registerParam(param) {
        items.add(param);

        return () => items.delete(param);
      },
    };
  }, [items]);

  return useShallowMemo({ items, context });
}
