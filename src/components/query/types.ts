import type { ReactNode } from 'react';

export interface QueryProps {
  id?: string;
  method?: string;
  resource?: string;
  children?: ReactNode;
  onDone?: string;
  onFail?: string;
}
