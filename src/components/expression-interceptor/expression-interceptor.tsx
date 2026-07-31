import {
  type ComponentType,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { BehaviorContext } from '../../context/behavior.ts';
import { isExpressionNotation, useEvaluate } from '../../hooks/use-evaluate.ts';
import { useShallowEqual } from '../../hooks/use-shallow-equal.ts';
import type { ExpressionInterceptorComponent, ExpressionInterceptorProps } from './types.ts';

interface UnknownProps extends Record<string, unknown> {}

interface State {
  actual?: boolean;
  computed: null | UnknownProps;
}

const initialState: State = {
  actual: false,
  computed: null,
};

/**
 * Automatically replaces all expressions in props to its evaluation results.
 * @param props Props.
 * @returns `ReactNode`.
 * @internal
 */
export const ExpressionInterceptor: ExpressionInterceptorComponent = <
  T extends ComponentType<object>,
>({
  component: Component,
  props: rawProps,
}: ExpressionInterceptorProps<T>): ReactNode => {
  const { events } = useContext(BehaviorContext);
  const evaluate = useEvaluate();

  const stableProps = useShallowEqual(rawProps);
  const [state, setState] = useState<State>(initialState);

  const expressionKeys = useMemo(() => {
    return Object.keys(stableProps).filter(key =>
      isExpressionNotation((stableProps as UnknownProps)[key]),
    );
  }, [stableProps]);

  const evaluateProps = useCallback(() => {
    const result: Record<string, unknown> = {};

    expressionKeys.forEach(propKey => {
      result[propKey] = evaluate((stableProps as UnknownProps)[propKey] as string);
    });

    setState({
      actual: true,
      computed: result,
    });
  }, [stableProps, evaluate, expressionKeys]);

  useEffect(() => {
    return events.anyStateChanged.subscribe(() => {
      setState(prev => ({
        ...prev,
        actual: false,
      }));
    });
  }, [events, evaluateProps]);

  useEffect(() => {
    setState(prev => ({
      ...prev,
      actual: false,
    }));
  }, [stableProps]);

  useEffect(() => {
    if (!state.actual) {
      evaluateProps();
    }
  }, [state.actual, evaluateProps]);

  if (!state.computed) {
    return null;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return <Component {...stableProps} {...(state.computed as any)} />;
};

ExpressionInterceptor.displayName = 'ExpressionInterceptor';
