import type { ComponentType, ReactNode } from 'react';
import type { EvaluateScope } from '#shared/expression';
import type { HttpClient, ResponseReplacersRetriever } from '#types/http';

export interface BehaviorProviderProps {
  /**
   * Supported component map.
   * You need to extend `CoreComponents` to use core components.
   */
  components?: Record<string, ComponentType<Record<string, unknown>> | undefined>;

  /**
   * Typically in children somewhere you need to render `BehaviorRenderer`.
   */
  children?: ReactNode;

  /**
   * HTTP-related options.
   */
  http?: {
    /**
     * Client for making all requests from any http-related components, such as `Defer`, `Form` etc.
     */
    client?: HttpClient;

    /**
     * Takes response and should define list of replacements.
     * Replacement defines `Defer` block and content that should be used instead it.
     */
    retrieveReplacers?: ResponseReplacersRetriever;
  };

  /**
   * Expression related options.
   */
  expressions?: {
    /**
     * Additional scope for expression evaluation.
     * Will extend builtins.
     */
    scope?: EvaluateScope;
  };

  immutability?: {
    patch?: <T>(value: T, recipe: (draft: T) => T) => T;
  };
}
