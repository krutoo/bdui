import type { ReactNode } from 'react';
import type { CoreComponent } from '#types/core';

export interface CommandProps {
  /** Identifier. */
  id?: string;

  /** Command to call on target. */
  type?: string;

  /** Target id. */
  for?: string;
}

export interface CommandSequenceProps {
  /** Identifier. */
  id?: string;

  /** Commands to run sequently. */
  children?: ReactNode;
}

export interface CommandComponent extends CoreComponent<'Command', CommandProps> {
  Sequence: CoreComponent<'Command.Sequence', CommandSequenceProps>;
}
