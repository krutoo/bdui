import { type Context, createContext } from 'react';
import type { ParamDefinition } from '#types/dto';

export type EvaluatedParamFields = Pick<ParamDefinition, 'key' | 'value'>;

export interface EvaluatableParamDefinition extends ParamDefinition {
  evaluate?: () => EvaluatedParamFields;
}

export interface ParamPoolContextValue {
  registerParam: (param: EvaluatableParamDefinition) => VoidFunction;
}

export const ParamPoolContext: Context<ParamPoolContextValue> =
  createContext<ParamPoolContextValue>({
    registerParam: () => () => {},
  });
