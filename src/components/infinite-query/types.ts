import type { ReactNode } from 'react';
import type { RequestParamDefinition } from '#types/http';

export interface InfiniteQueryProps {
  id?: string;
  method?: string;
  resource?: string;
  hasNextPage?: string;
  children?: ReactNode;

  /** @deprecated */
  params?: RequestParamDefinition[];
}
