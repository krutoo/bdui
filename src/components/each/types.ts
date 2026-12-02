import type { ReactNode } from 'react';

export interface EachProps {
  of?: string;
  as?: string;
  indexAs?: string;
  keyBy?: string;
  children?: ReactNode;
}
