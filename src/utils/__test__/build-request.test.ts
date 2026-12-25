import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildRequest } from '../build-request.ts';

describe('buildRequest', () => {
  test('should correctly create request', async () => {
    const request = buildRequest('https://some.com/foo/bar?a=1&b=2', {
      method: 'PUT',
      params: [
        {
          in: 'header',
          key: 'X-Something',
          value: '123',
        },
        {
          in: 'header',
          key: 'Content-Type',
          value: 'application/json',
        },
        {
          in: 'query',
          key: 'c',
          value: '3',
        },
        {
          in: 'body',
          key: 'user.role',
          value: 'admin',
        },
        {
          in: 'body',
          key: 'meta.seed',
          value: '1005002',
          type: 'int',
        },
        {
          in: 'body',
          key: 'meta.empty',
          value: '',
        },
      ],
    });

    assert.equal('123', request.headers.get('X-Something'));
    assert.equal('application/json', request.headers.get('Content-Type'));
    assert.equal(2, [...request.headers.keys()].length);

    assert.equal('a=1&b=2&c=3', new URL(request.url).searchParams.toString());

    assert.deepEqual(await request.clone().json(), {
      user: {
        role: 'admin',
      },
      meta: {
        seed: 1005002,
        empty: '',
      },
    });
  });
});
