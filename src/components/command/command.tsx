import { useContext, useEffect } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import type { AbortableContext } from '#types/abort';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext } from '../../context/command.ts';
import { CommandSequence } from './sequence.tsx';
import type { CommandComponent } from './types.ts';

/**
 * Command component. Renders nothing.
 * "Commands" is way to interact with elements.
 * This component is way to declare some command and add id for it.
 *
 * @param props Props.
 * @returns `ReactNode`.
 *
 * For example if you have Button and Modal components,
 * you can define `open` command for Modal and `click` command for Button.
 * Than you can say that when button clicks, modal should be opened.
 *
 * In markup it can be look like this:
 * ```jsx
 * <>
 *  <Button onClick='openMyModal'>Open</Button>
 *  <Modal id='myModal'>Hello</Modal>
 *  <Command id='openMyModal' type='open' for='myModal' />
 * </>
 * ```
 */
export const Command: CommandComponent = ({ id, type, for: targetId }) => {
  const { elements } = useContext(BehaviorContext);
  const { registerCommand } = useContext(CommandSequenceContext);

  const run = useStableCallback(async (ctx: AbortableContext) => {
    if (!targetId || !type) {
      return;
    }

    const element = elements.get(targetId);

    if (!element) {
      return;
    }

    if (type === 'run') {
      await element?.commands?.run?.(ctx);
    } else {
      await element?.commands?.[type]?.();
    }
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Command',
      id,
      commands: {
        run,
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements, run]);

  useEffect(() => {
    return registerCommand({ run });
  }, [registerCommand, run]);

  return null;
};

Command.displayName = 'Command';
Command.Sequence = CommandSequence;
