import { check, decodeSignParam, describe, draw, parse, renderSvg, renderTheme, type Sign } from '@einsatzzeichen/core';
import { McpServer, createMcpHandler, type CallToolResult } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

import { loadCatalog, searchCatalog, type CatalogSign, type IndexedSign } from './catalog.js';
import { TOKEN_PREFIX, sha256Hex } from './crypto.js';
import type { Env } from './env.js';
import { embedFonts, type FontFiles } from './fonts.js';
import { OPEN_CORS, json } from './http.js';
import { DAILY_LIMIT, RETENTION_DAYS, accountByTokenHash, countUse, utcDay, type AccountRow } from './store.js';
import { recordPoint } from './usage.js';

/**
 * Der MCP-Server der Web-API (ESZ-176): dieselben Zeichen für KI-Werkzeuge, im selben Worker,
 * mit demselben Token und demselben Topf von 1.000 Aufrufen am Tag (Ruben 31.12.2026: „gleiche
 * Limits“, „ein Topf“). Jeder Werkzeugaufruf zählt, auch das Suchen; Verbindungsaufbau und die
 * Liste der Werkzeuge zählen nicht.
 *
 * Zustandslos über Streamable HTTP: Jeder Aufruf baut den Server neu und vergisst ihn danach. Es
 * gibt keine Sitzungen und keine Durable Objects, also nichts, was im Gratis-Tarif fehlt. Das SDK
 * beantwortet die Fassung 2026-07-28 und ältere Clients (Handschlag mit `initialize`) gleich.
 */

export const MCP_PATH = '/mcp';

const SERVER_INFO = { name: 'einsatzzeichen', title: 'Einsatzzeichen', version: '1.0.0' };

const DOCS_URL = 'https://einsatzzeichen.rubeen.dev/docs/anleitungen/web-api/';
const ACCOUNT_PAGE = 'https://einsatzzeichen.rubeen.dev/api/account/';

const THEMES = ['reference', 'accessible-light', 'print-monochrome', 'dark'] as const;

const MCP_CORS: Readonly<Record<string, string>> = {
  ...OPEN_CORS,
  'access-control-allow-methods': 'POST, GET, DELETE, OPTIONS',
  'access-control-allow-headers':
    'authorization, content-type, accept, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id, last-event-id',
  'access-control-max-age': '86400',
};

const INSTRUCTIONS = [
  'Taktische Zeichen für den Bevölkerungsschutz nach DV 102 und BABZ 2025.',
  'search_signs findet Zeichen aus dem Katalog; render_sign zeichnet eine Beschreibung als SVG;',
  'explain_sign sagt, was eine Beschreibung zeigt und ob alles gezeichnet werden kann.',
  `Jeder Werkzeugaufruf zählt gegen ${String(DAILY_LIMIT)} am Tag je Token.`,
].join(' ');

/** Was der Aufruf war, für die Summen in Grafana: Werkzeug und Ergebnis, sonst nichts. */
interface Trace {
  tool?: string;
  outcome?: 'ok' | 'limit' | 'invalid' | 'error';
  /** Nur bei render_sign: Farben und Schrift, wie render.svg sie zählt. */
  theme?: string;
  font?: string;
}

/**
 * Ein GET öffnet bei älteren Clients einen Ereignisstrom, ein DELETE beendet eine Sitzung. Beides
 * gibt es zustandslos nicht, das SDK antwortet 405, und der Client macht ohne weiter. Das ist kein
 * ungültiger Aufruf, sondern der normale Ablauf.
 */
function protocolOutcome(method: string, status: number): 'ok' | 'invalid' {
  if (status < 400) return 'ok';
  return status === 405 && (method === 'GET' || method === 'DELETE') ? 'ok' : 'invalid';
}

function textResult(text: string, structured?: Record<string, unknown>): CallToolResult {
  return {
    content: [{ type: 'text', text }],
    ...(structured === undefined ? {} : { structuredContent: structured }),
  };
}

