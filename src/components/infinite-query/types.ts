import type { ReactNode } from 'react';
import type { RequestParamDefinition } from '#types/http';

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

  /** @deprecated Use `RequestParam` inside instead. */
  params?: RequestParamDefinition[];
}
