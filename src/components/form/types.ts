import type { ReactNode } from 'react';
import type { RequestParamDefinition } from '#types/http';

export interface FormProps {
  /** Identifier. */
  id?: string;

  /** Any content. `RequestParam` will configure request. */
  children?: ReactNode;

  /** Valid URL, can be without origin. */
  resource?: string;

  /** Valid HTTP method, for example "GET". */
  method?: string;

  /** Id of runnable element (command) to run after successful response. */
  onSubmitDone?: string;

  /** Id of runnable element (command) to run after response failure. */
  onSubmitFail?: string;

  /**
   * Extra params for request.
   * @deprecated Use `RequestParam` inside instead.
   */
  params?: RequestParamDefinition[];
}
