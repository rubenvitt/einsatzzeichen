import { encodeSignParam } from '@einsatzzeichen/core';
import type { Sign } from '@einsatzzeichen/schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { catalogUrl, forgetCatalog, type CatalogSign } from './catalog.js';
import type { AnalyticsEngineDataset } from './env.js';
import { handle } from './index.js';
import { readSignInput } from './mcp.js';
import { DAILY_LIMIT } from './store.js';
import { TEST_ORIGIN, softPasskey, testEnv } from './testing.js';

const BASE = 'https://api.example.test';
const NOW = new Date('2026-12-31T22:00:00Z');
const SIGN: Sign = { kind: 'formation', organization: 'feuerwehr', head: 'gruppe' } as Sign;
const PARAM = encodeSignParam(SIGN);
const LEGACY = '2025-11-25';
const MODERN = '2026-07-28';

const CATALOG: CatalogSign[] = [
  {
    slug: 'base-formation',
    id: 'base.formation',
    title: 'Taktische Formation',
    origin: 'catalog-entry',
    chapter: 'Kapitel 1',
    sourceId: 'bbk-babz-2025:1.1',
    synonyms: [],
    sign: { kind: 'formation' },
    signParam: encodeSignParam({ kind: 'formation' } as Sign),
    links: { svg: 's', png: 'p', page: 'g', builder: 'b' },
  },
  {
    slug: 'loeschzug',
    id: 'recipe.loeschzug',
    title: 'Löschzug Feuerwehr',
    origin: 'composition-recipe',
    chapter: 'Kapitel 2',
    synonyms: ['LZ'],
    sign: SIGN,
    signParam: PARAM,
    links: { svg: 's', png: 'p', page: 'g', builder: 'b' },
  },
];

type Env = ReturnType<typeof testEnv>;
let env: Env;
let token: string;
let points: { indexes?: string[]; blobs?: string[] }[];
let catalogFetches: number;

async function account(): Promise<string> {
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
  return ((await created.json()) as { token: string }).token;
}

