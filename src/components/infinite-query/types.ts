import type { RequestParamDefinition } from '#types/http';

export interface InfiniteQueryProps {
  id?: string;
  method?: string;
  resource?: string;
  params?: RequestParamDefinition[];
  defaultPage?: string;
  nextPage?: string;
}
