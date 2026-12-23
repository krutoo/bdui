import type { ReactNode } from 'react';
import type { RequestParamDefinition } from '#types/http';

export interface QueryProps {
  id?: string;
  method?: string;
  resource?: string;
  children?: ReactNode;

  /** @deprecated Use `RequestParam` inside instead. */
  params?: RequestParamDefinition[];
}
