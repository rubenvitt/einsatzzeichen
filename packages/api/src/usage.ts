/**
 * Nutzungszahlen für Grafana (ESZ-176): je Aufruf ein Datenpunkt in Workers Analytics Engine, am
 * Tag einer mit den Kontozahlen. Mit Absicht ohne Konto, Token, IP-Adresse, Webseite oder
 * Beschreibung des Zeichens: Grafana zeigt nur Summen, nie „wer“ oder „was genau“.
 */
import type { AnalyticsEngineDataset, D1Database } from './env.js';
import { addDays } from './store.js';

/** Was ein Aufruf war, grob genug, dass sich daraus niemand wiedererkennen lässt. */
export function callKind(method: string, pathname: string): string {
  if (/^\/(api\/)?v1\/render\.svg$/u.test(pathname)) return 'render';
  const account = /^\/v1\/account(\/.*)?$/u.exec(pathname);
  if (account !== null) {
    if (method === 'OPTIONS') return 'preflight';
    const path = account[1] ?? '';
    const step = path.replace(/^\//u, '').replace(/\/options$/u, '');
    const name = step === '' ? (method === 'DELETE' ? 'delete' : 'view') : step;
    return `account:${name}${path.endsWith('/options') ? ':options' : ''}`;
  }
  if (method === 'OPTIONS') return 'preflight';
  if (pathname === '/' || pathname === '/v1' || pathname === '/v1/') return 'index';
  return 'other';
}

export function outcome(status: number): string {
  if (status < 400) return 'ok';
  if (status === 401 || status === 403) return 'denied';
  if (status === 429) return 'limit';
  if (status >= 500) return 'error';
  return 'invalid';
}

const THEMES = new Set(['reference', 'accessible-light', 'print-monochrome', 'dark']);

/** Ein Datenpunkt: Index und erstes Feld die Art, dann Ergebnis, Status, Thema, Schrift. */
export function recordPoint(
  dataset: AnalyticsEngineDataset | undefined,
  kind: string,
  result: string,
  status: number,
  theme = '',
  font = '',
): void {
  if (dataset === undefined) return;
  try {
    dataset.writeDataPoint({ indexes: [kind], blobs: [kind, result, String(status), theme, font], doubles: [1] });
  } catch {
    // Zahlen sind Beiwerk: Ein Fehler beim Schreiben darf keinen Aufruf scheitern lassen.
  }
}

/** Ein Datenpunkt je Aufruf der Web-API; MCP schreibt seine eigenen (mcp.ts). */
export function recordCall(dataset: AnalyticsEngineDataset | undefined, request: Request, status: number): void {
  const url = new URL(request.url);
  const kind = callKind(request.method, url.pathname);
  if (kind === 'render') {
    const theme = url.searchParams.get('theme') ?? 'reference';
    const font = url.searchParams.get('font') ?? 'embed';
    recordPoint(dataset, kind, outcome(status), status, THEMES.has(theme) ? theme : 'other', font === 'none' ? 'none' : 'embed');
  } else {
    recordPoint(dataset, kind, outcome(status), status);
  }
}

export interface DailyCounts {
  readonly day: string;
  readonly accounts: number;
  readonly active: number;
  readonly created: number;
  readonly images: number;
}

/** Kontozahlen des Vortags (der Cron läuft kurz nach Mitternacht UTC). */
export async function dailyCounts(db: D1Database, today: string): Promise<DailyCounts> {
  const day = addDays(today, -1);
  const row = await db
    .prepare(
      `SELECT count(*) AS accounts,
              coalesce(sum(usage_day = ?1), 0) AS active,
              coalesce(sum(created_day = ?1), 0) AS created,
              coalesce(sum(CASE WHEN usage_day = ?1 THEN usage_count ELSE 0 END), 0) AS images
         FROM accounts`,
    )
    .bind(day)
    .first<{ accounts: number; active: number; created: number; images: number }>();
  return {
    day,
    accounts: Number(row?.accounts ?? 0),
    active: Number(row?.active ?? 0),
    created: Number(row?.created ?? 0),
    images: Number(row?.images ?? 0),
  };
}

export function recordDaily(dataset: AnalyticsEngineDataset | undefined, counts: DailyCounts, deleted: number): void {
  if (dataset === undefined) return;
  try {
    dataset.writeDataPoint({
      indexes: ['daily'],
      blobs: ['daily', counts.day],
      doubles: [counts.accounts, counts.active, counts.created, deleted, counts.images],
    });
  } catch {
    // wie oben
  }
}
