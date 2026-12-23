import type { ReactNode } from 'react';
import type { RequestParamDefinition } from '#types/http';

export interface DeferProps {
  /** Identifier. */
  id?: string;

  /** Request url. */
  resource?: string;

  /** Request method. */
  method?: string;

  /**
   * Request params.
   * @deprecated Use `RequestParam` inside instead.
   */
  params?: RequestParamDefinition[];

  /**
   * RequestParam expects here to configure request.
   * Any other content will be just rendered.
   */
  children?: ReactNode;
}
