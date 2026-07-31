import { useContext, useEffect, useMemo } from 'react';
import type { Status } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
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
        currentPage: defaultPage ? parseInt(`${evaluate(defaultPage)}`, 10) : 1,
        pages: [],
      },
    };
  });

  const store = useMemo(
    () => createStore<InfiniteQueryState>(getDefaultState()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const fetch = useStableCallback(() => {
    if (!resource) {
      return;
    }

    const request = buildRequest(resource, {
      method,
      params: [
        {
          in: 'header',
          key: 'content-type',
          value: 'application/json',
        },
        ...(params?.map(evaluateParam) ?? []),
      ],
    });

    store.set({
      ...store.get(),
      status: 'pending',
    });

    client
      .request(request.url, request)
      .then(res => res.json())
      .then(page => {
        const prevState = store.get();

        store.set({
          ...prevState,
          status: 'success',
          data: {
            ...prevState.data,
            pages: [...store.get().data.pages, page],
          },
        });
      })
      .catch(() => {
        store.set({
          ...store.get(),
          status: 'failure',
        });
      });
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

  const invalidate = useStableCallback(() => {
    // @todo реализовать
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
        invalidate,
      },
    });

    fetch();

    return () => {
      elements.delete(id);

      store.set(getDefaultState());
    };
  }, [id, elements, store, fetch, invalidate, fetchNextPage, getDefaultState]);

  return null;
};

InfiniteQuery.displayName = 'InfiniteQuery';
InfiniteQuery.skipExpressionIntercept = true;
