import type { ParamType } from '#types/dto';
import type { RequestParamDefinition } from '#types/http';

export interface RequestParamProps {
  /** Param destination in request. */
  in?: RequestParamDefinition['in'];

  /** Path like `foo.bar[1].baz`. */
  path?: string;

  /** How to parse value. */
  type?: ParamType;

  /** Value. */
  value?: string;
}
