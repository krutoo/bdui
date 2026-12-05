import { type FC, createElement, useContext, useMemo, useSyncExternalStore } from 'react';
import { useShallowMemo } from '@krutoo/utils/react';
import { BehaviorContext } from '../../context/behavior.ts';
import { isExpressionNotation, useEvaluate } from '../../hooks/use-evaluate.ts';
import type { ExpressionInterceptorProps, UnknownProps } from './types.ts';

/**
 * Automatically replaces all expressions in props to its evaluation results.
 * @param props Props.
 * @returns `ReactNode`.
 * @internal
 */
export const ExpressionInterceptor: FC<ExpressionInterceptorProps> = ({
  component: Component,
  props,
}) => {
  const { events } = useContext(BehaviorContext);
  const evaluate = useEvaluate();
  const stableProps = useShallowMemo(props);

  const { subscribe, getSnapshot } = useMemo(() => {
    const expressions = Object.entries(stableProps).filter((entry): entry is [string, string] => {
      return isExpressionNotation(entry[1]);
    });

    const resolveProps = (): UnknownProps => {
      const resolved: UnknownProps = { ...stableProps };

      for (const [key, expr] of expressions) {
        try {
          resolved[key] = evaluate(expr);
        } catch {
          // referenced element may not have registered yet
          resolved[key] = undefined;
        }
      }

      return resolved;
    };

    let snapshot: UnknownProps = resolveProps();

    return {
      getSnapshot(): UnknownProps {
        return snapshot;
      },
      subscribe(callback: VoidFunction): VoidFunction {
        const sync = () => {
          const next = resolveProps();

          for (const [key] of expressions) {
            if (!Object.is(next[key], snapshot[key])) {
              snapshot = next;

              callback();

              return;
            }
          }
        };

        const unsubscribeRegistry = events.registryChanged.subscribe(sync);
        const unsubscribeState = events.anyStateChanged.subscribe(sync);

        return () => {
          unsubscribeRegistry();
          unsubscribeState();
        };
      },
    };
  }, [stableProps, evaluate, events]);

  const resultProps = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  return createElement(Component, resultProps);
};

ExpressionInterceptor.displayName = 'ExpressionInterceptor';
