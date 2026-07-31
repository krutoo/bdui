import type { ReactNode } from 'react';
import type { CoreComponent } from '#types/core';

export interface CommandProps {
  id?: string;
  type?: string;
  for?: string;
}

export interface CommandSequenceProps {
  id?: string;
  children?: ReactNode;
}

export interface CommandComponent extends CoreComponent<'Command', CommandProps> {
  Sequence: CoreComponent<'Command.Sequence', CommandSequenceProps>;
}
