import type { HttpClient } from '#types/http';

export interface FetchHttpClientConfig {
  /** Fetch implementation. */
  fetch?: (input: string | URL | Request, init?: RequestInit) => Promise<Response>;
}

/**
 * Creates new fetch-based HTTP-Client.
 * @param config Config.
 * @returns Client.
 */
export function createFetchHttpClient({
  fetch = globalThis.fetch,
}: FetchHttpClientConfig = {}): HttpClient {
  return {
    fetch: (input, init) => fetch(input, init),
  };
}

/**
 * Creates new stub HTTP-Client.
 * @returns Client.
 */
export function createStubHttpClient(): HttpClient {
  return {
    async fetch() {
      return new Response(null, { status: 0 });
    },
  };
}
