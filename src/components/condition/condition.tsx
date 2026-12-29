import { useContext, useEffect, useMemo, useState } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext, type CommandSequenceContextValue } from '../../context/command.ts';
import { useEvaluate } from '../../hooks/use-evaluate.ts';
import type { ConditionProps } from './types.ts';

/**
 * Renders own children only if expression in `if` prop is truthy.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Condition: CoreComponent<'Condition', ConditionProps> = ({
  if: expression = '',
  children,
}) => {
  const { events } = useContext(BehaviorContext);
  const [shown, setShown] = useState(false);
  const parentSequence = useContext(CommandSequenceContext);
  const evaluate = useEvaluate();

  const sync = useStableCallback(() => {
    try {
      setShown(Boolean(evaluate(expression)));
    } catch (error) {
      // eslint-disable-next-line no-console
      console.error(error);
    }
  });

  const sequence = useMemo<CommandSequenceContextValue | null>(() => {
    if (!parentSequence.defined) {
      return null;
    }

    return {
      defined: true,
      registerCommand(command) {
        return parentSequence.registerCommand({
          run(ctx) {
            if (evaluate(expression)) {
              return command.run(ctx);
            }
          },
        });
      },
    };
  }, [parentSequence, expression, evaluate]);

  useEffect(() => {
    sync();

    return events.anyStateChanged.subscribe(sync);
  }, [events, sync]);

  if (sequence) {
    return <CommandSequenceContext value={sequence}>{children}</CommandSequenceContext>;
  }

  if (!shown) {
    return null;
  }

  return children;
};

Condition.displayName = 'Condition';
Condition.skipExpressionIntercept = true;
