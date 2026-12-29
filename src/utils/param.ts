import { isIndex, set, stringToPath } from '#shared/set';
import type { ParamDefinition, ParamType, Primitive } from '#types/dto';

export interface UnknownParamDefinition extends Omit<ParamDefinition, 'value'> {
  value?: unknown;
}

export const parsers: Record<ParamType, (value: unknown) => Primitive> = {
  int: value => parseInt(String(value), 10),
  float: value => parseFloat(String(value)),
  bool: value => value === 'true' || value === true,
  string: value => String(value),
  null: () => null,
};

/**
 * Fills given value according to param definition list. Mutates value.
 * @param value Value to fill.
 * @param params Param definition list.
 * @returns Given value.
 */
export function fill<T>(value: T, params: UnknownParamDefinition[]): T {
  let result = value;

  for (let i = 0; i < params.length; i++) {
    const param = params[i]!;

    if (i === 0) {
      if (param.key === undefined) {
        result = parse(param.value, param.type) as T;
      } else {
        result = set(result ?? init(param.key), param.key, parse(param.value, param.type)) as T;
      }
    } else if (param.key) {
      result = set(result, param.key, parse(param.value, param.type));
    }
  }

  return result as T;
}

/**
 * Creates and return object or array depends on first key of given path.
 * @param path Path string.
 * @returns Object or array.
 */
export function init(path: string): Record<string, unknown> | unknown[] {
  const first = stringToPath(path)[0];

  return first && isIndex(first) ? [] : {};
}

/**
 * Parses value by given type.
 * @param value Value.
 * @param type Type.
 * @returns Parsed value.
 */
function parse(value: unknown, type: ParamType | undefined): unknown {
  if (!type) {
    return value;
  }

  return (parsers[type] ?? parsers.string)(value);
}
