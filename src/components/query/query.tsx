import { useContext, useEffect, useMemo } from 'react';
import type { Status } from '@krutoo/utils';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { buildRequest } from '../../utils/build-request.ts';
import type { QueryProps } from './types.ts';

interface QueryState {
  status: Status;
  data: unknown;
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
  params,
}: QueryProps) => {
  const { elements, dependencies } = useContext(BehaviorContext);
  const evaluateParam = useParamEval();
  const { http } = dependencies;
  const { client } = http;
  const getDefaultState = useStableCallback((): QueryState => {
    return {
      status: 'initial',
      data: null,
    };
  });
  const store = useMemo(() => createStore<QueryState>(getDefaultState()), [getDefaultState]);

  const fetch = useStableCallback(() => {
    if (!resource) {
      return;
    }

    store.set({
      ...store.get(),
      status: 'pending',
    });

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

    client
      .request(request.url, request)
      .then(res => res.json())
      .then(data => {
        store.set({ status: 'success', data });
      })
      .catch(() => {
        store.set({ status: 'failure', data: null });
      });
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
        invalidate: fetch,
      },
    });

    fetch();

    return () => {
      elements.delete(id);
      store.set(getDefaultState());
    };
  }, [id, elements, store, fetch, getDefaultState]);

  return null;
};

Query.displayName = 'Query';
