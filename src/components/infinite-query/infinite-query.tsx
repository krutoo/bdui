import { useContext, useEffect, useMemo } from 'react';
import type { Status } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import { parseResponse } from '#shared/fetch';
import type { AbortableContext } from '#types/abort';
import type { CoreComponent } from '#types/core';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { BehaviorContext, useEvaluate } from '../../mod.ts';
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

export const InfiniteQuery: CoreComponent<'InfiniteQuery', InfiniteQueryProps> = props => {
  const { id, resource, method, params, defaultPage, nextPage: nextPageProp } = props;
  const { elements, dependencies } = useContext(BehaviorContext);
  const { http } = dependencies;
  const { client } = http;
  const evaluate = useEvaluate();
  const evaluateParam = useParamEval();
  const getDefaultState = useStableCallback((): InfiniteQueryState => {
    return {
      status: 'initial',
      data: {
        // @todo change defaultPage logic, here always must be 0
        currentPage: defaultPage ? parseInt(`${evaluate(defaultPage)}`, 10) : 1,
        pages: [],
      },
      error: null,
    };
  });

  const store = useMemo(
    () => createStore<InfiniteQueryState>(getDefaultState()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const fetch = useStableCallback(async (ctx?: AbortableContext) => {
    if (!resource) {
      return;
    }

    // @todo combine with inner signal
    const signal = ctx?.signal;

    store.set({
      ...store.get(),
      status: 'pending',
    });

    try {
      const request = buildRequest(resource, {
        method,
        params: params?.map(evaluateParam),
      });

      const response = await client.fetch(request);
      const page = await parseResponse(response);
      const prevState = store.get();

      if (signal?.aborted) {
        return;
      }

      store.set({
        ...prevState,
        status: 'success',
        data: {
          ...prevState.data,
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
  });

  const fetchNextPage = useStableCallback(() => {
    const nextPage = nextPageProp
      ? parseInt(`${evaluate(nextPageProp)}`, 10)
      : store.get().data.currentPage;

    const prevState = store.get();

    store.set({
      ...prevState,
      data: {
        ...prevState.data,
        currentPage: nextPage,
      },
    });

    fetch();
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
        fetchNextPage,
        invalidate: fetch,
        // @todo reset command
      },
    });

    fetch();

    return () => {
      elements.delete(id);
      store.set(getDefaultState());
    };
  }, [id, elements, store, fetch, fetchNextPage, getDefaultState]);

  return null;
};

InfiniteQuery.displayName = 'InfiniteQuery';
InfiniteQuery.skipExpressionIntercept = true;
