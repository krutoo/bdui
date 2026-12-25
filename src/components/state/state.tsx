import { useContext, useEffect, useMemo } from 'react';
import { useStableCallback } from '@krutoo/utils/react';
import { createStore } from '@krutoo/utils/store';
import { BehaviorContext } from '../../context/behavior.ts';
import { ParamPoolContext } from '../../context/param.ts';
import { useParamEval } from '../../hooks/use-param-eval.ts';
import { useParamPoolRoot } from '../../hooks/use-param-pool-root.ts';
import { fill } from '../../utils/param.ts';
import { StateInsertion } from './insertion.tsx';
import { StateRemoval } from './removal.tsx';
import type { StateComponent } from './types.ts';

/**
 * Defines state, can contain any JSON-value. Renders nothing.
 * You can render values from state by `Display`.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const State: StateComponent = ({ id, children }) => {
  const { elements } = useContext(BehaviorContext);
  const evaluateParam = useParamEval();
  const store = useMemo(() => createStore(undefined), []);
  const paramPool = useParamPoolRoot();

  const init = useStableCallback(() => {
    // @todo решить как правильно: сначала все выражения а потом применение или выражение+применение последовательно
    store.set(fill(undefined, [...paramPool.items].map(evaluateParam)));
  });

  useEffect(() => {
    if (!id) {
      return;
    }

    init();

    elements.set(id, {
      type: 'State',
      id,
      store,
      commands: {
        reset: init,
      },
    });

    return () => {
      elements.delete(id);
    };
  }, [id, elements, store, init]);

  return <ParamPoolContext value={paramPool.context}>{children}</ParamPoolContext>;
};

State.displayName = 'State';
State.Insertion = StateInsertion;
State.Removal = StateRemoval;
