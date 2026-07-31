import { useContext, useEffect, useMemo } from 'react';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { CommandSequenceContext, type CommandSequenceContextValue } from '../../context/command.ts';
import type { CommandSequenceProps } from './types.ts';

interface CommandInfo {
  type: string;
  target: string;
}

/**
 * Declares a chain of commands. Renders nothing.
 * On run will run child commands in order they declared.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const CommandSequence: CoreComponent<'Command.Sequence', CommandSequenceProps> = ({
  id,
  children,
}) => {
  const { elements } = useContext(BehaviorContext);
  const commands = useMemo(() => new Set<CommandInfo>(), []);

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Command.Sequence',
      id,
      commands: {
        async run() {
          for (const item of commands) {
            await elements.get(item.target)?.commands[item.type]?.();
          }
        },
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, commands, elements]);

  const context = useMemo<CommandSequenceContextValue>(() => {
    return {
      registerCommand(command: CommandInfo) {
        commands.add(command);

        return () => {
          commands.delete(command);
        };
      },
    };
  }, [commands]);

  return <CommandSequenceContext value={context}>{children}</CommandSequenceContext>;
};

CommandSequence.displayName = 'Command.Sequence';