function errorResult(text: string): CallToolResult {
  return { content: [{ type: 'text', text }], isError: true };
}

/**
 * Liest eine Beschreibung, wie Menschen und Modelle sie haben: den Parameter aus einem
 * Baukasten-Link, den ganzen Link, das JSON `{"v":2,"sign":{…}}` oder nur das `sign`-Objekt.
 */
export function readSignInput(input: string | Record<string, unknown>): Sign {
  if (typeof input !== 'string') return parse(Object.hasOwn(input, 'v') ? input : { v: 2, sign: input });
  const value = input.trim();
  if (/^https?:\/\//u.test(value)) {
    const params = new URL(value).searchParams;
    const param = params.get('spec') ?? params.get('sign');
    if (param === null || param === '') throw new Error('Der Link enthält keine Beschreibung (?spec=…).');
    return decodeSignParam(param);
  }
  if (value.startsWith('{')) {
    const parsed: unknown = JSON.parse(value);
    return readSignInput(parsed as Record<string, unknown>);
  }
  return decodeSignParam(value);
}

function summary(sign: CatalogSign) {
  return {
    slug: sign.slug,
    title: sign.title,
    chapter: sign.chapter,
    ...(sign.synonyms.length === 0 ? {} : { synonyms: sign.synonyms }),
    sign: sign.signParam,
    builder: sign.links.builder,
  };
}

const signInput = z
  .union([z.string().min(1).max(8000), z.record(z.string(), z.unknown())])
  .describe(
    'Die Beschreibung des Zeichens: der Wert `sign` aus search_signs, ein Baukasten-Link, das JSON {"v":2,"sign":{…}} oder nur das sign-Objekt.',
  );

