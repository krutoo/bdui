import { isObject } from '@krutoo/utils';

export const reIsDeepProp: RegExp = /\.|\[(?:[^[\]]*|(["'])(?:(?!\1)[^\\]|\\.)*?\1)\]/;
export const reIsPlainProp: RegExp = /^\w*$/;
export const rePropName: RegExp =
  /[^.[\]]+|\[(?:(-?\d+(?:\.\d+)?)|(["'])((?:(?!\2)[^\\]|\\.)*?)\2)\]|(?=(?:\.|\[\])(?:\.|\[\]|$))/g;
export const reEscapeChar: RegExp = /\\(\\)?/g;
export const reIsUint: RegExp = /^(?:0|[1-9]\d*)$/;

/**
 * Sets value to given object by given path. Mutates given object.
 * Works like unset from lodash.
 * @param object Object to mutate.
 * @param path Path like `foo` or `foo.bar` or `foo[1].bar` or `foo["bar"].baz`.
 * @param value Value to set into object.
 * @returns Given object.
 */
export function set<T, V>(object: T, path: string, value: V): T {
  if (!isObject(object) || typeof path !== 'string') {
    return object;
  }

  const keys = isKey(path, object) ? [path] : stringToPath(path);

  const lastIndex = keys.length - 1;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let current: any = object;

  for (let i = 0; i <= lastIndex; i++) {
    const key = keys[i]!;

    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return object;
    }

    if (i === lastIndex) {
      current[key] = value;
    } else {
      const nextKey = keys[i + 1]!;
      const existing = current[key];

      if (!isObject(existing)) {
        current[key] = isIndex(nextKey) ? [] : {};
      }
      current = current[key];
    }
  }

  return object;
}

/**
 * Returns path array by given path string.
 * @param string Path like `foo` or `foo.bar` or `foo[1].bar` or `foo["bar"].baz`.
 * @returns Path array.
 */
export function stringToPath(string: string): string[] {
  const result = [];

  if (string.charCodeAt(0) === 46 /* . */) {
    result.push('');
  }

  string.replace(rePropName, (match, number, quote, subString) => {
    let key = match;

    if (quote) {
      key = subString.replace(reEscapeChar, '$1');
    } else if (number) {
      key = number.trim();
    }

    result.push(key);

    return match;
  });

  return result;
}

/**
 * Checks that given string can be used as path in given object.
 * @param key String.
 * @param object Object.
 * @returns True if value is plain property name or object has property with name that equals to value.
 */
export function isKey(key: string, object: unknown): boolean {
  if (typeof key === 'number') {
    return true;
  }

  if (reIsPlainProp.test(key) || !reIsDeepProp.test(key)) {
    return true;
  }

  const isNonNullable = object !== null && object !== undefined;

  return (
    (isNonNullable && Object(object).hasOwnProperty.call(object, key)) ||
    (isNonNullable && key in Object(object))
  );
}

/**
 * Checks that given key is index-like.
 * @param key Key.
 * @returns True if is index-like, false otherwise.
 */
export function isIndex(key: string): boolean {
  return reIsUint.test(key);
}
