import { type Context, createContext } from 'react';

export interface CommandSequenceContextValue {
  registerCommand: (command: { type: string; target: string }) => () => void;
}

export const CommandSequenceContext: Context<CommandSequenceContextValue> =
  createContext<CommandSequenceContextValue>({
    registerCommand: () => () => {},
  });

CommandSequenceContext.displayName = 'CommandSequenceContext';