// Einmal je Isolat gebaut: zod-Schemata zu bauen kostet Rechenzeit, und der Gratis-Tarif hat 10 ms.
const SEARCH_INPUT = z.object({
  query: z.string().min(1).max(200).describe('Suchwörter, deutsch. Alle Wörter müssen passen.'),
  limit: z.number().int().min(1).max(25).default(10).describe('Höchstens so viele Treffer (1 bis 25).'),
});
const GET_INPUT = z.object({ slug: z.string().min(1).max(200).describe('Kürzel, z. B. „base-formation“.') });
const RENDER_INPUT = z.object({
  sign: signInput,
  theme: z.enum(THEMES).default('reference').describe('Farben: reference (Vorgabe), accessible-light, print-monochrome, dark.'),
  size: z.number().int().min(16).max(4096).optional().describe('Breite in Pixeln. Ohne Angabe skaliert das SVG frei.'),
  font: z
    .enum(['none', 'embed'])
    .default('none')
    .describe('none (Vorgabe): Schrift nicht eingebettet, das SVG bleibt klein. embed: Schrift steckt im Bild.'),
});
const EXPLAIN_INPUT = z.object({ sign: signInput });
const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function buildServer(env: Env, account: AccountRow, now: Date, fonts: FontFiles, trace: Trace): McpServer {
  const server = new McpServer(SERVER_INFO, { instructions: INSTRUCTIONS });

  /** Ein Aufruf aus dem gemeinsamen Topf; `null`, wenn er für heute leer ist. */
  async function take(tool: string): Promise<number | null> {
    trace.tool = tool;
    const used = await countUse(env.DB, account.id, utcDay(now));
    trace.outcome = used === null ? 'limit' : 'ok';
    return used;
  }

  const limitReached = () =>
    errorResult(`Heute sind die ${String(DAILY_LIMIT)} Aufrufe dieses Tokens aufgebraucht. Ab Mitternacht UTC geht es weiter.`);

  const invalid = (error: unknown) => {
    trace.outcome = 'invalid';
    return errorResult(`Die Beschreibung lässt sich nicht lesen: ${error instanceof Error ? error.message : String(error)}`);
  };

  server.registerTool(
    'search_signs',
    {
      title: 'Zeichen suchen',
      description:
        'Sucht taktische Zeichen im Katalog nach Name, Alltagsname, Kapitel oder Kennung, z. B. „Löschzug Feuerwehr“ oder „Betreuungsstelle“. Liefert je Treffer slug, Name und die Beschreibung `sign` für render_sign.',
      inputSchema: SEARCH_INPUT,
      annotations: READ_ONLY,
    },
    async ({ query, limit }) => {
      if ((await take('search_signs')) === null) return limitReached();
      let signs: readonly IndexedSign[];
      try {
        signs = await loadCatalog(env.ACCOUNT_ORIGIN);
      } catch (error) {
        trace.outcome = 'error';
        return errorResult(error instanceof Error ? error.message : String(error));
      }
      const hits = searchCatalog(signs, query, limit).map(summary);
      const text =
        hits.length === 0
          ? `Nichts gefunden für „${query}“. Andere oder weniger Wörter versuchen.`
          : hits.map((hit) => `${hit.title} (${hit.slug}, ${hit.chapter})\n  sign: ${hit.sign}`).join('\n');
      return textResult(text, { count: hits.length, signs: hits });
    },
  );

  server.registerTool(
    'get_sign',
    {
      title: 'Zeichen holen',
      description:
        'Holt ein Zeichen aus dem Katalog über seinen slug (aus search_signs): Name, Kapitel, Fundstelle, Vorlesetext, die Beschreibung als Objekt zum Abwandeln und Links zu SVG, PNG und Baukasten.',
      inputSchema: GET_INPUT,
      annotations: READ_ONLY,
    },
    async ({ slug }) => {
      if ((await take('get_sign')) === null) return limitReached();
      let signs: readonly IndexedSign[];
      try {
        signs = await loadCatalog(env.ACCOUNT_ORIGIN);
      } catch (error) {
        trace.outcome = 'error';
        return errorResult(error instanceof Error ? error.message : String(error));
      }
      const entry = signs.find((sign) => sign.slug === slug);
      if (entry === undefined) {
        trace.outcome = 'invalid';
        return errorResult(`Kein Zeichen mit dem slug „${slug}“. search_signs findet die richtigen.`);
      }
      const described = describe(decodeSignParam(entry.signParam));
      const detail = {
        slug: entry.slug,
        id: entry.id,
        title: entry.title,
        chapter: entry.chapter,
        ...(entry.sourceId === undefined ? {} : { sourceId: entry.sourceId }),
        synonyms: entry.synonyms,
        description: described.description,
        sign: entry.signParam,
        signObject: entry.sign,
        links: entry.links,
      };
      return textResult(
        `${entry.title} (${entry.chapter}${entry.sourceId === undefined ? '' : `, ${entry.sourceId}`})\n${described.description}\nsign: ${entry.signParam}\nSVG: ${entry.links.svg}\nBaukasten: ${entry.links.builder}`,
        detail,
      );
    },
  );

  server.registerTool(
    'render_sign',
    {
      title: 'Zeichen zeichnen',
      description:
        'Zeichnet eine Beschreibung als SVG, genau wie render.svg der Web-API. Gibt das SVG als Text zurück, dazu, ob etwas weggelassen wurde.',
      inputSchema: RENDER_INPUT,
      annotations: READ_ONLY,
    },
    async ({ sign: input, theme, size, font }) => {
      let sign: Sign;
      try {
        sign = readSignInput(input);
      } catch (error) {
        trace.tool = 'render_sign';
        return invalid(error);
      }
      if ((await take('render_sign')) === null) return limitReached();
      trace.theme = theme;
      trace.font = font;
      const drawn = draw(sign);
      const plain = renderSvg(drawn.drawing, { theme: renderTheme(theme), ...(size === undefined ? {} : { size }) });
      const svg = font === 'embed' ? embedFonts(plain, fonts) : plain;
      const omitted = drawn.omitted.map((omission) => ({ field: omission.field, value: omission.value, why: omission.why }));
      const note =
        omitted.length === 0
          ? `Vollständig gezeichnet (${drawn.fidelity}).`
          : `Vereinfacht, weggelassen: ${omitted.map((entry) => `${entry.field} „${entry.value}“ (${entry.why})`).join('; ')}`;
      return textResult(`${note}\n\n${svg}`, { fidelity: drawn.fidelity, omitted, svg });
    },
  );

  server.registerTool(
    'explain_sign',
    {
      title: 'Zeichen erklären',
      description:
        'Sagt in Worten, was eine Beschreibung zeigt, und prüft sie streng: ob jede Angabe gezeichnet werden kann und welche Regel sonst widerspricht. Hilft, ein selbst gebautes Zeichen zu prüfen.',
      inputSchema: EXPLAIN_INPUT,
      annotations: READ_ONLY,
    },
    async ({ sign: input }) => {
      let sign: Sign;
      try {
        sign = readSignInput(input);
      } catch (error) {
        trace.tool = 'explain_sign';
        return invalid(error);
      }
      if ((await take('explain_sign')) === null) return limitReached();
      const described = describe(sign);
      const checked = check(sign);
      const issues = checked.ok
        ? []
        : checked.issues.map((issue) => ({
            ...(issue.field === undefined ? {} : { field: issue.field }),
            title: issue.title,
            message: issue.message,
          }));
      const verdict = checked.ok
        ? `Gültig, wird vollständig gezeichnet (${checked.fidelity}).`
        : `Nicht vollständig zeichenbar:\n${issues.map((issue) => `- ${issue.title}: ${issue.message}`).join('\n')}`;
      return textResult(`${described.title}\n${described.description}\n\n${verdict}`, {
        title: described.title,
        description: described.description,
        ok: checked.ok,
        ...(checked.ok ? { fidelity: checked.fidelity } : { issues }),
      });
    },
  );

  return server;
}

