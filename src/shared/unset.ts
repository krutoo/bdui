import { isObject } from '@krutoo/utils';
import { isIndex, isKey, stringToPath } from './set.ts';

/** Custom unset implementation options. */
export interface UnsetOptions {
  /**
   * When true, `.splice` instead `delete` will be used for arrays.
   */
  noArraySpares?: boolean;
}

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Deletes value from given object by given path. Mutates given object.
 * Works like unset from lodash.
 * @param object Object to mutate.
 * @param path Path like `foo` or `foo.bar` or `foo[1].bar` or `foo["bar"].baz`.
 * @param options Options.
 * @returns True if values is deleted, false otherwise.
 */
export function unset<T>(object: T, path: string, options?: UnsetOptions): boolean {
  if (!isObject(object)) {
    return true;
  }

  const keys = isKey(path, object) ? [path] : stringToPath(path);

  if (keys.some(key => UNSAFE_KEYS.has(key))) {
    return false;
  }

  const lastIndex = keys.length - 1;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let current: any = object;

  for (let i = 0; i < lastIndex; i++) {
    current = current[keys[i]!];

    if (!isObject(current)) {
      return true;
    }
  }

  const lastKey = keys[lastIndex]!;

  if (options?.noArraySpares) {
    if (Array.isArray(current) && isIndex(lastKey)) {
      const index = Number(lastKey);

      if (index < current.length) {
        current.splice(index, 1);
      }

      return true;
    }
  }

  try {
    return delete current[lastKey];
  } catch {
    return false;
  }
}
