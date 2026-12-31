/**
 * Nur für Tests: D1 auf `node:sqlite` mit dem echten Schema und ein Passkey in Software, der
 * Registrierung und Anmeldung so beantwortet wie ein Gerät.
 */
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

import { base64url } from './crypto.js';
import type { D1Database, D1PreparedStatement, Env, RateLimiter } from './env.js';

type SqlValue = string | number | null;

export function memoryD1(): D1Database & { readonly sqlite: DatabaseSync } {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON');
  sqlite.exec(readFileSync(new URL('../migrations/0001_accounts.sql', import.meta.url), 'utf8'));
  const statement = (sql: string, values: SqlValue[] = []): D1PreparedStatement => ({
    bind: (...next: unknown[]) => statement(sql, next as SqlValue[]),
    first: <T>() => Promise.resolve((sqlite.prepare(sql).get(...values) ?? null) as T | null),
    all: <T>() => Promise.resolve({ results: sqlite.prepare(sql).all(...values) as T[] }),
    run: () => Promise.resolve(sqlite.prepare(sql).run(...values)),
  });
  return {
    sqlite,
    prepare: (sql) => statement(sql),
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const prepared of statements) results.push(await prepared.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

export const TEST_ORIGIN = 'https://einsatzzeichen.example';
export const TEST_RP_ID = 'einsatzzeichen.example';

export function testEnv(overrides: Partial<Env> = {}): Env & { DB: ReturnType<typeof memoryD1> } {
  return {
    DB: memoryD1(),
    ACCOUNT_ORIGIN: TEST_ORIGIN,
    RP_ID: TEST_RP_ID,
    SESSION_SECRET: 'test-secret-not-for-production',
    TURNSTILE_SECRET: 'test-turnstile',
    ...overrides,
  } as Env & { DB: ReturnType<typeof memoryD1> };
}

export function allowingLimiter(): RateLimiter {
  return { limit: () => Promise.resolve({ success: true }) };
}

// --- CBOR, nur was ein Passkey braucht ---------------------------------------------------------

function cborHead(major: number, length: number): number[] {
  if (length < 24) return [(major << 5) | length];
  if (length < 0x100) return [(major << 5) | 24, length];
  return [(major << 5) | 25, length >> 8, length & 0xff];
}

type Cbor = number | string | Uint8Array | Map<Cbor, Cbor>;

function cbor(value: Cbor): number[] {
  if (typeof value === 'number') return value >= 0 ? cborHead(0, value) : cborHead(1, -1 - value);
  if (typeof value === 'string') {
    const bytes = new TextEncoder().encode(value);
    return [...cborHead(3, bytes.length), ...bytes];
  }
  if (value instanceof Uint8Array) return [...cborHead(2, value.length), ...value];
  const out = cborHead(5, value.size);
  for (const [key, entry] of value) out.push(...cbor(key), ...cbor(entry));
  return out;
}

// --- ein Passkey in Software ------------------------------------------------------------------

function concat(...parts: (Uint8Array | number[])[]): Uint8Array<ArrayBuffer> {
  return new Uint8Array(parts.flatMap((part) => [...part]));
}

async function sha256(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

/** WebCrypto signiert ECDSA als r‖s, WebAuthn erwartet DER. */
function derSignature(raw: Uint8Array): Uint8Array {
  const integer = (bytes: Uint8Array) => {
    let start = 0;
    while (start < bytes.length - 1 && bytes[start] === 0) start += 1;
    const trimmed = bytes.slice(start);
    const padded = (trimmed[0] ?? 0) & 0x80 ? concat([0], trimmed) : trimmed;
    return concat([0x02, padded.length], padded);
  };
  const body = concat(integer(raw.slice(0, 32)), integer(raw.slice(32)));
  return concat([0x30, body.length], body);
}

const FLAG_UP = 0x01;
const FLAG_UV = 0x04;
const FLAG_AT = 0x40;

export interface SoftPasskey {
  readonly id: string;
  userHandle?: string;
  /** Beantwortet `options` aus `register/options`, `recover/options` oder `passkeys/options`. */
  register(options: { challenge: string; user: { id: string } }, origin?: string): Promise<unknown>;
  /** Beantwortet `options` aus `login/options`. */
  authenticate(options: { challenge: string }, origin?: string): Promise<unknown>;
}

export async function softPasskey(rpId: string = TEST_RP_ID): Promise<SoftPasskey> {
  const keys = (await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
    'sign',
    'verify',
  ])) as CryptoKeyPair;
  const credentialId = crypto.getRandomValues(new Uint8Array(16));
  const id = base64url(credentialId);
  const rpIdHash = await sha256(new TextEncoder().encode(rpId));
  let counter = 0;

  const clientData = (type: string, challenge: string, origin: string) =>
    new TextEncoder().encode(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

  const passkey: SoftPasskey = {
    id,
    async register(options, origin = TEST_ORIGIN) {
      const jwk = await crypto.subtle.exportKey('jwk', keys.publicKey);
      const decode = (text: string) => Uint8Array.from(atob(text.replace(/-/gu, '+').replace(/_/gu, '/')), (c) => c.charCodeAt(0));
      const cose = new Map<Cbor, Cbor>([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, decode(jwk.x ?? '')],
        [-3, decode(jwk.y ?? '')],
      ]);
      const authData = concat(
        rpIdHash,
        [FLAG_UP | FLAG_UV | FLAG_AT],
        [0, 0, 0, counter],
        new Uint8Array(16),
        [credentialId.length >> 8, credentialId.length & 0xff],
        credentialId,
        cbor(cose),
      );
      const attestationObject = new Uint8Array(
        cbor(new Map<Cbor, Cbor>([
          ['fmt', 'none'],
          ['attStmt', new Map()],
          ['authData', authData],
        ])),
      );
      passkey.userHandle = options.user.id;
      return {
        id,
        rawId: id,
        type: 'public-key',
        response: {
          clientDataJSON: base64url(clientData('webauthn.create', options.challenge, origin)),
          attestationObject: base64url(attestationObject),
          transports: ['internal'],
        },
        clientExtensionResults: {},
        authenticatorAttachment: 'platform',
      };
    },
    async authenticate(options, origin = TEST_ORIGIN) {
      counter += 1;
      const authData = concat(rpIdHash, [FLAG_UP | FLAG_UV], [0, 0, 0, counter]);
      const clientDataJSON = clientData('webauthn.get', options.challenge, origin);
      const signed = concat(authData, await sha256(clientDataJSON));
      const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, keys.privateKey, signed));
      return {
        id,
        rawId: id,
        type: 'public-key',
        response: {
          clientDataJSON: base64url(clientDataJSON),
          authenticatorData: base64url(authData),
          signature: base64url(derSignature(raw)),
          ...(passkey.userHandle === undefined ? {} : { userHandle: passkey.userHandle }),
        },
        clientExtensionResults: {},
        authenticatorAttachment: 'platform',
      };
    },
  };
  return passkey;
}