function unauthorized(message: string): Response {
  return json(
    401,
    { jsonrpc: '2.0', error: { code: -32001, message } },
    { ...MCP_CORS, 'www-authenticate': 'Bearer realm="einsatzzeichen"' },
  );
}

export async function handleMcp(request: Request, env: Env, now: Date, fonts: FontFiles): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: MCP_CORS });

  const header = request.headers.get('authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length).trim() : '';
  if (!token.startsWith(TOKEN_PREFIX)) {
    recordPoint(env.USAGE, 'mcp:connect', 'denied', 401);
    return unauthorized(`Ohne Token geht es nicht: Authorization: Bearer ezk_…. Kostenlos anlegen: ${ACCOUNT_PAGE}`);
  }
  const account = await accountByTokenHash(env.DB, await sha256Hex(token));
  if (account === null) {
    recordPoint(env.USAGE, 'mcp:connect', 'denied', 401);
    return unauthorized(
      `Dieser Token ist unbekannt oder wurde nach ${String(RETENTION_DAYS)} Tagen ohne Nutzung gelöscht. Neuen anlegen: ${ACCOUNT_PAGE}`,
    );
  }

  const trace: Trace = {};
  const handler = createMcpHandler(() => buildServer(env, account, now, fonts, trace));
  let response: Response;
  try {
    response = await handler.fetch(request);
  } finally {
    await handler.close();
  }
  recordPoint(
    env.USAGE,
    trace.tool === undefined ? 'mcp:protocol' : `mcp:${trace.tool}`,
    trace.outcome ?? protocolOutcome(request.method, response.status),
    response.status,
    trace.theme,
    trace.font,
  );
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(MCP_CORS)) headers.set(name, value);
  headers.set('x-content-type-options', 'nosniff');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export { DOCS_URL as MCP_DOCS_URL };
