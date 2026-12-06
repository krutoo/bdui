import { useContext, useEffect, useMemo, useState } from 'react';
import { isShallowEqual } from '@krutoo/utils';
import { ScopeStack } from '#shared/expression';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { ExpressionContext } from '../../context/expression.ts';
import { useEvaluate } from '../../hooks/use-evaluate.ts';
import type { EachProps } from './types.ts';

/**
 * Renders children for each item of iterable collection from `of` expression.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Each: CoreComponent<'Each', EachProps> = ({
  of: expression,
  as: itemVarname = '$item',
  indexAs: indexVarname = '$index',
  keyBy = indexVarname,
  children,
}) => {
  const { events } = useContext(BehaviorContext);
  const { scope } = useContext(ExpressionContext);
  const evaluate = useEvaluate();

  const [collection, setCollection] = useState<unknown[] | null>(null);

  const items = useMemo(() => {
    return collection?.map((item, index) => ({
      scope: ScopeStack.combine(
        ScopeStack.fromObjects({
          [indexVarname]: index,
          [itemVarname]: item,
        }),
        scope,
      ),
    }));
  }, [collection, scope, indexVarname, itemVarname]);

  useEffect(() => {
    if (!expression) {
      return;
    }

    const sync = () => {
      try {
        const next = evaluate(expression);

        if (Array.isArray(next)) {
          setCollection(prev => (isShallowEqual(prev, next) ? prev : next));
        }
      } catch (error) {
        // eslint-disable-next-line no-console
        console.error(error);
      }
    };

    sync();

    return events.anyStateChanged.subscribe(sync);
  }, [events, expression, evaluate]);

  return items?.map((context, index) => {
    const key = keyBy ? (evaluate(keyBy, context) as string) : index;

    return (
      <ExpressionContext key={key} value={context}>
        {children}
      </ExpressionContext>
    );
  });
};

Each.displayName = 'Each';
Each.skipExpressionIntercept = true;
