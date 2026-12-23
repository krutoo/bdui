import type { ReactNode } from 'react';
import type { CoreComponent } from '#types/core';
import type { ParamDefinition } from '#types/dto';

export interface StateProps {
  /** Identifier. */
  id?: string;

  /** Any content. `Param` elements expected here to configure initial state. */
  children?: ReactNode;

  /** @deprecated Use Param inside State. */
  init?: ParamDefinition[];
}

export interface StateRemovalProps {
  /** Identifier. */
  id?: string;

  /** Target state id. */
  target?: string;

  /** Path in state to remove. */
  from?: string;
}

export interface StateInsertionProps {
  /** Identifier. */
  id?: string;

  /** Target state id. */
  target?: string;

  /** Any content. `Param` elements expected here to configure initial state. */
  children?: ReactNode;

  /** @deprecated Use Param inside State.Insertion. */
  value?: ParamDefinition[];
}

export interface StateComponent extends CoreComponent<'State', StateProps> {
  Insertion: CoreComponent<'State.Insertion', StateInsertionProps>;
  Removal: CoreComponent<'State.Removal', StateRemovalProps>;
}
