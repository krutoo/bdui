import { useContext, useEffect } from 'react';
import { wait } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import type { AbortableContext } from '#types/abort';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext } from '../../context/command.ts';
import type { WaitProps } from './types.ts';

export const Wait: CoreComponent<'Wait', WaitProps> = ({ id, timeout }) => {
  const { elements } = useContext(BehaviorContext);
  const { registerCommand } = useContext(CommandSequenceContext);

  const run = useStableCallback(async (ctx?: AbortableContext) => {
    if (!timeout) {
      return;
    }

    const ms = parseInt(timeout, 10);

    if (!Number.isFinite(ms)) {
      return;
    }

    await wait(ms, { signal: ctx?.signal });
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Wait',
      id,
      commands: {
        run,
      },
    });
  }, [id, elements, run]);

  useEffect(() => {
    return registerCommand({ run });
  }, [registerCommand, run]);

  return null;
};

Wait.displayName = 'Wait';
