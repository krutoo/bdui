import { useContext, useEffect } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import { unset } from '#shared/unset';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext } from '../../context/command.ts';
import type { StateRemovalProps } from './types.ts';

/**
 * Defines state removal command.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const StateRemoval: CoreComponent<'State.Removal', StateRemovalProps> = ({
  id,
  target,
  from,
}) => {
  const { elements } = useContext(BehaviorContext);
  const { registerCommand } = useContext(CommandSequenceContext);

  const run = useStableCallback(() => {
    if (!target || !from) {
      return;
    }

    const element = elements.get(target);

    if (!element?.store) {
      return;
    }

    // @todo вынести structuredClone в зависимости
    // @todo UPD вынести в зависимости механизм немутабельного обновления aka `patch(obj, (draft) => { draft.foo = 123 })` (как в immer)
    element.store.set(unset(structuredClone(element.store.get()), from));
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      id,
      type: 'State.Removal',
      commands: {
        run,
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, target, from, elements, run]);

  useEffect(() => {
    return registerCommand({ run });
  }, [registerCommand, run]);

  return null;
};

StateRemoval.displayName = 'State.Removal';
