import { useContext, useEffect, useMemo } from 'react';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import {
  type CommandRegistrationPayload,
  CommandSequenceContext,
  type CommandSequenceContextValue,
} from '../../context/command.ts';
import type { CommandSequenceProps } from './types.ts';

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
  const commands = useMemo(() => new Set<CommandRegistrationPayload>(), []);
  const runs = useMemo(() => new Map<string, { controller: AbortController }>(), []);

  useEffect(() => {
    if (!id) {
      return;
    }

    let counter = 0;

    const run = async () => {
      const runId = `run#${counter++}`;
      const controller = new AbortController();
      const { signal } = controller;

      runs.set(runId, { controller });

      try {
        for (const item of commands) {
          if (signal.aborted) {
            break;
          }

          await item.run({ signal });
        }
      } catch (error) {
        if (!signal.aborted || error !== signal.reason) {
          throw error;
        }
      } finally {
        runs.delete(runId);
      }
    };

    const interrupt = () => {
      runs.forEach(item => item.controller.abort());
      runs.clear();
    };

    const restart = () => {
      interrupt();
      run();
    };

    elements.set(id, {
      type: 'Command.Sequence',
      id,
      commands: {
        run,
        restart,
        interrupt,
      },
    });

    return () => {
      runs.forEach(item => item.controller.abort());
      elements.delete(id);
    };
  }, [id, commands, runs, elements]);

  const context = useMemo<CommandSequenceContextValue>(() => {
    return {
      defined: true,
      registerCommand(command) {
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
