import { encodeSignParam } from '@einsatzzeichen/core';
import type { Sign } from '@einsatzzeichen/schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import worker, { MAX_SIGN_PARAM_LENGTH, handle } from './index.js';
import { DAILY_LIMIT } from './store.js';
import { TEST_ORIGIN, softPasskey, testEnv } from './testing.js';

const BASE = 'https://api.example.test';
const NOW = new Date('2026-12-31T22:00:00Z');
const SIGN: Sign = { kind: 'formation', organization: 'feuerwehr', head: 'gruppe' } as Sign;
const PARAM = encodeURIComponent(encodeSignParam(SIGN));

type Env = ReturnType<typeof testEnv>;

async function account(env: Env): Promise<{ token: string; session: string }> {
  const headers = { origin: TEST_ORIGIN, 'content-type': 'application/json' };
  const options = (await (
    await handle(new Request(`${BASE}/v1/account/register/options`, { method: 'POST', headers, body: '{"turnstile":"ok"}' }), env, NOW)
  ).json()) as { options: { challenge: string; user: { id: string } }; challengeToken: string };
  const response = await (await softPasskey()).register(options.options);
  const created = await handle(
    new Request(`${BASE}/v1/account/register`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ challengeToken: options.challengeToken, response }),
    }),
    env,
    NOW,
  );
  return (await created.json()) as { token: string; session: string };
}

let env: Env;
let token: string;

function get(path: string, init?: RequestInit, now = NOW): Promise<Response> {
  return handle(new Request(`${BASE}${path}`, init), env, now);
}

function render(query: string, init?: RequestInit): Promise<Response> {
  return get(`/v1/render.svg?sign=${PARAM}&key=${token}${query}`, init);
}

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({ success: true }))));
  env = testEnv();
  ({ token } = await account(env));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('render.svg', () => {
  it('zeichnet eine Beschreibung aus dem Baukasten als SVG', async () => {
    const response = await render('');
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('cache-control')).toBe('private, max-age=86400');
    expect(response.headers.get('x-einsatzzeichen-fidelity')).toBeTruthy();
    expect(response.headers.get('x-ratelimit-remaining')).toBe(String(DAILY_LIMIT - 1));
    const body = await response.text();
    expect(body.startsWith('<svg')).toBe(true);
    expect(body).not.toContain('<script');
  });

  it('nimmt den Token auch im Kopf, spec statt sign und den Pfad unter /api', async () => {
    const headers = { authorization: `Bearer ${token}` };
    expect((await get(`/v1/render.svg?spec=${PARAM}`, { headers })).status).toBe(200);
    expect((await get(`/api/v1/render.svg?sign=${PARAM}`, { headers })).status).toBe(200);
  });

  it('setzt size als Pixelbreite und lehnt Unsinn ab', async () => {
    expect(await (await render('&size=128')).text()).toContain('width="128"');
    expect((await render('&size=3')).status).toBe(400);
    expect((await render('&size=abc')).status).toBe(400);
  });

  it('zeichnet in jedem Farbprofil und lehnt ein unbekanntes ab', async () => {
    for (const theme of ['reference', 'accessible-light', 'print-monochrome', 'dark']) {
      expect((await render(`&theme=${theme}`)).status).toBe(200);
    }
    expect((await render('&theme=neon')).status).toBe(400);
  });

  it('antwortet 400 ohne oder mit kaputter Beschreibung, 414 bei zu langer, und zählt das nicht', async () => {
    const missing = await get(`/v1/render.svg?key=${token}`);
    expect(missing.status).toBe(400);
    expect(await missing.text()).toContain('sign=');
    expect((await get(`/v1/render.svg?sign=%7B%7B%7B&key=${token}`)).status).toBe(400);
    expect((await get(`/v1/render.svg?sign=${'a'.repeat(MAX_SIGN_PARAM_LENGTH + 1)}&key=${token}`)).status).toBe(414);
    expect(env.DB.sqlite.prepare('SELECT usage_count FROM accounts').get()).toEqual({ usage_count: 0 });
  });

  it('schickt bei HEAD nur den Kopf', async () => {
    const response = await render('', { method: 'HEAD' });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });
});

