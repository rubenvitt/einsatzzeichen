import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
} from '@simplewebauthn/server';

import {
  base64url,
  fromBase64url,
  newRecoveryCode,
  newToken,
  randomBytes,
  randomHandle,
  readMark,
  sha256Hex,
  signMark,
} from './crypto.js';
import type { Env } from './env.js';
import { accountCors, json, problem, readJson } from './http.js';
import {
  DAILY_LIMIT,
  MAX_ALLOWED_HOSTS,
  MAX_PASSKEYS,
  RETENTION_DAYS,
  accountById,
  accountByRecoveryHash,
  addDays,
  addPasskey,
  createAccount,
  deleteAccount,
  parseHosts,
  passkeyById,
  passkeysOf,
  recordSignIn,
  replaceAllowedHosts,
  replaceRecoveryCode,
  replaceToken,
  utcDay,
  type AccountRow,
} from './store.js';

/**
 * Das Konto der Web-API (ESZ-176): anlegen und anmelden nur mit Passkey, ohne Namen und ohne
 * E-Mail. Herausforderungen und Sitzungen sind signierte Marken, der Worker speichert dafür nichts.
 */

const RP_NAME = 'Einsatzzeichen API';
const CHALLENGE_TTL_MS = 5 * 60 * 1000;
const SESSION_TTL_MS = 30 * 60 * 1000;

type Purpose = 'register' | 'login' | 'recover' | 'add';

interface Context {
  readonly request: Request;
  readonly env: Env;
  readonly now: Date;
  readonly cors: Record<string, string>;
}

function tokenHint(token: string): string {
  return `${token.slice(0, 10)}…`;
}

function accountView(account: AccountRow, passkeyCount: number, today: string) {
  const usedToday = account.usage_day === today ? account.usage_count : 0;
  return {
    handle: account.handle,
    createdDay: account.created_day,
    lastUsedDay: account.last_used_day,
    deletionDay: addDays(account.last_used_day, RETENTION_DAYS),
    retentionDays: RETENTION_DAYS,
    tokenHint: account.token_hint,
    usage: { day: today, used: usedToday, limit: DAILY_LIMIT },
    allowedHosts: parseHosts(account.allowed_hosts),
    passkeys: passkeyCount,
  };
}

async function challengeMark(env: Env, purpose: Purpose, challenge: string, accountId: string, handle: string, now: Date) {
  return signMark(env.SESSION_SECRET, [purpose, challenge, accountId, handle], now.getTime() + CHALLENGE_TTL_MS);
}

async function readChallenge(env: Env, mark: unknown, purpose: Purpose, now: Date) {
  if (typeof mark !== 'string') return null;
  const parts = await readMark(env.SESSION_SECRET, mark, 4, now.getTime());
  if (parts === null || parts[0] !== purpose) return null;
  const [, challenge = '', accountId = '', handle = ''] = parts;
  return { challenge, accountId, handle };
}

async function sessionFor(env: Env, accountId: string, now: Date): Promise<string> {
  return signMark(env.SESSION_SECRET, ['s', accountId], now.getTime() + SESSION_TTL_MS);
}

async function sessionAccount(context: Context): Promise<AccountRow | null> {
  const header = context.request.headers.get('authorization') ?? '';
  const mark = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
  const parts = await readMark(context.env.SESSION_SECRET, mark, 2, context.now.getTime());
  if (parts === null || parts[0] !== 's') return null;
  return accountById(context.env.DB, parts[1] ?? '');
}

async function verifyTurnstile(env: Env, token: unknown): Promise<boolean> {
  if (env.TURNSTILE_SECRET === undefined || env.TURNSTILE_SECRET === '' || typeof token !== 'string' || token === '') {
    return false;
  }
  const body = new FormData();
  body.set('secret', env.TURNSTILE_SECRET);
  body.set('response', token);
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch {
    return false;
  }
}

/** Registrieren und Wiederherstellen begrenzt die IP-Adresse, gezählt nur im Speicher. */
async function withinRegisterLimit(context: Context): Promise<boolean> {
  const limiter = context.env.REGISTER_LIMITER;
  if (limiter === undefined) return true;
  const ip = context.request.headers.get('cf-connecting-ip') ?? 'unknown';
  return (await limiter.limit({ key: ip })).success;
}

