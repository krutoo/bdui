import type { ElementRegistry } from '#types/core';

/**
 * Returns object with builtins for expressions.
 * @param elements Element registry.
 * @returns Object.
 */
export function createEvaluateBuiltins(elements: ElementRegistry): Record<string, unknown> {
  const getState = <S = unknown>(targetId: string): S | undefined => {
    return elements.get(targetId)?.store?.get() as S | undefined;
  };

  return {
    // collections:
    firstOf(value: string | unknown[]) {
      return value?.[0];
    },

    lastOf(value: string | unknown[]) {
      return value?.[value.length - 1];
    },

    lengthOf(value: string | unknown[]) {
      return value?.length ?? 0;
    },

    concat(...rest: unknown[]) {
      return rest.join('');
    },

    // state:
    stateOf(targetId: string) {
      return getState(targetId);
    },

    valueOf(targetId: string) {
      return getState<{ value?: string }>(targetId)?.value;
    },

    dataOf(targetId: string) {
      return getState<{ data: unknown }>(targetId)?.data;
    },

    statusOf(targetId: string) {
      return getState<{ status?: unknown }>(targetId)?.status;
    },

    // status:
    isPending(targetId: string) {
      return getState<{ status?: unknown }>(targetId)?.status === 'pending';
    },

    isSuccessful(targetId: string) {
      return getState<{ status?: unknown }>(targetId)?.status === 'success';
    },

    isFailed(targetId: string) {
      return getState<{ status?: unknown }>(targetId)?.status === 'failure';
    },
  };
}
