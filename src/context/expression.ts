import { type Context, createContext } from 'react';
import type { EvaluateScope } from '#shared/expression';

export interface ExpressionContextValue {
  scope: EvaluateScope;
}

export const ExpressionContext: Context<ExpressionContextValue> =
  createContext<ExpressionContextValue>({
    scope: {
      resolve(identifier, notFound) {
        return notFound;
      },
    },
  });

ExpressionContext.displayName = 'ExpressionContext';
