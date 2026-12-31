import { describe, expect, it } from 'vitest';

import { callKind, outcome } from './usage.js';

describe('callKind', () => {
  it('names calls coarsely', () => {
    expect(callKind('GET', '/v1/render.svg')).toBe('render');
    expect(callKind('GET', '/api/v1/render.svg')).toBe('render');
    expect(callKind('POST', '/v1/account/register/options')).toBe('account:register:options');
    expect(callKind('POST', '/v1/account/register')).toBe('account:register');
    expect(callKind('GET', '/v1/account')).toBe('account:view');
    expect(callKind('DELETE', '/v1/account')).toBe('account:delete');
    expect(callKind('PUT', '/v1/account/allowed-hosts')).toBe('account:allowed-hosts');
    expect(callKind('OPTIONS', '/v1/account/login')).toBe('preflight');
    expect(callKind('GET', '/v1')).toBe('index');
    expect(callKind('GET', '/wp-login.php')).toBe('other');
  });

  it('sorts status codes into outcomes', () => {
    expect([200, 204, 401, 403, 429, 400, 404, 414, 500].map(outcome)).toEqual([
      'ok', 'ok', 'denied', 'denied', 'limit', 'invalid', 'invalid', 'invalid', 'error',
    ]);
  });
});
