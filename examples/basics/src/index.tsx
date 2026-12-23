import { type ComponentType, type FC, type PropsWithChildren, useContext, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BehaviorContext,
  BehaviorProvider,
  CoreComponents,
  type Element,
  ExpressionContext,
  type Primitive,
  ScopeStack,
} from '@krutoo/bdui';
import { Accordion } from '#components/accordion/mod.ts';
import { App } from '#components/app/mod.ts';
import { Button } from '#components/button/mod.ts';
import { Flex } from '#components/flex/mod.ts';
import { Heading } from '#components/heading/mod.ts';
import { Input } from '#components/input/mod.ts';
import { Layout } from '#components/layout/mod.ts';
import { Link } from '#components/link/mod.ts';
import { Modal } from '#components/modal/mod.ts';
import { Option } from '#components/option/mod.ts';
import { Paragraph } from '#components/paragraph/mod.ts';
import { Select } from '#components/select/mod.ts';
import { Skeleton } from '#components/skeleton/mod.ts';
import { Table } from '#components/table/mod.ts';
import { Text } from '#components/text/mod.ts';
import { Widget } from '#components/widget/mod.ts';
import './index.css';

const components: Record<string, ComponentType<Record<string, unknown>> | undefined> = {
  // core:
  ...CoreComponents,

  // custom ui:
  [Layout.displayName!]: Layout,
  [Layout.Main.displayName!]: Layout.Main,
  [Layout.Aside.displayName!]: Layout.Aside,
  [Widget.displayName!]: Widget,
  [Heading.displayName!]: Heading,
  [Text.displayName!]: Text,
  [Link.displayName!]: Link,
  [Paragraph.displayName!]: Paragraph,
  [Button.displayName!]: Button,
  [Input.displayName!]: Input,
  [Select.displayName!]: Select,
  [Option.displayName!]: Option,
  [Modal.displayName!]: Modal,
  [Skeleton.displayName!]: Skeleton,
  [Accordion.displayName!]: Accordion,
  [Accordion.Summary.displayName!]: Accordion.Summary,
  [Accordion.Content.displayName!]: Accordion.Content,
  [Table.displayName!]: Table,
  [Table.Head.displayName!]: Table.Head,
  [Table.Body.displayName!]: Table.Body,
  [Table.Row.displayName!]: Table.Row,
  [Table.Cell.displayName!]: Table.Cell,
  [Flex.displayName!]: Flex,
};

const ExtraScopeProvider: FC<PropsWithChildren> = ({ children }) => {
  const { elements } = useContext(BehaviorContext);
  const { scope: defaults } = useContext(ExpressionContext);

  const extended = useMemo(() => {
    return ScopeStack.combine(
      defaults,
      ScopeStack.fromObjects({
        random: Math.random,
        isInvalid: (elementId: string) => {
          const element = elements.get(elementId);

          if (!element || !element.store) {
            return false;
          }

          return (element.store.get() as { invalid?: boolean }).invalid ?? false;
        },
      }),
    );
  }, [defaults, elements]);

  const expressionContext = useMemo(() => {
    return {
      scope: extended,
    };
  }, [extended]);

  return <ExpressionContext value={expressionContext}>{children}</ExpressionContext>;
};

createRoot(document.querySelector('#root')!).render(
  <BehaviorProvider
    components={components}
    http={{
      async retrieveReplacers(res) {
        const data = (await res.json()) as {
          ui?: {
            replacers?: Record<string, Element | Primitive>;
          };
        };

        if (!data.ui?.replacers) {
          return [];
        }

        return Object.entries(data?.ui?.replacers).map(entry => ({
          elementId: entry[0],
          tree: entry[1] as Element | Primitive,
        }));
      },
    }}
  >
    <ExtraScopeProvider>
      <App />
    </ExtraScopeProvider>
  </BehaviorProvider>,
);
