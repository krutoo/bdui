import { useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import type { Status } from '@krutoo/utils';
import { createStore } from '@krutoo/utils/store';
import type { Element, Primitive } from '#types/dto';
import type { RequestParamDefinition } from '#types/http';
import { BehaviorContext } from '../../context/behavior.ts';
import { ParamPoolContext } from '../../context/param.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import type { CoreComponent } from '../../types/core.ts';
import { buildRequest } from '../../utils/build-request.ts';
import { BehaviorRenderer } from '../behavior-renderer/mod.ts';
import type { DeferProps } from './types.ts';

interface DeferState {
  status: Status;
  tree: Element | Primitive;
}

/**
 * Deferred markup. After mount make request and renders BDUI from response.
 * Renders children as stub until request will be resolved/rejected.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Defer: CoreComponent<'Defer', DeferProps> = ({
  id,
  resource,
  method,
  params,
  children,
}: DeferProps) => {
  const { elements, tasks, dependencies } = useContext(BehaviorContext);
  const evaluateParam = useParamEval();
  const { http } = dependencies;
  const { retrieveReplacers } = http;
  const store = useMemo(() => createStore<DeferState>({ status: 'initial', tree: null }), []);
  const state = useSyncExternalStore(store.subscribe, store.get, store.get);

  useEffect(() => {
    if (!id || !resource) {
      return;
    }

    const query = (options?: { flush?: boolean }) => {
      store.set({
        status: 'pending',
        tree: options?.flush ? null : store.get().tree,
      });

      const request = buildRequest(resource, {
        method,
        params: [
          ...([...paramPool.items].map(evaluateParam) as RequestParamDefinition[]),
          ...(params?.map(evaluateParam) ?? []),
        ],
      });

      tasks.enqueue({
        type: 'fetch',
        request,
        async callback({ response }) {
          if (!response.ok) {
            store.set({
              status: 'failure',
              tree: store.get().tree,
            });
            return;
          }

          const replacers = await retrieveReplacers(response, { request });

          for (const { elementId, tree } of replacers) {
            elements.get(elementId)?.commands?.fill?.(tree);
          }

          store.set({
            status: 'success',
            tree: store.get().tree,
          });
        },
      });
    };

    elements.set(id, {
      type: 'Defer',
      id,
      store,
      commands: {
        invalidate() {
          query();
        },
        flush() {
          query({ flush: true });
        },

        // @todo сделать приватным
        fill(tree: Element | Primitive) {
          if (!Object.is(tree, store.get().tree)) {
            store.set({
              status: store.get().status,
              tree,
            });
          }
        },
      },
    });

    query();

    return () => {
      elements.delete(id);
    };
  }, [id, resource, method, params, elements, tasks, store, retrieveReplacers, evaluateParam]);

  const paramPool = useParamPoolRoot();

  return (
    <ParamPoolContext value={paramPool.context}>
      {children}
      {state.tree && <BehaviorRenderer tree={state.tree} />}
    </ParamPoolContext>
  );
};

Defer.displayName = 'Defer';
Defer.skipExpressionIntercept = true;
