import type { RequestParamDefinition } from '#types/http';
import { fill } from './param.ts';

export interface UnknownRequestParamDefinition extends Omit<RequestParamDefinition, 'value'> {
  value?: unknown;
}

export interface HttpRequestDefinition {
  method?: string;
  params?: UnknownRequestParamDefinition[];
}

/**
 * Creates HTTP-request object.
 * @param resource URL.
 * @param definition HTTP-request definition.
 * @returns HTTP-request.
 */
export function buildRequest(
  resource: string,
  { method = 'GET', params }: HttpRequestDefinition = {},
): Request {
  const searchParams = new URLSearchParams();
  const headers = new Headers();
  let data: unknown;

  if (params) {
    for (const item of params) {
      if (item.value === null || item.value === undefined) {
        continue;
      }

      switch (item.in) {
        case 'query': {
          if (item.key) {
            searchParams.append(item.key, String(item.value));
          }
          break;
        }

        case 'header': {
          if (item.key) {
            headers.set(item.key, String(item.value));
          }
          break;
        }

        case 'body': {
          if (item.key) {
            data = fill(data, [item]);
          }
          break;
        }
      }
    }
  }

  const url = searchParams.toString()
    ? `${resource}${resource.includes('?') ? '&' : '?'}${searchParams.toString()}`
    : resource;

  return new Request(url, {
    method,
    ...serialize(data, headers),
  });
}

/**
 * Serializes some data according to headers.
 * @param data Any JSON-value.
 * @param headers Headers.
 * @returns Body and headers.
 */
function serialize(
  data: unknown,
  headers: Headers,
): {
  body: BodyInit | null | undefined;
  headers: Headers;
} {
  const finalHeaders = new Headers(headers);
  const contentType = finalHeaders.get('Content-Type')?.toLowerCase() || '';

  // Если данных нет (undefined), тело не формируем
  if (data === undefined) {
    return { body: undefined, headers: finalHeaders };
  }

  // 1. JSON (application/json или если заголовок вообще не передан)
  if (!contentType || contentType.includes('application/json') || contentType.includes('+json')) {
    if (!contentType) {
      finalHeaders.set('Content-Type', 'application/json');
    }

    // JSON.stringify корректно превратит в строку и объект, и массив, и число, и null ("null")
    return {
      body: JSON.stringify(data),
      headers: finalHeaders,
    };
  }

  // 2. Формы: URL-encoded и Multipart
  const isUrlEncoded = contentType.includes('application/x-www-form-urlencoded');
  const isMultipart = contentType.includes('multipart/form-data');

  if (isUrlEncoded || isMultipart) {
    // Формы требуют структуру "ключ-значение" (объект или массив)
    if (data === null || typeof data !== 'object') {
      throw new TypeError(
        `Для ${contentType} данные должны быть объектом или массивом, получен ${typeof data}`,
      );
    }

    const container = isUrlEncoded ? new URLSearchParams() : new FormData();

    const appendRecursive = (value: unknown, prefix: string): void => {
      if (value === null || value === undefined) {
        container.append(prefix, '');
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
          appendRecursive(item, `${prefix}[${index}]`);
        });
      } else if (typeof value === 'object') {
        Object.entries(value).forEach(([key, val]) => {
          const nextKey = prefix ? `${prefix}[${key}]` : key;
          appendRecursive(val, nextKey);
        });
      } else {
        // Примитивы (string, number, boolean)
        container.append(prefix, String(value));
      }
    };

    appendRecursive(data, '');

    // Для multipart удаляем заголовок, чтобы браузер сам сгенерировал boundary
    if (isMultipart) {
      finalHeaders.delete('Content-Type');
    }

    return {
      body: container,
      headers: finalHeaders,
    };
  }

  // 3. Текстовые форматы (text/plain, text/html и др.)
  if (contentType.includes('text/')) {
    return {
      body: typeof data === 'object' && data !== null ? JSON.stringify(data) : String(data),
      headers: finalHeaders,
    };
  }

  throw new Error(`Неподдерживаемый Content-Type: ${contentType}`);
}
