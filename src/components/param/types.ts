import type { ParamType } from '#types/dto';

export interface ParamProps {
  path?: string;
  type?: ParamType;
  value?: string;
}
