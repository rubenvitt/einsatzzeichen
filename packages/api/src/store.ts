import type { D1Database } from './env.js';

/** Konto und Passkeys in D1 (Schema in `migrations/0001_accounts.sql`). */

/** Grenze je Konto und Tag (Ruben 31.12.2026). */
export const DAILY_LIMIT = 1000;
/** Konten ohne Abruf und ohne Anmeldung so lange, danach gelöscht (Ruben 31.12.2026). */
export const RETENTION_DAYS = 180;
export const MAX_PASSKEYS = 10;
export const MAX_ALLOWED_HOSTS = 10;

export interface AccountRow {
  readonly id: string;
  readonly handle: string;
  readonly created_day: string;
  readonly last_used_day: string;
  readonly token_hint: string;
  readonly allowed_hosts: string;
  readonly usage_day: string;
  readonly usage_count: number;
}

export interface PasskeyRow {
  readonly id: string;
  readonly account_id: string;
  readonly public_key: string;
  readonly counter: number;
  readonly transports: string;
}

/** Der UTC-Tag als `JJJJ-MM-TT`; um Mitternacht UTC beginnt die Zählung neu. */
export function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return utcDay(date);
}

/** Sekunden bis Mitternacht UTC, für `Retry-After`. */
export function secondsUntilNextUtcDay(now: Date): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

export function parseHosts(json: string): string[] {
  try {
    const value: unknown = JSON.parse(json);
    return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

const ACCOUNT_COLUMNS = 'id, handle, created_day, last_used_day, token_hint, allowed_hosts, usage_day, usage_count';

export async function createAccount(
  db: D1Database,
  account: {
    id: string;
    handle: string;
    day: string;
    tokenHash: string;
    tokenHint: string;
    recoveryHash: string;
  },
  passkey: { id: string; publicKey: string; counter: number; transports: readonly string[] },
): Promise<void> {
  await db.batch([
    db
      .prepare(
        `INSERT INTO accounts (id, handle, created_day, last_used_day, token_hash, token_hint, recovery_hash)
         VALUES (?1, ?2, ?3, ?3, ?4, ?5, ?6)`,
      )
      .bind(account.id, account.handle, account.day, account.tokenHash, account.tokenHint, account.recoveryHash),
    insertPasskey(db, account.id, passkey, account.day),
  ]);
}

function insertPasskey(
  db: D1Database,
  accountId: string,
  passkey: { id: string; publicKey: string; counter: number; transports: readonly string[] },
  day: string,
) {
  return db
    .prepare(
      `INSERT INTO passkeys (id, account_id, public_key, counter, transports, created_day)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)`,
    )
    .bind(passkey.id, accountId, passkey.publicKey, passkey.counter, JSON.stringify(passkey.transports), day);
}

export async function addPasskey(
  db: D1Database,
  accountId: string,
  passkey: { id: string; publicKey: string; counter: number; transports: readonly string[] },
  day: string,
): Promise<void> {
  await insertPasskey(db, accountId, passkey, day).run();
}

export async function accountById(db: D1Database, id: string): Promise<AccountRow | null> {
  return db.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE id = ?1`).bind(id).first<AccountRow>();
}

export async function accountByRecoveryHash(db: D1Database, hash: string): Promise<AccountRow | null> {
  return db.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE recovery_hash = ?1`).bind(hash).first<AccountRow>();
}

export async function accountByTokenHash(db: D1Database, hash: string): Promise<AccountRow | null> {
  return db.prepare(`SELECT ${ACCOUNT_COLUMNS} FROM accounts WHERE token_hash = ?1`).bind(hash).first<AccountRow>();
}

export async function passkeyById(db: D1Database, id: string): Promise<PasskeyRow | null> {
  return db
    .prepare('SELECT id, account_id, public_key, counter, transports FROM passkeys WHERE id = ?1')
    .bind(id)
    .first<PasskeyRow>();
}

export async function passkeysOf(db: D1Database, accountId: string): Promise<PasskeyRow[]> {
  const { results } = await db
    .prepare('SELECT id, account_id, public_key, counter, transports FROM passkeys WHERE account_id = ?1 ORDER BY created_day, id')
    .bind(accountId)
    .all<PasskeyRow>();
  return results;
}

export async function recordSignIn(
  db: D1Database,
  accountId: string,
  passkeyId: string,
  counter: number,
  day: string,
): Promise<void> {
  await db.batch([
    db.prepare('UPDATE passkeys SET counter = ?1 WHERE id = ?2').bind(counter, passkeyId),
    db.prepare('UPDATE accounts SET last_used_day = ?1 WHERE id = ?2').bind(day, accountId),
  ]);
}

/**
 * Zählt einen Abruf, wenn das Konto heute noch Luft hat, in einer Anweisung: eine Zeile lesen, eine
 * schreiben. Gibt den neuen Stand zurück oder `null`, wenn die Grenze erreicht ist.
 */
export async function countUse(db: D1Database, accountId: string, day: string): Promise<number | null> {
  const row = await db
    .prepare(
      `UPDATE accounts
          SET usage_count = CASE WHEN usage_day = ?1 THEN usage_count + 1 ELSE 1 END,
              usage_day = ?1,
              last_used_day = ?1
        WHERE id = ?2 AND NOT (usage_day = ?1 AND usage_count >= ?3)
        RETURNING usage_count`,
    )
    .bind(day, accountId, DAILY_LIMIT)
    .first<{ usage_count: number }>();
  return row === null ? null : row.usage_count;
}

export async function replaceToken(db: D1Database, accountId: string, tokenHash: string, tokenHint: string): Promise<void> {
  await db
    .prepare('UPDATE accounts SET token_hash = ?1, token_hint = ?2 WHERE id = ?3')
    .bind(tokenHash, tokenHint, accountId)
    .run();
}

export async function replaceRecoveryCode(db: D1Database, accountId: string, recoveryHash: string): Promise<void> {
  await db.prepare('UPDATE accounts SET recovery_hash = ?1 WHERE id = ?2').bind(recoveryHash, accountId).run();
}

export async function replaceAllowedHosts(db: D1Database, accountId: string, hosts: readonly string[]): Promise<void> {
  await db.prepare('UPDATE accounts SET allowed_hosts = ?1 WHERE id = ?2').bind(JSON.stringify(hosts), accountId).run();
}

export async function deleteAccount(db: D1Database, accountId: string): Promise<void> {
  await db.batch([
    db.prepare('DELETE FROM passkeys WHERE account_id = ?1').bind(accountId),
    db.prepare('DELETE FROM accounts WHERE id = ?1').bind(accountId),
  ]);
}

/** Der tägliche Lauf: Konten, deren letzte Nutzung vor `RETENTION_DAYS` Tagen oder früher lag. */
/** Löscht Konten ohne Nutzung seit RETENTION_DAYS Tagen und sagt, wie viele es waren. */
export async function deleteUnusedAccounts(db: D1Database, today: string): Promise<number> {
  const cutoff = addDays(today, -RETENTION_DAYS);
  const due = await db.prepare('SELECT count(*) AS n FROM accounts WHERE last_used_day <= ?1').bind(cutoff).first<{ n: number }>();
  await db.batch([
    db
      .prepare('DELETE FROM passkeys WHERE account_id IN (SELECT id FROM accounts WHERE last_used_day <= ?1)')
      .bind(cutoff),
    db.prepare('DELETE FROM accounts WHERE last_used_day <= ?1').bind(cutoff),
  ]);
  return Number(due?.n ?? 0);
}
