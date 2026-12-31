/** Zufall, Prüfsummen und signierte Kurzzeit-Marken, alles über WebCrypto. */

const encoder = new TextEncoder();

export function base64(bytes: Uint8Array): string {
  let binary = '';
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

export function base64url(bytes: Uint8Array): string {
  return base64(bytes).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/u, '');
}

export function fromBase64url(text: string): Uint8Array<ArrayBuffer> {
  const padded = text.replace(/-/gu, '+').replace(/_/gu, '/').padEnd(Math.ceil(text.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

export function randomBytes(length: number): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(length));
}

/** Ohne 0/O und 1/I, damit sich die Kennung vorlesen und abschreiben lässt. */
const HANDLE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Genau 32 Zeichen: Die oberen fünf Bit eines Bytes wählen gleich verteilt eines davon, ohne
 * Rest und damit ohne Schieflage.
 */
export function randomHandle(): string {
  if (HANDLE_ALPHABET.length !== 32) throw new Error('HANDLE_ALPHABET braucht genau 32 Zeichen.');
  return [...randomBytes(4)].map((byte) => HANDLE_ALPHABET[byte >>> 3]).join('');
}

export const TOKEN_PREFIX = 'ezk_';
export const RECOVERY_PREFIX = 'ezr_';

export function newToken(): string {
  return `${TOKEN_PREFIX}${base64url(randomBytes(32))}`;
}

export function newRecoveryCode(): string {
  return `${RECOVERY_PREFIX}${base64url(randomBytes(20))}`;
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)));
  return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
    'verify',
  ]);
}

/**
 * Eine signierte Marke `teil.teil.….ablauf.signatur`. Damit braucht der Worker für Sitzungen und
 * Anmelde-Herausforderungen keinen Speicher: Was er ausgegeben hat, erkennt er an der Signatur.
 */
export async function signMark(secret: string, parts: readonly string[], expiresAt: number): Promise<string> {
  const payload = [...parts, String(expiresAt)].join('.');
  const signature = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(payload)));
  return `${payload}.${base64url(signature)}`;
}

/** Die Teile einer gültigen, nicht abgelaufenen Marke, sonst `null`. */
export async function readMark(
  secret: string,
  mark: string,
  partCount: number,
  now: number,
): Promise<string[] | null> {
  const pieces = mark.split('.');
  if (pieces.length !== partCount + 2) return null;
  const signature = pieces.pop() ?? '';
  const payload = pieces.join('.');
  let signatureBytes: Uint8Array<ArrayBuffer>;
  try {
    signatureBytes = fromBase64url(signature);
  } catch {
    return null;
  }
  const valid = await crypto.subtle.verify('HMAC', await hmacKey(secret), signatureBytes, encoder.encode(payload));
  if (!valid) return null;
  const expiresAt = Number(pieces.pop());
  if (!Number.isFinite(expiresAt) || expiresAt < now) return null;
  return pieces;
}
