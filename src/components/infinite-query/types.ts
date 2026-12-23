import type { ReactNode } from 'react';

export interface InfiniteQueryProps {
  /** Identifier. */
  id?: string;

  /** Request method. */
  method?: string;

  /** Request url. */
  resource?: string;

  /** Expression to define is next page exist or not. */
  hasNextPage?: string;

  /** Will be rendered only when expression is truthy. */
  children?: ReactNode;
}