/** Ein JSON-RPC-Aufruf wie von einem Client der Fassung 2025 (nach `initialize`, ohne Sitzung). */
function rpc(method: string, params: Record<string, unknown> = {}, key: string | null = token): Promise<Response> {
  return handle(
    new Request(`${BASE}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': LEGACY,
        ...(key === null ? {} : { authorization: `Bearer ${key}` }),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }),
    env,
    NOW,
  );
}

/** Ältere Clients bekommen die Antwort als Ereignisstrom, neuere als JSON; beides liest sich hier gleich. */
async function body<T>(response: Response): Promise<T> {
  const text = await response.text();
  if (!(response.headers.get('content-type') ?? '').startsWith('text/event-stream')) return JSON.parse(text) as T;
  const data = text.split('\n').find((line) => line.startsWith('data: '));
  return JSON.parse(data?.slice('data: '.length) ?? 'null') as T;
}

interface ToolResult {
  content: { type: string; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

async function call(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  const response = await rpc('tools/call', { name, arguments: args });
  expect(response.status).toBe(200);
  return (await body<{ result: ToolResult }>(response)).result;
}

function usageCount(): number {
  return Number(env.DB.sqlite.prepare('SELECT usage_count FROM accounts').get()?.usage_count ?? 0);
}

beforeEach(async () => {
  forgetCatalog();
  catalogFetches = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn((input: RequestInfo | URL) => {
      const url = String(input instanceof Request ? input.url : input);
      if (url === `${TEST_ORIGIN}/api/v1/catalog.json`) {
        catalogFetches += 1;
        return Promise.resolve(Response.json({ signs: CATALOG }));
      }
      return Promise.resolve(Response.json({ success: true }));
    }),
  );
  points = [];
  const usage: AnalyticsEngineDataset = { writeDataPoint: (point) => points.push(point) };
  env = testEnv({ USAGE: usage });
  token = await account();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('MCP', () => {
  it('beantwortet den Handschlag älterer Clients und nennt vier Werkzeuge', async () => {
    const init = await rpc('initialize', {
      protocolVersion: LEGACY,
      capabilities: {},
      clientInfo: { name: 'test', version: '1' },
    });
    expect(init.status).toBe(200);
    const initBody = await body<{ result: { protocolVersion: string; serverInfo: { name: string } } }>(init);
    expect(initBody.result.protocolVersion).toBe(LEGACY);
    expect(initBody.result.serverInfo.name).toBe('einsatzzeichen');

    const list = await body<{ result: { tools: { name: string }[] } }>(await rpc('tools/list'));
    expect(list.result.tools.map((tool) => tool.name).sort()).toEqual(['explain_sign', 'get_sign', 'render_sign', 'search_signs']);
    expect(usageCount()).toBe(0);
  });

  it('spricht auch die zustandslose Fassung 2026-07-28', async () => {
    const response = await handle(
      new Request(`${BASE}/mcp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/json, text/event-stream',
          'mcp-protocol-version': MODERN,
          'mcp-method': 'tools/list',
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 7,
          method: 'tools/list',
          params: {
            _meta: {
              'io.modelcontextprotocol/protocolVersion': MODERN,
              'io.modelcontextprotocol/clientCapabilities': {},
            },
          },
        }),
      }),
      env,
      NOW,
    );
    expect(response.status).toBe(200);
    const modern = await body<{ result: { tools: unknown[] } }>(response);
    expect(modern.result.tools).toHaveLength(4);
  });

  it('lässt ohne oder mit falschem Token nicht hinein', async () => {
    const missing = await rpc('tools/list', {}, null);
    expect(missing.status).toBe(401);
    expect(missing.headers.get('www-authenticate')).toContain('Bearer');
    expect(missing.headers.get('access-control-allow-origin')).toBe('*');
    expect((await rpc('tools/list', {}, 'ezk_falsch')).status).toBe(401);
    expect(points.map((point) => point.blobs?.slice(0, 2))).toEqual([
      ['mcp:connect', 'denied'],
      ['mcp:connect', 'denied'],
    ]);
  });

  it('sucht im Katalog der Website und zählt den Aufruf', async () => {
    const result = await call('search_signs', { query: 'loschzug' });
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toMatchObject({ count: 1, signs: [{ slug: 'loeschzug', sign: PARAM }] });
    expect(usageCount()).toBe(1);
    await call('search_signs', { query: 'formation' });
    expect(catalogFetches).toBe(1);
    expect(points.at(-1)?.blobs?.slice(0, 2)).toEqual(['mcp:search_signs', 'ok']);
  });

  it('holt ein Zeichen mit Vorlesetext', async () => {
    const result = await call('get_sign', { slug: 'loeschzug' });
    expect(result.structuredContent).toMatchObject({ slug: 'loeschzug', sign: PARAM, signObject: SIGN });
    expect(String(result.structuredContent?.description)).not.toBe('');
    const missing = await call('get_sign', { slug: 'gibt-es-nicht' });
    expect(missing.isError).toBe(true);
  });

  it('zeichnet eine Beschreibung als SVG, ohne Schrift', async () => {
    const result = await call('render_sign', { sign: PARAM });
    const svg = String(result.structuredContent?.svg);
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).not.toContain('@font-face');
    expect(result.structuredContent?.fidelity).toBeDefined();
    expect(points.at(-1)?.blobs).toEqual(['mcp:render_sign', 'ok', '200', 'reference', 'none']);
  });

  it('zählt den 405 auf GET (kein Ereignisstrom ohne Sitzung) nicht als ungültig', async () => {
    const response = await handle(
      new Request(`${BASE}/mcp`, { headers: { authorization: `Bearer ${token}`, accept: 'text/event-stream' } }),
      env,
      NOW,
    );
    expect(response.status).toBe(405);
    expect(points.at(-1)?.blobs?.slice(0, 3)).toEqual(['mcp:protocol', 'ok', '405']);
  });

  it('erklärt eine Beschreibung und nennt Widersprüche', async () => {
    const result = await call('explain_sign', { sign: { kind: 'formation', organization: 'feuerwehr' } });
    expect(result.structuredContent).toMatchObject({ ok: true });
    expect(String(result.structuredContent?.description)).not.toBe('');
    const broken = await call('explain_sign', { sign: 'kein-gueltiger-parameter' });
    expect(broken.isError).toBe(true);
    expect(points.at(-1)?.blobs?.slice(0, 2)).toEqual(['mcp:explain_sign', 'invalid']);
  });

  it('teilt den Topf mit render.svg: an der Grenze gibt es einen Fehler statt eines Ergebnisses', async () => {
    env.DB.sqlite.prepare('UPDATE accounts SET usage_day = ?, usage_count = ?').run('2026-12-31', DAILY_LIMIT);
    const result = await call('search_signs', { query: 'formation' });
    expect(result.isError).toBe(true);
    expect(result.content[0]?.text).toContain('aufgebraucht');
    expect(points.at(-1)?.blobs?.slice(0, 2)).toEqual(['mcp:search_signs', 'limit']);
    const image = await handle(
      new Request(`${BASE}/v1/render.svg?sign=${encodeURIComponent(PARAM)}&key=${token}`),
      env,
      NOW,
    );
    expect(image.status).toBe(429);
  });

  it('beantwortet den CORS-Vorabruf', async () => {
    const response = await handle(new Request(`${BASE}/mcp`, { method: 'OPTIONS' }), env, NOW);
    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-headers')).toContain('mcp-protocol-version');
  });
});

describe('readSignInput', () => {
  it('liest Parameter, Baukasten-Link, Hülle und nacktes Objekt gleich', () => {
    const expected = readSignInput(PARAM);
    expect(readSignInput(`https://einsatzzeichen.rubeen.dev/builder/?spec=${encodeURIComponent(PARAM)}`)).toEqual(expected);
    expect(readSignInput(JSON.stringify({ v: 2, sign: SIGN }))).toEqual(expected);
    expect(readSignInput(SIGN as unknown as Record<string, unknown>)).toEqual(expected);
  });
});

describe('catalogUrl', () => {
  it('schneidet Schrägstriche am Ende ab, auch sehr viele', () => {
    expect(catalogUrl('https://example.org')).toBe('https://example.org/api/v1/catalog.json');
    expect(catalogUrl('https://example.org///')).toBe('https://example.org/api/v1/catalog.json');
    expect(catalogUrl(`https://example.org${'/'.repeat(100_000)}`)).toBe('https://example.org/api/v1/catalog.json');
  });
});
