import { type ReactNode, useContext, useEffect, useState } from 'react';
import { isSingleReactNode } from '#shared/react';
import type { CoreComponent } from '#types/core';
import { BehaviorContext } from '../../context/behavior.ts';
import { useEvaluate } from '../../hooks/use-evaluate.ts';
import type { DisplayProps } from './types.ts';

/**
 * Renders result of expression if possible.
 * @param props Props.
 * @returns `ReactNode`.
 */
export const Display: CoreComponent<'Display', DisplayProps> = ({ of: expression = '' }) => {
  const { events } = useContext(BehaviorContext);
  const evaluate = useEvaluate();
  const [content, setContent] = useState<ReactNode>(null);

  useEffect(() => {
    const sync = () => {
      try {
        const result = evaluate(expression);

        setContent(isSingleReactNode(result) ? result : '{Non display value}');
      } catch (error) {
        // @todo logger
        // eslint-disable-next-line no-console
        console.error(error);
      }
    };

    sync();

    return events.anyStateChanged.subscribe(sync);
  }, [events, evaluate, expression]);

  // @todo тут как будто не будет работать в React Native например
  // и в целом это единственный не headless компонент сейчас
  return content;
};

Display.displayName = 'Display';
Display.skipExpressionIntercept = true;
