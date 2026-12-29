import { useContext, useEffect, useMemo, useRef } from 'react';
import type { Status } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import { parseResponse } from '#shared/fetch';
import type { AbortableContext } from '#types/abort';
import type { CoreComponent } from '#types/core';
import type { RequestParamDefinition } from '#types/http';
import { BehaviorContext } from '../../context/behavior.ts';
import { ParamPoolContext } from '../../context/param.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import { buildRequest } from '../../utils/build-request.ts';
import type { QueryProps } from './types.ts';

/** @internal */
interface QueryState {
  status: Status;
  data: unknown;
  error: unknown;
}

/** @inheritdoc */
function getDefaultState(): QueryState {
  return {
    status: 'initial',
    data: null,
    error: null,
  };
}

/**
 * Declarative HTTP-query. Renders nothing.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Query: CoreComponent<'Query', QueryProps> = ({
  id,
  method,
  resource,
  children,
  onDone,
  onFail,
}: QueryProps) => {
  const { elements, dependencies } = useContext(BehaviorContext);
  const { http } = dependencies;
  const { client } = http;
  const evaluateParam = useParamEval();

  const controllerRef = useRef<AbortController | null>(null);
  const store = useMemo(() => createStore<QueryState>(getDefaultState()), []);

  const reset = useStableCallback(() => {
    controllerRef.current?.abort();
    store.set(getDefaultState());
  });

  const execute = useStableCallback(async (ctx?: Partial<AbortableContext>) => {
    controllerRef.current?.abort();
    controllerRef.current = null;

    if (!resource) {
      return;
    }

    const controller = new AbortController();
    const signal = ctx?.signal
      ? AbortSignal.any([controller.signal, ctx.signal])
      : controller.signal;

    controllerRef.current = controller;

    store.set({
      ...store.get(),
      status: 'pending',
    });

    try {
      const request = buildRequest(resource, {
        method,
        params: [...paramPool.items].map(evaluateParam) as RequestParamDefinition[],
      });

      const response = await client.fetch(request, { signal });
      const data = await parseResponse(response);

      if (signal.aborted) {
        return;
      }

      store.set({
        status: 'success',
        data,
        error: null,
      });

      if (onDone) {
        elements.get(onDone)?.commands.run?.();
      }
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      const prevState = store.get();

      store.set({
        ...prevState,
        status: 'failure',
        error,
      });

      if (onFail) {
        elements.get(onFail)?.commands.run?.();
      }
    }
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'Query',
      id,
      store,
      commands: {
        invalidate: execute,
        reset,
      },
    });

    execute();

    return () => {
      store.set({
        status: 'initial',
        data: null,
        error: null,
      });
      elements.delete(id);
      controllerRef.current?.abort();
    };
  }, [id, elements, store, execute, reset]);

  const paramPool = useParamPoolRoot();

  return <ParamPoolContext value={paramPool.context}>{children}</ParamPoolContext>;
};

Query.displayName = 'Query';
