import type { ReactNode } from 'react';

export interface EachProps {
  /** Collection expression. */
  of?: string;

  /** How item will be defined. */
  as?: string;

  /** How index will be defined. */
  indexAs?: string;

  /** How key will be defined. */
  keyBy?: string;

  /** Content to repeat for each item. */
  children?: ReactNode;
}
