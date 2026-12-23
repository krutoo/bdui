import type { ReactNode } from 'react';

export interface ConditionProps {
  /** Expression like `{{ true }}`. */
  if?: string;

  /** Will be rendered only when expression is truthy. */
  children?: ReactNode;
}
