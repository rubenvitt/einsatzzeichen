import { decodeSignParam, draw, isRenderThemeId, renderSvg, renderTheme } from '@einsatzzeichen/core';

import { handleAccount } from './account.js';
import { TOKEN_PREFIX, sha256Hex } from './crypto.js';
import type { Env } from './env.js';
import { embedFonts, type FontFiles } from './fonts.js';
import { OPEN_CORS, SECURITY_HEADERS, json, text } from './http.js';
import { MCP_PATH, handleMcp } from './mcp.js';
import {
  DAILY_LIMIT,
  RETENTION_DAYS,
  accountByTokenHash,
  countUse,
  deleteUnusedAccounts,
  parseHosts,
  secondsUntilNextUtcDay,
  utcDay,
} from './store.js';
import { dailyCounts, recordCall, recordDaily } from './usage.js';

/**
 * Die Web-API als Cloudflare Worker (ESZ-176): jedes Zeichen, das der Baukasten bauen kann, als
 * SVG unter einer Adresse. Kostenlos, mit einem Token aus einem Konto, das nur einen Passkey kennt.
 *
 * Der Katalog selbst liegt als statische Dateien auf der Website (`/api/v1/catalog.json`,
 * `/zeichen/<slug>.svg|png`), offen und ohne Token: Dateien kosten nichts und zählen gegen kein
 * Kontingent. Hier läuft nur, was eine Rechnung braucht: ein frei zusammengesetztes Zeichen.
 *
 * Der Worker hat kein eigenes Wissen über Zeichen: Er liest die Beschreibung mit
 * `decodeSignParam`, zeichnet mit `draw()` (das nie wirft und weglässt, was nicht geht) und gibt
 * `renderSvg` aus. Was weggelassen wurde, steht im Antwortkopf.
 *
 * Läuft auf einem eigenen, kostenlosen Cloudflare-Konto (Ruben 31.12.2026): Das Tageskontingent
 * gilt je Konto, und ist es voll, fällt nur die API bis Mitternacht UTC aus.
 */

export const API_VERSION = 'v1';

/** Länger ist keine Beschreibung aus dem Baukasten; alles darüber ist kein Zeichen. */
export const MAX_SIGN_PARAM_LENGTH = 8000;

/** Pixelbreite, wenn `size` gesetzt ist. Ohne `size` skaliert das SVG frei. */
export const MIN_SIZE_PX = 16;
export const MAX_SIZE_PX = 4096;

const DOCS_URL = 'https://einsatzzeichen.rubeen.dev/docs/anleitungen/web-api/';

const ACCOUNT_PAGE = 'https://einsatzzeichen.rubeen.dev/api/account/';

/** Ein SVG direkt im Browser geöffnet darf nichts nachladen und kein Skript ausführen. */
const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

const RENDER_PATHS = new Set([`/${API_VERSION}/render.svg`, `/api/${API_VERSION}/render.svg`]);
const INDEX_PATHS = new Set(['/', `/${API_VERSION}`, `/${API_VERSION}/`]);
const ACCOUNT_PREFIX = `/${API_VERSION}/account`;

const open = (status: number, body: string, extra: Record<string, string> = {}) =>
  text(status, body, { ...OPEN_CORS, ...extra });

export async function handle(
  request: Request,
  env: Env,
  now: Date = new Date(),
  fonts: FontFiles = {},
): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === MCP_PATH) return handleMcp(request, env, now, fonts);
  if (url.pathname === ACCOUNT_PREFIX || url.pathname.startsWith(`${ACCOUNT_PREFIX}/`)) {
    return handleAccount(request, env, now, url.pathname.slice(ACCOUNT_PREFIX.length));
  }
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...OPEN_CORS,
        'access-control-allow-methods': 'GET, HEAD, OPTIONS',
        'access-control-allow-headers': 'authorization',
        'access-control-max-age': '86400',
      },
    });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return open(405, 'Nur GET und HEAD.', { allow: 'GET, HEAD, OPTIONS' });
  }
  if (INDEX_PATHS.has(url.pathname)) {
    return json(
      200,
      {
        name: 'Einsatzzeichen Web-API',
        version: API_VERSION,
        docs: DOCS_URL,
        account: ACCOUNT_PAGE,
        render: `${url.origin}/${API_VERSION}/render.svg?sign=<Beschreibung aus dem Baukasten-Link>&key=<Token>`,
        mcp: `${url.origin}${MCP_PATH}`,
        themes: ['reference', 'accessible-light', 'print-monochrome', 'dark'],
        dailyLimit: DAILY_LIMIT,
      },
      { ...OPEN_CORS, 'cache-control': 'public, max-age=3600' },
    );
  }
  if (!RENDER_PATHS.has(url.pathname)) return open(404, `Unbekannte Adresse. Doku: ${DOCS_URL}`);
  return renderResponse(request, url.searchParams, env, now, fonts);
}

interface PresentedToken {
  readonly token: string;
  /** Aus der Adresse (`?key=`), also aus einer Webseite: dann gilt die Liste erlaubter Webseiten. */
  readonly inAddress: boolean;
}

function presentedToken(request: Request, params: URLSearchParams): PresentedToken | null {
  const header = request.headers.get('authorization') ?? '';
  if (header.startsWith('Bearer ')) return { token: header.slice('Bearer '.length).trim(), inAddress: false };
  const key = params.get('key');
  return key === null || key === '' ? null : { token: key, inAddress: true };
}

/** Host der Seite, aus der eine Anfrage kommt (`Origin`, sonst `Referer`), oder `null`. */
function callingHost(request: Request): string | null {
  for (const name of ['origin', 'referer']) {
    const value = request.headers.get(name);
    if (value === null || value === '' || value === 'null') continue;
    try {
      return new URL(value).host;
    } catch {
      continue;
    }
  }
  return null;
}

