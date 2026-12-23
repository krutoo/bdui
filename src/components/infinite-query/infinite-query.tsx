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
import { useEvaluate } from '../../hooks/use-evaluate.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import { buildRequest } from '../../utils/build-request.ts';
import type { InfiniteQueryProps } from './types.ts';

/** @internal */
interface InfiniteQueryState {
  status: Status;
  data: {
    currentPage: number;
    pages: unknown[];
  };
  error: unknown;
}

/** @inheritdoc */
function getDefaultState(): InfiniteQueryState {
  return {
    status: 'initial',
    data: {
      currentPage: 0,
      pages: [],
    },
    error: null,
  };
}

export const InfiniteQuery: CoreComponent<'InfiniteQuery', InfiniteQueryProps> = props => {
  const { id, resource, method, params, hasNextPage, children } = props;
  const { elements, dependencies } = useContext(BehaviorContext);
  const { http } = dependencies;
  const { client } = http;
  const evaluate = useEvaluate();
  const evaluateParam = useParamEval();

  const controllerRef = useRef<AbortController | null>(null);
  const store = useMemo(() => createStore<InfiniteQueryState>(getDefaultState()), []);

  const reset = useStableCallback(() => {
    controllerRef.current?.abort();
    store.set(getDefaultState());
  });

  const execute = useStableCallback(
    async (ctx: Partial<AbortableContext> & { nextPage: number }) => {
      controllerRef.current?.abort();
      controllerRef.current = null;

      if (!resource) {
        return;
      }

      const controller = new AbortController();
      const signal = ctx.signal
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
          params: [
            //
            ...([...paramPool.items].map(evaluateParam) as RequestParamDefinition[]),
            ...(params?.map(evaluateParam) ?? []),
          ],
        });

        const response = await client.fetch(request);
        const page = await parseResponse(response);

        if (signal?.aborted) {
          return;
        }

        store.set({
          status: 'success',
          data: {
            currentPage: ctx.nextPage,
            pages: [...store.get().data.pages, page],
          },
          error: null,
        });
      } catch (error) {
        if (signal?.aborted) {
          return;
        }

        const prevState = store.get();

        store.set({
          ...prevState,
          status: 'failure',
          error,
        });
      }
    },
  );

  const invalidate = useStableCallback(() => {
    reset();
    execute({ nextPage: 0 });
  });

  const goNextPage = useStableCallback(() => {
    const state = store.get();
    const { currentPage, pages } = state.data;

    if (state.status === 'pending') {
      return;
    }

    const nextPage = currentPage + 1;

    if (nextPage < pages.length) {
      store.set({
        ...state,
        data: {
          ...state.data,
          currentPage: nextPage,
        },
      });
      return;
    }

    if (hasNextPage !== undefined && !evaluate(hasNextPage)) {
      return;
    }

    execute({ nextPage });
  });

  const goPrevPage = useStableCallback(() => {
    const state = store.get();
    const { currentPage } = state.data;

    if (state.status === 'pending' || currentPage <= 0) {
      return;
    }

    store.set({
      ...state,
      data: {
        ...state.data,
        currentPage: currentPage - 1,
      },
    });
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    elements.set(id, {
      type: 'InfiniteQuery',
      id,
      store,
      commands: {
        invalidate,
        reset,
        goNextPage,
        goPrevPage,
      },
    });

    invalidate();

    return () => {
      elements.delete(id);
      reset();
    };
  }, [id, elements, store, reset, execute, invalidate, goNextPage, goPrevPage]);

  const paramPool = useParamPoolRoot();

  return <ParamPoolContext value={paramPool.context}>{children}</ParamPoolContext>;
};

InfiniteQuery.displayName = 'InfiniteQuery';
InfiniteQuery.skipExpressionIntercept = true;
