import { type Context, createContext } from 'react';
import type { ParamDefinition } from '#types/dto';

export interface ParamPoolContextValue {
  registerParam: (param: ParamDefinition) => VoidFunction;
}

export const ParamPoolContext: Context<ParamPoolContextValue> =
  createContext<ParamPoolContextValue>({
    registerParam: () => () => {},
  });
