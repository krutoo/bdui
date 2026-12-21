import { useContext, useEffect } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext } from '../../context/command.ts';
import { ParamPoolContext } from '../../context/param.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import { fill } from '../../utils/param.ts';
import type { StateInsertionProps } from './types.ts';

/**
 * Defines state insertion command.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const StateInsertion: CoreComponent<'State.Insertion', StateInsertionProps> = ({
  id,
  target,
  value,
  children,
}) => {
  const { elements } = useContext(BehaviorContext);
  const { registerCommand } = useContext(CommandSequenceContext);
  const evaluateParam = useParamEval();

  const paramPool = useParamPoolRoot();

  const run = useStableCallback(() => {
    if (!target) {
      return;
    }

    const element = elements.get(target);

    if (element?.type !== 'State' || !element?.store) {
      return;
    }

    const params = [...paramPool.items, ...(value ?? [])];

    if (params.length === 0) {
      return;
    }

    // @todo вынести structuredClone в зависимости
    // @todo UPD вынести в зависимости механизм немутабельного обновления aka `patch(obj, (draft) => { draft.foo = 123 })` (как в immer)
    element.store.set(fill(structuredClone(element.store.get()), params.map(evaluateParam)));
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'State.Insertion',
      commands: {
        run,
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, target, value, elements, run]);

  useEffect(() => {
    return registerCommand({ run });
  }, [registerCommand, run]);

  return <ParamPoolContext value={paramPool.context}>{children}</ParamPoolContext>;
};

StateInsertion.displayName = 'State.Insertion';
