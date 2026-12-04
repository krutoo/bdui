import type { ComponentType } from 'react';

/** @internal */
export interface UnknownProps extends Record<string, unknown> {}

export interface ExpressionInterceptorProps {
  component: ComponentType;
  props: object;
}
