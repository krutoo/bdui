import type { ReactNode } from 'react';

export interface DeferProps {
  /** Identifier. */
  id?: string;

  /** Request url. */
  resource?: string;

  /** Request method. */
  method?: string;

  /**
   * RequestParam expects here to configure request.
   * Any other content will be just rendered.
   */
  children?: ReactNode;
}
