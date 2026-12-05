import type { Element, ParamDefinition, Primitive } from './dto.ts';

export interface HttpClient {
  fetch(input: string | URL | Request, init?: RequestInit): Promise<Response>;
}

export interface ReplacementDefinition {
  elementId: string;
  tree: Element | Primitive;
}

export interface ResponseReplacersRetriever {
  (
    response: Response,
    context: { request: Request },
  ): ReplacementDefinition[] | Promise<ReplacementDefinition[]>;
}

export interface RequestParamDefinition extends ParamDefinition {
  in: 'query' | 'header' | 'body';
}
