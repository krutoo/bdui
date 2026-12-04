import { type ComponentType, Fragment } from 'react';
import { Command } from './components/command/mod.ts';
import { Condition } from './components/condition/mod.ts';
import { Defer } from './components/defer/mod.ts';
import { Display } from './components/display/mod.ts';
import { Each } from './components/each/mod.ts';
import { Form } from './components/form/mod.ts';
import { InfiniteQuery } from './components/infinite-query/mod.ts';
import { Query } from './components/query/mod.ts';
import { State } from './components/state/mod.ts';
import { Wait } from './components/wait/mod.ts';

export interface CoreComponentsMap {
  [key: string]: ComponentType<Record<string, unknown>> | undefined;
}

export const CoreComponents: CoreComponentsMap = {
  Fragment,
  [Command.displayName]: Command,
  [Command.Sequence.displayName]: Command.Sequence,
  [Condition.displayName]: Condition,
  [Defer.displayName]: Defer,
  [Form.displayName]: Form,
  [Query.displayName]: Query,
  [Each.displayName]: Each,
  [Display.displayName]: Display,
  [State.displayName]: State,
  [State.Insertion.displayName]: State.Insertion,
  [State.Removal.displayName]: State.Removal,
  [InfiniteQuery.displayName]: InfiniteQuery,
  [Wait.displayName]: Wait,
};
