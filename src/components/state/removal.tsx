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
  for: targetId,
  path,
}) => {
  const { elements } = useContext(BehaviorContext);
  const { registerCommand } = useContext(CommandSequenceContext);

  const run = useStableCallback(() => {
    if (!targetId || !path) {
      return;
    }

    const element = elements.get(targetId);

    if (!element?.store) {
      return;
    }

    // @todo вынести structuredClone в зависимости
    // @todo UPD вынести в зависимости механизм немутабельного обновления aka `patch(obj, (draft) => { draft.foo = 123 })` (как в immer)
    const nextState = structuredClone(element.store.get());

    unset(nextState, path, { noArraySpares: true });

    element.store.set(nextState);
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
  }, [id, targetId, path, elements, run]);

  useEffect(() => {
    return registerCommand({ run });
  }, [registerCommand, run]);

  return null;
};

StateRemoval.displayName = 'State.Removal';
