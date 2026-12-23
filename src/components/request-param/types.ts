import type { ParamType } from '#types/dto';
import type { RequestParamDefinition } from '#types/http';

export interface RequestParamProps {
  in?: RequestParamDefinition['in'];
  path?: string;
  type?: ParamType;
  value?: string;
}
