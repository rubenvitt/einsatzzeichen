import { decodeSignParam, draw, isRenderThemeId, renderSvg, renderTheme } from '@einsatzzeichen/core';

/**
 * Die Web-API als Cloudflare Worker (ESZ-176): jedes Zeichen, das der Baukasten bauen kann, als
 * SVG unter einer Adresse. Kostenlos, ohne Schlüssel, ohne Protokoll.
 *
 * Der Katalog selbst liegt als statische Dateien auf der Website (`/api/v1/catalog.json`,
 * `/zeichen/<slug>.svg|png`) und braucht diesen Worker nicht. Hier läuft nur, was eine Rechnung
 * braucht: ein frei zusammengesetztes Zeichen.
 *
 * Der Worker hat kein eigenes Wissen: Er liest die Beschreibung mit `decodeSignParam`, zeichnet
 * mit `draw()` (das nie wirft und weglässt, was nicht geht) und gibt `renderSvg` aus. Was
 * weggelassen wurde, steht im Antwortkopf.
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

const COMMON_HEADERS: Readonly<Record<string, string>> = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers': 'x-einsatzzeichen-fidelity, x-einsatzzeichen-omitted',
  'x-content-type-options': 'nosniff',
};

/** Ein SVG direkt im Browser geöffnet darf nichts nachladen und kein Skript ausführen. */
const SVG_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:";

function text(status: number, body: string, extra: Record<string, string> = {}): Response {
  return new Response(`${body}\n`, {
    status,
    headers: { ...COMMON_HEADERS, 'content-type': 'text/plain; charset=utf-8', ...extra },
  });
}

function json(value: unknown): Response {
  return new Response(`${JSON.stringify(value, null, 2)}\n`, {
    headers: { ...COMMON_HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' },
  });
}

const RENDER_PATHS = new Set([`/${API_VERSION}/render.svg`, `/api/${API_VERSION}/render.svg`]);
const INDEX_PATHS = new Set(['/', `/${API_VERSION}`, `/${API_VERSION}/`, `/api/${API_VERSION}`, `/api/${API_VERSION}/`]);

export function handle(request: Request): Response {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: { ...COMMON_HEADERS, 'access-control-allow-methods': 'GET, HEAD, OPTIONS', 'access-control-max-age': '86400' },
    });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return text(405, 'Nur GET und HEAD.', { allow: 'GET, HEAD, OPTIONS' });
  }
  if (INDEX_PATHS.has(url.pathname)) {
    return json({
      name: 'Einsatzzeichen Web-API',
      version: API_VERSION,
      docs: DOCS_URL,
      render: `${url.origin}/${API_VERSION}/render.svg?sign=<Beschreibung aus dem Baukasten-Link>`,
      themes: ['reference', 'accessible-light', 'print-monochrome', 'dark'],
    });
  }
  if (!RENDER_PATHS.has(url.pathname)) return text(404, `Unbekannte Adresse. Doku: ${DOCS_URL}`);
  return renderResponse(url.searchParams, request.method === 'HEAD');
}

function renderResponse(params: URLSearchParams, headOnly: boolean): Response {
  // `spec` ist der Name im Baukasten-Link; wer die Adresse von dort kopiert, soll nichts umbenennen müssen.
  const param = params.get('sign') ?? params.get('spec');
  if (param === null || param === '') {
    return text(400, 'Es fehlt die Beschreibung: ?sign=… (aus dem Baukasten mit „Link kopieren“).');
  }
  if (param.length > MAX_SIGN_PARAM_LENGTH) {
    return text(414, `Die Beschreibung ist länger als ${String(MAX_SIGN_PARAM_LENGTH)} Zeichen.`);
  }

  const themeId = params.get('theme') ?? 'reference';
  if (!isRenderThemeId(themeId)) {
    return text(400, `Unbekanntes theme „${themeId}“. Erlaubt: reference, accessible-light, print-monochrome, dark.`);
  }

  const sizeParam = params.get('size');
  let size: number | undefined;
  if (sizeParam !== null) {
    size = Number(sizeParam);
    if (!Number.isInteger(size) || size < MIN_SIZE_PX || size > MAX_SIZE_PX) {
      return text(400, `size muss eine ganze Zahl von ${String(MIN_SIZE_PX)} bis ${String(MAX_SIZE_PX)} sein.`);
    }
  }

  let sign: ReturnType<typeof decodeSignParam>;
  try {
    sign = decodeSignParam(param);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return text(400, `Die Beschreibung lässt sich nicht lesen: ${reason}`);
  }

  const drawn = draw(sign);
  const svg = renderSvg(drawn.drawing, {
    theme: renderTheme(themeId),
    ...(size === undefined ? {} : { size }),
  });
  const omitted = [...new Set(drawn.omitted.map((omission) => omission.field))];
  return new Response(headOnly ? null : svg, {
    headers: {
      ...COMMON_HEADERS,
      'content-type': 'image/svg+xml; charset=utf-8',
      'content-security-policy': SVG_CSP,
      // Gleiche Adresse, gleiches Bild, bis eine neue Fassung der Bibliothek anders zeichnet.
      'cache-control': 'public, max-age=86400',
      'x-einsatzzeichen-fidelity': drawn.fidelity,
      ...(omitted.length === 0 ? {} : { 'x-einsatzzeichen-omitted': omitted.join(', ') }),
    },
  });
}

export default {
  fetch(request: Request): Response {
    return handle(request);
  },
};