function registrationOptions(env: Env, accountId: string, handle: string, exclude: readonly { id: string; transports: string }[]) {
  return generateRegistrationOptions({
    rpName: RP_NAME,
    rpID: env.RP_ID,
    userName: `${RP_NAME} · ${handle}`,
    userDisplayName: `${RP_NAME} · ${handle}`,
    userID: fromBase64url(accountId),
    attestationType: 'none',
    authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
    excludeCredentials: exclude.map((passkey) => ({
      id: passkey.id,
      transports: JSON.parse(passkey.transports) as AuthenticatorTransport[],
    })),
  });
}

async function verifiedPasskey(context: Context, response: unknown, challenge: string) {
  try {
    const verification = await verifyRegistrationResponse({
      response: response as RegistrationResponseJSON,
      expectedChallenge: challenge,
      expectedOrigin: context.env.ACCOUNT_ORIGIN,
      expectedRPID: context.env.RP_ID,
      requireUserVerification: false,
    });
    if (!verification.verified) return null;
    const { credential } = verification.registrationInfo;
    return {
      id: credential.id,
      publicKey: base64url(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports ?? [],
    };
  } catch {
    return null;
  }
}

const PASSKEY_FAILED = 'Der Passkey ließ sich nicht prüfen. Bitte noch einmal versuchen.';
const EXPIRED = 'Die Anfrage ist abgelaufen. Bitte noch einmal von vorn.';

async function registerOptions(context: Context): Promise<Response> {
  const body = await readJson(context.request);
  if (!(await withinRegisterLimit(context))) {
    return problem(429, 'too_many_registrations', 'Gerade wurden von hier zu viele Konten angelegt. Bitte in einer Minute noch einmal.', context.cors);
  }
  if (!(await verifyTurnstile(context.env, body?.turnstile))) {
    return problem(400, 'turnstile_failed', 'Die Prüfung, ob hier ein Mensch klickt, ist fehlgeschlagen. Bitte die Seite neu laden.', context.cors);
  }
  const accountId = base64url(randomBytes(16));
  const handle = randomHandle();
  const options = await registrationOptions(context.env, accountId, handle, []);
  const challengeToken = await challengeMark(context.env, 'register', options.challenge, accountId, handle, context.now);
  return json(200, { options, challengeToken }, context.cors);
}

async function register(context: Context): Promise<Response> {
  const body = await readJson(context.request);
  const challenge = await readChallenge(context.env, body?.challengeToken, 'register', context.now);
  if (challenge === null) return problem(400, 'expired', EXPIRED, context.cors);
  const passkey = await verifiedPasskey(context, body?.response, challenge.challenge);
  if (passkey === null) return problem(400, 'passkey_failed', PASSKEY_FAILED, context.cors);
  if ((await accountById(context.env.DB, challenge.accountId)) !== null) {
    return problem(409, 'already_registered', 'Dieses Konto ist schon angelegt. Bitte mit dem Passkey anmelden.', context.cors);
  }

  const token = newToken();
  const recoveryCode = newRecoveryCode();
  const day = utcDay(context.now);
  await createAccount(
    context.env.DB,
    {
      id: challenge.accountId,
      handle: challenge.handle,
      day,
      tokenHash: await sha256Hex(token),
      tokenHint: tokenHint(token),
      recoveryHash: await sha256Hex(recoveryCode),
    },
    passkey,
  );
  const account = await accountById(context.env.DB, challenge.accountId);
  if (account === null) return problem(500, 'not_saved', 'Das Konto wurde nicht gespeichert.', context.cors);
  return json(
    201,
    {
      token,
      recoveryCode,
      session: await sessionFor(context.env, account.id, context.now),
      account: accountView(account, 1, day),
    },
    context.cors,
  );
}

async function loginOptions(context: Context): Promise<Response> {
  const options = await generateAuthenticationOptions({ rpID: context.env.RP_ID, userVerification: 'preferred' });
  const challengeToken = await challengeMark(context.env, 'login', options.challenge, '-', '-', context.now);
  return json(200, { options, challengeToken }, context.cors);
}

async function login(context: Context): Promise<Response> {
  const body = await readJson(context.request);
  const challenge = await readChallenge(context.env, body?.challengeToken, 'login', context.now);
  if (challenge === null) return problem(400, 'expired', EXPIRED, context.cors);
  const response = body?.response as AuthenticationResponseJSON | undefined;
  const passkey = typeof response?.id === 'string' ? await passkeyById(context.env.DB, response.id) : null;
  if (passkey === null) {
    return problem(
      404,
      'unknown_passkey',
      `Diesen Passkey kennen wir nicht. Vielleicht wurde das Konto nach ${String(RETENTION_DAYS)} Tagen ohne Nutzung gelöscht.`,
      context.cors,
    );
  }
  let newCounter: number;
  try {
    const verification = await verifyAuthenticationResponse({
      response: response as AuthenticationResponseJSON,
      expectedChallenge: challenge.challenge,
      expectedOrigin: context.env.ACCOUNT_ORIGIN,
      expectedRPID: context.env.RP_ID,
      requireUserVerification: false,
      credential: {
        id: passkey.id,
        publicKey: fromBase64url(passkey.public_key),
        counter: passkey.counter,
        transports: JSON.parse(passkey.transports) as AuthenticatorTransport[],
      },
    });
    if (!verification.verified) return problem(400, 'passkey_failed', PASSKEY_FAILED, context.cors);
    newCounter = verification.authenticationInfo.newCounter;
  } catch {
    return problem(400, 'passkey_failed', PASSKEY_FAILED, context.cors);
  }
  const day = utcDay(context.now);
  await recordSignIn(context.env.DB, passkey.account_id, passkey.id, newCounter, day);
  return accountResponse(context, passkey.account_id, { session: await sessionFor(context.env, passkey.account_id, context.now) });
}

async function recoverOptions(context: Context): Promise<Response> {
  const body = await readJson(context.request);
  if (!(await withinRegisterLimit(context))) {
    return problem(429, 'too_many_registrations', 'Gerade kamen von hier zu viele Versuche. Bitte in einer Minute noch einmal.', context.cors);
  }
  const code = typeof body?.recoveryCode === 'string' ? body.recoveryCode.trim() : '';
  const account = code === '' ? null : await accountByRecoveryHash(context.env.DB, await sha256Hex(code));
  if (account === null) {
    return problem(404, 'unknown_recovery_code', 'Diesen Wiederherstellungscode kennen wir nicht.', context.cors);
  }
  return passkeyOptions(context, account, 'recover');
}

async function passkeyOptions(context: Context, account: AccountRow, purpose: 'recover' | 'add'): Promise<Response> {
  const existing = await passkeysOf(context.env.DB, account.id);
  if (existing.length >= MAX_PASSKEYS) {
    return problem(409, 'too_many_passkeys', `Ein Konto hat höchstens ${String(MAX_PASSKEYS)} Passkeys.`, context.cors);
  }
  const options = await registrationOptions(context.env, account.id, account.handle, existing);
  const challengeToken = await challengeMark(context.env, purpose, options.challenge, account.id, account.handle, context.now);
  return json(200, { options, challengeToken }, context.cors);
}

async function savePasskey(context: Context, purpose: 'recover' | 'add', sessionAccountId?: string): Promise<Response> {
  const body = await readJson(context.request);
  const challenge = await readChallenge(context.env, body?.challengeToken, purpose, context.now);
  if (challenge === null || (sessionAccountId !== undefined && challenge.accountId !== sessionAccountId)) {
    return problem(400, 'expired', EXPIRED, context.cors);
  }
  const passkey = await verifiedPasskey(context, body?.response, challenge.challenge);
  if (passkey === null) return problem(400, 'passkey_failed', PASSKEY_FAILED, context.cors);
  const account = await accountById(context.env.DB, challenge.accountId);
  if (account === null) return problem(404, 'unknown_account', 'Dieses Konto gibt es nicht mehr.', context.cors);
  const day = utcDay(context.now);
  await addPasskey(context.env.DB, account.id, passkey, day);
  const extra: Record<string, string> = {};
  if (purpose === 'recover') {
    // Der Code gilt einmal: Wer ihn benutzt hat, bekommt einen neuen.
    const recoveryCode = newRecoveryCode();
    await replaceRecoveryCode(context.env.DB, account.id, await sha256Hex(recoveryCode));
    await recordSignIn(context.env.DB, account.id, passkey.id, passkey.counter, day);
    extra.recoveryCode = recoveryCode;
    extra.session = await sessionFor(context.env, account.id, context.now);
  }
  return accountResponse(context, account.id, extra);
}

async function accountResponse(context: Context, accountId: string, extra: Record<string, string> = {}): Promise<Response> {
  const account = await accountById(context.env.DB, accountId);
  if (account === null) return problem(404, 'unknown_account', 'Dieses Konto gibt es nicht mehr.', context.cors);
  const passkeys = await passkeysOf(context.env.DB, account.id);
  return json(200, { ...extra, account: accountView(account, passkeys.length, utcDay(context.now)) }, context.cors);
}

/** Webseiten als Host, wie `URL.host` ihn liefert: `lagekarte.example.org` oder `localhost:4321`. */
export function normalizeHost(entry: string): string | null {
  const trimmed = entry.trim().toLowerCase();
  if (trimmed === '') return null;
  try {
    const url = new URL(trimmed.includes('://') ? trimmed : `https://${trimmed}`);
    if (url.username !== '' || url.password !== '' || (url.pathname !== '/' && url.pathname !== '')) return null;
    return url.host;
  } catch {
    return null;
  }
}

async function withSession(context: Context, action: (account: AccountRow) => Promise<Response>): Promise<Response> {
  const account = await sessionAccount(context);
  if (account === null) {
    return problem(401, 'signed_out', 'Die Anmeldung ist abgelaufen. Bitte mit dem Passkey neu anmelden.', context.cors);
  }
  return action(account);
}

export async function handleAccount(request: Request, env: Env, now: Date, path: string): Promise<Response> {
  const cors = accountCors(env.ACCOUNT_ORIGIN);
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        ...cors,
        'access-control-allow-methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'access-control-allow-headers': 'authorization, content-type',
        'access-control-max-age': '86400',
      },
    });
  }
  // Das Konto bedient nur die eigene Kontoseite; eine fremde Seite bekommt keine Antwort zu lesen.
  const origin = request.headers.get('origin');
  if (origin !== null && origin !== env.ACCOUNT_ORIGIN) {
    return problem(403, 'foreign_origin', 'Das Konto lässt sich nur auf der Kontoseite verwalten.');
  }
  const context: Context = { request, env, now, cors };
  const route = `${request.method} ${path}`;
  switch (route) {
    case 'POST /register/options':
      return registerOptions(context);
    case 'POST /register':
      return register(context);
    case 'POST /login/options':
      return loginOptions(context);
    case 'POST /login':
      return login(context);
    case 'POST /recover/options':
      return recoverOptions(context);
    case 'POST /recover':
      return savePasskey(context, 'recover');
    case 'GET ':
      return withSession(context, (account) => accountResponse(context, account.id));
    case 'POST /passkeys/options':
      return withSession(context, (account) => passkeyOptions(context, account, 'add'));
    case 'POST /passkeys':
      return withSession(context, (account) => savePasskey(context, 'add', account.id));
    case 'POST /token':
      return withSession(context, async (account) => {
        const token = newToken();
        await replaceToken(env.DB, account.id, await sha256Hex(token), tokenHint(token));
        return accountResponse(context, account.id, { token });
      });
    case 'POST /recovery-code':
      return withSession(context, async (account) => {
        const recoveryCode = newRecoveryCode();
        await replaceRecoveryCode(env.DB, account.id, await sha256Hex(recoveryCode));
        return accountResponse(context, account.id, { recoveryCode });
      });
    case 'PUT /allowed-hosts':
      return withSession(context, async (account) => {
        const body = await readJson(request);
        const entries = Array.isArray(body?.hosts) ? body.hosts : null;
        if (entries === null || entries.length > MAX_ALLOWED_HOSTS || entries.some((entry) => typeof entry !== 'string')) {
          return problem(400, 'bad_hosts', `Bis zu ${String(MAX_ALLOWED_HOSTS)} Webseiten, eine je Zeile.`, cors);
        }
        const hosts: string[] = [];
        for (const entry of entries as string[]) {
          if (entry.trim() === '') continue;
          const host = normalizeHost(entry);
          if (host === null) return problem(400, 'bad_host', `„${entry.slice(0, 80)}“ ist keine Webseite wie lagekarte.example.org.`, cors);
          if (!hosts.includes(host)) hosts.push(host);
        }
        await replaceAllowedHosts(env.DB, account.id, hosts);
        return accountResponse(context, account.id);
      });
    case 'DELETE ':
      return withSession(context, async (account) => {
        await deleteAccount(env.DB, account.id);
        return json(200, { deleted: true }, cors);
      });
    default:
      return problem(404, 'not_found', 'Unbekannte Adresse.', cors);
  }
}
