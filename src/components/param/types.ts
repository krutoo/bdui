import type { ParamType } from '#types/dto';

export interface ParamProps {
  /** Path like `foo.bar[1].baz`. */
  path?: string;

  /** How to parse value. */
  type?: ParamType;

  /** Value. */
  value?: string;
}
