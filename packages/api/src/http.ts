/** Antworten des Workers: Zeichen offen für alle Seiten (CORS *), das Konto nur für die Website. */

export const OPEN_CORS: Readonly<Record<string, string>> = {
  'access-control-allow-origin': '*',
  'access-control-expose-headers':
    'x-einsatzzeichen-fidelity, x-einsatzzeichen-omitted, x-ratelimit-limit, x-ratelimit-remaining, retry-after',
};

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
};

export function accountCors(origin: string): Record<string, string> {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'false',
    vary: 'Origin',
  };
}

export function text(status: number, body: string, headers: Record<string, string> = {}): Response {
  return new Response(`${body}\n`, {
    status,
    headers: { ...SECURITY_HEADERS, 'content-type': 'text/plain; charset=utf-8', ...headers },
  });
}

export function json(status: number, value: unknown, headers: Record<string, string> = {}): Response {
  return new Response(`${JSON.stringify(value, null, 2)}\n`, {
    status,
    headers: { ...SECURITY_HEADERS, 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

/** Fehler der Kontoseite: ein Satz zum Anzeigen, maschinenlesbar unter `error`. */
export function problem(status: number, error: string, message: string, headers: Record<string, string> = {}): Response {
  return json(status, { error, message }, headers);
}

const MAX_BODY_BYTES = 16 * 1024;

/** Liest einen JSON-Körper, höchstens 16 KB; `null` bei allem anderen. */
export async function readJson(request: Request): Promise<Record<string, unknown> | null> {
  const body = await request.text();
  if (body.length > MAX_BODY_BYTES) return null;
  try {
    const value: unknown = JSON.parse(body === '' ? '{}' : body);
    return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