async function renderResponse(
  request: Request,
  params: URLSearchParams,
  env: Env,
  now: Date,
  fonts: FontFiles,
): Promise<Response> {
  const presented = presentedToken(request, params);
  if (presented === null || !presented.token.startsWith(TOKEN_PREFIX)) {
    return open(401, `Ohne Token geht es nicht: &key=… oder Authorization: Bearer …. Kostenlos anlegen: ${ACCOUNT_PAGE}`);
  }

  // `spec` ist der Name im Baukasten-Link; wer die Adresse von dort kopiert, soll nichts umbenennen müssen.
  const param = params.get('sign') ?? params.get('spec');
  if (param === null || param === '') {
    return open(400, 'Es fehlt die Beschreibung: ?sign=… (aus dem Baukasten mit „Link kopieren“).');
  }
  if (param.length > MAX_SIGN_PARAM_LENGTH) {
    return open(414, `Die Beschreibung ist länger als ${String(MAX_SIGN_PARAM_LENGTH)} Zeichen.`);
  }
  const themeId = params.get('theme') ?? 'reference';
  if (!isRenderThemeId(themeId)) {
    return open(400, `Unbekanntes theme „${themeId}“. Erlaubt: reference, accessible-light, print-monochrome, dark.`);
  }
  const sizeParam = params.get('size');
  let size: number | undefined;
  if (sizeParam !== null) {
    size = Number(sizeParam);
    if (!Number.isInteger(size) || size < MIN_SIZE_PX || size > MAX_SIZE_PX) {
      return open(400, `size muss eine ganze Zahl von ${String(MIN_SIZE_PX)} bis ${String(MAX_SIZE_PX)} sein.`);
    }
  }
  const font = params.get('font') ?? 'embed';
  if (font !== 'embed' && font !== 'none') {
    return open(400, 'font ist embed (Vorgabe: Schrift steckt im Bild) oder none (die Seite bringt sie selbst mit).');
  }
  let sign: ReturnType<typeof decodeSignParam>;
  try {
    sign = decodeSignParam(param);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return open(400, `Die Beschreibung lässt sich nicht lesen: ${reason}`);
  }

  const account = await accountByTokenHash(env.DB, await sha256Hex(presented.token));
  if (account === null) {
    return open(
      401,
      `Dieser Token ist unbekannt oder wurde nach ${String(RETENTION_DAYS)} Tagen ohne Nutzung gelöscht. Neuen anlegen: ${ACCOUNT_PAGE}`,
    );
  }
  const allowedHosts = parseHosts(account.allowed_hosts);
  if (presented.inAddress && allowedHosts.length > 0) {
    const host = callingHost(request);
    if (host === null || !allowedHosts.includes(host)) {
      return open(403, 'Dieser Token ist nur für bestimmte Webseiten freigegeben. Programme schicken ihn als Authorization: Bearer ….');
    }
  }
  const used = await countUse(env.DB, account.id, utcDay(now));
  if (used === null) {
    return open(429, `Heute sind die ${String(DAILY_LIMIT)} Aufrufe dieses Tokens aufgebraucht (Bilder und MCP zusammen). Ab Mitternacht UTC geht es weiter.`, {
      'retry-after': String(secondsUntilNextUtcDay(now)),
      'x-ratelimit-limit': String(DAILY_LIMIT),
      'x-ratelimit-remaining': '0',
    });
  }

  const drawn = draw(sign);
  const plain = renderSvg(drawn.drawing, {
    theme: renderTheme(themeId),
    ...(size === undefined ? {} : { size }),
  });
  const svg = font === 'embed' ? embedFonts(plain, fonts) : plain;
  const omitted = [...new Set(drawn.omitted.map((omission) => omission.field))];
  return new Response(request.method === 'HEAD' ? null : svg, {
    headers: {
      ...SECURITY_HEADERS,
      ...OPEN_CORS,
      'content-type': 'image/svg+xml; charset=utf-8',
      'content-security-policy': SVG_CSP,
      // Der Browser darf das Bild einen Tag behalten: Wer eine Seite oft öffnet, zählt jedes Zeichen nur einmal.
      'cache-control': 'private, max-age=86400',
      'x-ratelimit-limit': String(DAILY_LIMIT),
      'x-ratelimit-remaining': String(DAILY_LIMIT - used),
      'x-einsatzzeichen-fidelity': drawn.fidelity,
      ...(omitted.length === 0 ? {} : { 'x-einsatzzeichen-omitted': omitted.join(', ') }),
    },
  });
}

interface ScheduledController {
  readonly scheduledTime: number;
}

/** Der Worker; `worker.ts` reicht die Schriftdateien herein, die Tests kommen ohne aus. */
export function createWorker(fonts: FontFiles = {}) {
  return {
    async fetch(request: Request, env: Env): Promise<Response> {
      const response = await handle(request, env, new Date(), fonts);
      // MCP zählt selbst, je Werkzeug (mcp.ts).
      if (new URL(request.url).pathname !== MCP_PATH) recordCall(env.USAGE, request, response.status);
      return response;
    },
    /**
     * Täglicher Lauf (Cron in wrangler.jsonc): Konten ohne Nutzung seit 180 Tagen löschen, dann die
     * Kontozahlen des Vortags für Grafana festhalten.
     */
    async scheduled(controller: ScheduledController, env: Env): Promise<void> {
      const today = utcDay(new Date(controller.scheduledTime));
      const deleted = await deleteUnusedAccounts(env.DB, today);
      recordDaily(env.USAGE, await dailyCounts(env.DB, today), deleted);
    },
  };
}

export default createWorker();
