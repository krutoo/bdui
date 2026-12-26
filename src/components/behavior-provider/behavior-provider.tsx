import { type FC, useEffect, useMemo } from 'react';
import { useLatestRef, useStableCallback } from '@krutoo/utils/react';
import { ScopeStack } from '#shared/expression';
import type { CoreDependencies } from '#types/core';
import type { ResponseReplacersRetriever } from '#types/http';
import { BehaviorContext, type BehaviorContextValue } from '../../context/behavior.ts';
import { ExpressionContext } from '../../context/expression.ts';
import { createEvaluateBuiltins } from '../../utils/expression.ts';
import { createFetchHttpClient } from '../../utils/http-client.ts';
import { TaskQueue } from '../../utils/task-queue.ts';
import type { BehaviorProviderProps } from './types.ts';
import { ElementRegistryImpl } from './utils.ts';

const defaults = {
  http: {
    retrieveReplacers: (() => []) satisfies ResponseReplacersRetriever,
  },
};

/**
 * Behavior provider for any BDUI-components.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const BehaviorProvider: FC<BehaviorProviderProps> = props => {
  const { children, components, http, expressions, immutability } = props;

  const patch = useMemo(() => {
    return immutability?.patch ?? ((state, recipe) => recipe(structuredClone(state)));
  }, [immutability?.patch]);

  const client = useMemo(() => {
    return http?.client ?? createFetchHttpClient();
  }, [http?.client]);

  const clientRef = useLatestRef(client);

  const retrieveReplacers = useStableCallback(
    http?.retrieveReplacers ?? defaults.http.retrieveReplacers,
  );

  const elements: ElementRegistryImpl = useMemo(() => {
    return new ElementRegistryImpl();
  }, []);

  const tasks: TaskQueue = useMemo(() => {
    return new TaskQueue({
      http: {
        client: () => clientRef.current,
      },
    });
  }, [clientRef]);

  const dependencies: CoreDependencies = useMemo(() => {
    return {
      http: {
        client,
        retrieveReplacers,
      },
      immutability: {
        patch,
      },
    };
  }, [client, retrieveReplacers, patch]);

  const evalBuiltins = useMemo(() => {
    return ScopeStack.fromObjects(createEvaluateBuiltins(elements));
  }, [elements]);

  const evalExtras = expressions?.scope;

  const expressionContext = useMemo(() => {
    return {
      scope: evalExtras ? ScopeStack.combine(evalBuiltins, evalExtras) : evalBuiltins,
    };
  }, [evalBuiltins, evalExtras]);

  const behaviorContext = useMemo<BehaviorContextValue>(() => {
    return {
      components: components ?? {},
      elements,
      events: elements.events,
      tasks,
      dependencies,
    };
  }, [components, elements, tasks, dependencies]);

  useEffect(() => {
    return tasks.init();
  }, [tasks]);

  return (
    <BehaviorContext value={behaviorContext}>
      <ExpressionContext value={expressionContext}>{children}</ExpressionContext>
    </BehaviorContext>
  );
};
