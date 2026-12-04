import { type Context, createContext } from 'react';
import type { AbortableContext } from '#types/abort';

export interface CommandRegistrationPayload {
  run(ctx: AbortableContext): void | Promise<void>;
}

export interface CommandSequenceContextValue {
  registerCommand: (command: CommandRegistrationPayload) => () => void;
}

export const CommandSequenceContext: Context<CommandSequenceContextValue> =
  createContext<CommandSequenceContextValue>({
    registerCommand: () => () => {},
  });

CommandSequenceContext.displayName = 'CommandSequenceContext';
