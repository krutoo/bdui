import { useContext, useEffect, useMemo, useState } from 'react';
import { isShallowEqual } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import { ScopeStack } from '#shared/expression';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext, type CommandSequenceContextValue } from '../../context/command.ts';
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
  const parentSequence = useContext(CommandSequenceContext);
  const evaluate = useEvaluate();

  const defineCollection = useStableCallback((): unknown[] | null => {
    if (!expression) {
      return null;
    }

    try {
      const next = evaluate(expression);

      if (!Array.isArray(next)) {
        return null;
      }

      return next;
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);

      return null;
    }
  });

  const [collection, setCollection] = useState<unknown[] | null>(defineCollection);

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

  const sequence = useMemo<CommandSequenceContextValue | null>(() => {
    if (!parentSequence.defined) {
      return null;
    }

    return {
      defined: true,
      registerCommand(command) {
        return parentSequence.registerCommand({
          async run(ctx) {
            const actual = defineCollection();

            if (actual) {
              for (const [index, item] of actual.entries()) {
                const itemScope = ScopeStack.combine(
                  ScopeStack.fromObjects({
                    [indexVarname]: index,
                    [itemVarname]: item,
                  }),
                  scope,
                );

                // @todo как передавать в run scope? и как команда его обработает?
                void itemScope;

                await command.run(ctx);
              }
            }
          },
        });
      },
    };
  }, [parentSequence, defineCollection, scope, indexVarname, itemVarname]);

  useEffect(() => {
    const sync = () => {
      const next = defineCollection();

      setCollection(prev => (isShallowEqual(prev, next) ? prev : next));
    };

    sync();

    return events.anyStateChanged.subscribe(sync);
  }, [events, expression, defineCollection]);

  if (sequence) {
    return <CommandSequenceContext value={sequence}>{children}</CommandSequenceContext>;
  }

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
