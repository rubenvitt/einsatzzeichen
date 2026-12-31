import { describe, expect, it, vi } from 'vitest';

import { ApiError, accountApi } from './api-account.js';

describe('Kontoseite spricht mit dem API-Worker (ESZ-176)', () => {
  it('schickt JSON und die Sitzung im Kopf an /v1/account', async () => {
    const fetcher = vi.fn(() => Promise.resolve(Response.json({ token: 'ezk_x', account: {} })));
    const api = accountApi('https://api.example/', fetcher as unknown as typeof fetch);
    await api.renewToken('sitzung');
    expect(fetcher).toHaveBeenCalledWith('https://api.example/v1/account/token', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer sitzung' },
      body: '{}',
    });
    await api.deleteAccount('sitzung');
    expect(fetcher).toHaveBeenLastCalledWith('https://api.example/v1/account', {
      method: 'DELETE',
      headers: { authorization: 'Bearer sitzung' },
    });
  });

  it('macht aus einer Fehlerantwort den Satz des Workers', async () => {
    const fetcher = () => Promise.resolve(Response.json({ error: 'signed_out', message: 'Bitte neu anmelden.' }, { status: 401 }));
    const failure = await accountApi('https://api.example', fetcher).loginOptions().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ApiError);
    expect(failure).toMatchObject({ message: 'Bitte neu anmelden.', code: 'signed_out', status: 401 });
  });

  it('sagt es, wenn die API nicht erreichbar ist', async () => {
    const fetcher = () => Promise.reject(new TypeError('Failed to fetch'));
    await expect(accountApi('https://api.example', fetcher).loginOptions()).rejects.toMatchObject({ code: 'offline' });
  });
});
