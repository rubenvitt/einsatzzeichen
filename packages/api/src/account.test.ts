import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { normalizeHost } from './account.js';
import { handle } from './index.js';
import { RETENTION_DAYS, deleteUnusedAccounts } from './store.js';
import { TEST_ORIGIN, allowingLimiter, softPasskey, testEnv, type SoftPasskey } from './testing.js';

const BASE = 'https://api.example.test/v1/account';
const NOW = new Date('2026-12-31T12:00:00Z');

type Json = Record<string, any>;

function call(env: ReturnType<typeof testEnv>, method: string, path: string, body?: unknown, session?: string, now = NOW) {
  const headers: Record<string, string> = { origin: TEST_ORIGIN, 'content-type': 'application/json' };
  if (session !== undefined) headers.authorization = `Bearer ${session}`;
  return handle(
    new Request(`${BASE}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }),
    env,
    now,
  );
}

async function body(response: Response): Promise<Json> {
  return (await response.json()) as Json;
}

async function register(env: ReturnType<typeof testEnv>, passkey: SoftPasskey) {
  const options = await body(await call(env, 'POST', '/register/options', { turnstile: 'ok' }));
  const response = await call(env, 'POST', '/register', {
    challengeToken: options.challengeToken,
    response: await passkey.register(options.options),
  });
  expect(response.status).toBe(201);
  return body(response);
}

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init: RequestInit) => {
      const form = init.body as FormData;
      return Promise.resolve(Response.json({ success: form.get('response') === 'ok' }));
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Konto mit Passkey (ESZ-176)', () => {
  it('legt ein Konto an und gibt Token und Wiederherstellungscode genau einmal heraus', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    expect(created.token).toMatch(/^ezk_/u);
    expect(created.recoveryCode).toMatch(/^ezr_/u);
    expect(created.account).toMatchObject({
      handle: expect.stringMatching(/^[A-Z2-9]{4}$/u),
      createdDay: '2026-12-31',
      deletionDay: '2027-06-29',
      usage: { used: 0, limit: 1000 },
      passkeys: 1,
    });

    // Gespeichert ist nur die Prüfsumme, nie der Token oder der Code selbst.
    const row = env.DB.sqlite.prepare('SELECT * FROM accounts').get() as Json;
    expect(Object.keys(row).sort()).toEqual(
      ['allowed_hosts', 'created_day', 'handle', 'id', 'last_used_day', 'recovery_hash', 'token_hash', 'token_hint', 'usage_count', 'usage_day'],
    );
    expect(JSON.stringify(row)).not.toContain(created.token);
    expect(JSON.stringify(row)).not.toContain(created.recoveryCode);
    expect(row.token_hash).toMatch(/^[0-9a-f]{64}$/u);

    const view = await body(await call(env, 'GET', '', undefined, created.session));
    expect(view.account.tokenHint).toBe(`${String(created.token).slice(0, 10)}…`);
    expect(view.token).toBeUndefined();
  });

  it('verlangt die Turnstile-Prüfung und die Grenze je IP-Adresse', async () => {
    const env = testEnv();
    expect((await call(env, 'POST', '/register/options', { turnstile: 'bot' })).status).toBe(400);
    expect((await call(env, 'POST', '/register/options', {})).status).toBe(400);
    const closed = testEnv({ TURNSTILE_SECRET: '' });
    expect((await call(closed, 'POST', '/register/options', { turnstile: 'ok' })).status).toBe(400);
    const limited = testEnv({ REGISTER_LIMITER: { limit: () => Promise.resolve({ success: false }) } });
    expect((await call(limited, 'POST', '/register/options', { turnstile: 'ok' })).status).toBe(429);
    const allowed = testEnv({ REGISTER_LIMITER: allowingLimiter() });
    expect((await call(allowed, 'POST', '/register/options', { turnstile: 'ok' })).status).toBe(200);
  });

  it('lehnt eine abgelaufene, fremde oder doppelt benutzte Herausforderung ab', async () => {
    const env = testEnv();
    const passkey = await softPasskey();
    const options = await body(await call(env, 'POST', '/register/options', { turnstile: 'ok' }));
    const answer = await passkey.register(options.options);
    const later = new Date(NOW.getTime() + 6 * 60 * 1000);
    expect((await call(env, 'POST', '/register', { challengeToken: options.challengeToken, response: answer }, undefined, later)).status).toBe(400);
    const tampered = String(options.challengeToken).replace(/^register/u, 'recover');
    expect((await call(env, 'POST', '/register', { challengeToken: tampered, response: answer })).status).toBe(400);
    expect((await call(env, 'POST', '/register', { challengeToken: options.challengeToken, response: answer })).status).toBe(201);
    expect((await call(env, 'POST', '/register', { challengeToken: options.challengeToken, response: answer })).status).toBe(409);
  });

  it('lehnt einen Passkey für eine andere Seite ab', async () => {
    const env = testEnv();
    const options = await body(await call(env, 'POST', '/register/options', { turnstile: 'ok' }));
    const answer = await (await softPasskey('evil.example')).register(options.options, 'https://evil.example');
    expect((await call(env, 'POST', '/register', { challengeToken: options.challengeToken, response: answer })).status).toBe(400);
  });

  it('meldet mit dem Passkey an und zählt das als Nutzung', async () => {
    const env = testEnv();
    const passkey = await softPasskey();
    await register(env, passkey);
    const later = new Date('2027-03-01T08:00:00Z');
    const options = await body(await call(env, 'POST', '/login/options', {}, undefined, later));
    const response = await call(env, 'POST', '/login', { challengeToken: options.challengeToken, response: await passkey.authenticate(options.options) }, undefined, later);
    expect(response.status).toBe(200);
    const signedIn = await body(response);
    expect(signedIn.session).toBeTruthy();
    expect(signedIn.account).toMatchObject({ lastUsedDay: '2027-03-01', deletionDay: '2027-08-28' });

    const stranger = await softPasskey();
    stranger.userHandle = 'AAAA';
    const again = await body(await call(env, 'POST', '/login/options', {}));
    expect((await call(env, 'POST', '/login', { challengeToken: again.challengeToken, response: await stranger.authenticate(again.options) })).status).toBe(404);
  });

  it('stellt mit dem Wiederherstellungscode einen neuen Passkey her, der Code gilt einmal', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    const replacement = await softPasskey();
    const options = await body(await call(env, 'POST', '/recover/options', { recoveryCode: created.recoveryCode }));
    expect(options.options.user.id).toBe(env.DB.sqlite.prepare('SELECT id FROM accounts').get()?.id);
    const recovered = await body(
      await call(env, 'POST', '/recover', { challengeToken: options.challengeToken, response: await replacement.register(options.options) }),
    );
    expect(recovered.recoveryCode).toMatch(/^ezr_/u);
    expect(recovered.recoveryCode).not.toBe(created.recoveryCode);
    expect(recovered.account.passkeys).toBe(2);
    expect((await call(env, 'POST', '/recover/options', { recoveryCode: created.recoveryCode })).status).toBe(404);

    const login = await body(await call(env, 'POST', '/login/options', {}));
    expect((await call(env, 'POST', '/login', { challengeToken: login.challengeToken, response: await replacement.authenticate(login.options) })).status).toBe(200);
  });

  it('erneuert den Token, dann gilt der alte nicht mehr', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    const renewed = await body(await call(env, 'POST', '/token', {}, created.session));
    expect(renewed.token).toMatch(/^ezk_/u);
    expect(renewed.token).not.toBe(created.token);
    const row = env.DB.sqlite.prepare('SELECT token_hint FROM accounts').get() as Json;
    expect(row.token_hint).toBe(`${String(renewed.token).slice(0, 10)}…`);
  });

  it('fügt einen zweiten Passkey hinzu und legt einen neuen Wiederherstellungscode an', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    const options = await body(await call(env, 'POST', '/passkeys/options', {}, created.session));
    const added = await body(
      await call(env, 'POST', '/passkeys', { challengeToken: options.challengeToken, response: await (await softPasskey()).register(options.options) }, created.session),
    );
    expect(added.account.passkeys).toBe(2);
    const code = await body(await call(env, 'POST', '/recovery-code', {}, created.session));
    expect(code.recoveryCode).toMatch(/^ezr_/u);
    expect((await call(env, 'POST', '/recover/options', { recoveryCode: created.recoveryCode })).status).toBe(404);
  });

  it('speichert erlaubte Webseiten als Host und lehnt Unsinn ab', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    const saved = await body(
      await call(env, 'PUT', '/allowed-hosts', { hosts: ['Lagekarte.Example.org', 'https://wiki.example.org/', '', 'lagekarte.example.org'] }, created.session),
    );
    expect(saved.account.allowedHosts).toEqual(['lagekarte.example.org', 'wiki.example.org']);
    expect((await call(env, 'PUT', '/allowed-hosts', { hosts: ['example.org/pfad'] }, created.session)).status).toBe(400);
    expect((await call(env, 'PUT', '/allowed-hosts', { hosts: 'example.org' }, created.session)).status).toBe(400);
    expect(normalizeHost('localhost:4321')).toBe('localhost:4321');
    expect(normalizeHost('user@example.org')).toBeNull();
  });

  it('löscht das Konto auf Wunsch mit allen Passkeys', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    expect((await call(env, 'DELETE', '', undefined, created.session)).status).toBe(200);
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get()).toEqual({ n: 0 });
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM passkeys').get()).toEqual({ n: 0 });
    expect((await call(env, 'GET', '', undefined, created.session)).status).toBe(401);
  });

  it(`löscht Konten nach ${String(RETENTION_DAYS)} Tagen ohne Nutzung, nicht früher`, async () => {
    const env = testEnv();
    await register(env, await softPasskey());
    await deleteUnusedAccounts(env.DB, '2027-06-28');
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get()).toEqual({ n: 1 });
    await deleteUnusedAccounts(env.DB, '2027-06-29');
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get()).toEqual({ n: 0 });
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM passkeys').get()).toEqual({ n: 0 });
  });

  it('verlangt eine gültige Sitzung und antwortet nur der eigenen Kontoseite', async () => {
    const env = testEnv();
    const created = await register(env, await softPasskey());
    expect((await call(env, 'GET', '')).status).toBe(401);
    expect((await call(env, 'GET', '', undefined, `${String(created.session)}x`)).status).toBe(401);
    const expired = new Date(NOW.getTime() + 31 * 60 * 1000);
    expect((await call(env, 'GET', '', undefined, created.session, expired)).status).toBe(401);
    const foreign = await handle(new Request(`${BASE}/login/options`, { method: 'POST', headers: { origin: 'https://evil.example' } }), env, NOW);
    expect(foreign.status).toBe(403);
    const preflight = await handle(new Request(BASE, { method: 'OPTIONS' }), env, NOW);
    expect(preflight.headers.get('access-control-allow-origin')).toBe(TEST_ORIGIN);
  });
});