describe('Token', () => {
  it('verlangt einen Token und erkennt einen unbekannten oder gelöschten', async () => {
    const without = await get(`/v1/render.svg?sign=${PARAM}`);
    expect(without.status).toBe(401);
    expect(await without.text()).toContain('/api/account/');
    const unknown = await get(`/v1/render.svg?sign=${PARAM}&key=ezk_unbekannt`);
    expect(unknown.status).toBe(401);
    expect(await unknown.text()).toContain('180 Tagen ohne Nutzung gelöscht');
  });

  it(`hört nach ${String(DAILY_LIMIT)} Bildern am Tag auf und zählt um Mitternacht UTC neu`, async () => {
    env.DB.sqlite.prepare('UPDATE accounts SET usage_day = ?, usage_count = ?').run('2026-12-31', DAILY_LIMIT - 1);
    expect((await render('')).headers.get('x-ratelimit-remaining')).toBe('0');
    const over = await render('');
    expect(over.status).toBe(429);
    expect(over.headers.get('retry-after')).toBe(String(2 * 60 * 60));
    expect(env.DB.sqlite.prepare('SELECT usage_count FROM accounts').get()).toEqual({ usage_count: DAILY_LIMIT });

    const nextDay = await get(`/v1/render.svg?sign=${PARAM}&key=${token}`, undefined, new Date('2027-01-01T00:00:05Z'));
    expect(nextDay.status).toBe(200);
    expect(nextDay.headers.get('x-ratelimit-remaining')).toBe(String(DAILY_LIMIT - 1));
    expect(env.DB.sqlite.prepare('SELECT last_used_day FROM accounts').get()).toEqual({ last_used_day: '2027-01-01' });
  });

  it('lässt einen Token in der Adresse nur von erlaubten Webseiten zu, im Kopf immer', async () => {
    env.DB.sqlite.prepare('UPDATE accounts SET allowed_hosts = ?').run('["lagekarte.example.org"]');
    expect((await render('', { headers: { referer: 'https://lagekarte.example.org/karte' } })).status).toBe(200);
    expect((await render('', { headers: { referer: 'https://fremd.example.org/' } })).status).toBe(403);
    expect((await render('')).status).toBe(403);
    expect((await get(`/v1/render.svg?sign=${PARAM}`, { headers: { authorization: `Bearer ${token}` } })).status).toBe(200);
    expect(env.DB.sqlite.prepare('SELECT usage_count FROM accounts').get()).toEqual({ usage_count: 2 });
  });
});

describe('übrige Adressen', () => {
  it('beschreibt sich unter / und /v1 als JSON', async () => {
    for (const path of ['/', '/v1']) {
      const response = await get(path);
      expect(response.status).toBe(200);
      expect(((await response.json()) as { version: string }).version).toBe('v1');
    }
  });

  it('antwortet 404 auf Unbekanntes, 405 auf POST, 204 auf OPTIONS', async () => {
    expect((await get('/v2/render.svg')).status).toBe(404);
    expect((await get('/v1/render.svg', { method: 'POST' })).status).toBe(405);
    const preflight = await get('/v1/render.svg', { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toContain('GET');
    expect(preflight.headers.get('access-control-allow-headers')).toContain('authorization');
  });

  it('reicht fetch an handle durch und löscht im täglichen Lauf alte Konten', async () => {
    expect((await worker.fetch(new Request(`${BASE}/v1`), env)).status).toBe(200);
    await worker.scheduled({ scheduledTime: Date.parse('2027-06-29T03:17:00Z') }, env);
    expect(env.DB.sqlite.prepare('SELECT COUNT(*) AS n FROM accounts').get()).toEqual({ n: 0 });
  });

  it('zählt Aufrufe für Grafana nur als Summen, ohne Konto, Token oder Zeichen', async () => {
    const points: { indexes?: string[]; blobs?: string[]; doubles?: number[] }[] = [];
    const counted = { ...env, USAGE: { writeDataPoint: (point: (typeof points)[number]) => points.push(point) } };
    await worker.fetch(new Request(`${BASE}/v1/render.svg?sign=${PARAM}&key=${token}&theme=dark`), counted);
    await worker.fetch(new Request(`${BASE}/v1/render.svg?sign=${PARAM}&key=ezk_falsch`), counted);
    await worker.fetch(new Request(`${BASE}/v1/account/login/options`, { method: 'POST', headers: { origin: TEST_ORIGIN } }), counted);
    expect(points).toEqual([
      { indexes: ['render'], blobs: ['render', 'ok', '200', 'dark', 'embed'], doubles: [1] },
      { indexes: ['render'], blobs: ['render', 'denied', '401', 'reference', 'embed'], doubles: [1] },
      { indexes: ['account:login:options'], blobs: ['account:login:options', 'ok', '200', '', ''], doubles: [1] },
    ]);
    expect(JSON.stringify(points)).not.toContain(token);
    expect(JSON.stringify(points)).not.toContain(PARAM);
  });

  it('hält im täglichen Lauf die Kontozahlen des Vortags fest', async () => {
    const points: { blobs?: string[]; doubles?: number[] }[] = [];
    await render('');
    await render('');
    await worker.scheduled(
      { scheduledTime: Date.parse('2027-01-01T03:17:00Z') },
      { ...env, USAGE: { writeDataPoint: (point: (typeof points)[number]) => points.push(point) } },
    );
    // Konten 1, aktiv 1, neu 1, gelöscht 0, Bilder 2 (am 31.12., dem Vortag des Laufs)
    expect(points).toEqual([{ indexes: ['daily'], blobs: ['daily', '2026-12-31'], doubles: [1, 1, 1, 0, 2] }]);
  });
});
