import type { startAuthentication, startRegistration } from '@simplewebauthn/browser';

/** Die Kontoseite spricht mit dem API-Worker (ESZ-176); hier nur die Aufrufe, ohne Oberfläche. */

type CreationOptions = Parameters<typeof startRegistration>[0]['optionsJSON'];
type RequestOptions = Parameters<typeof startAuthentication>[0]['optionsJSON'];
type RegistrationResponse = Awaited<ReturnType<typeof startRegistration>>;
type AuthenticationResponse = Awaited<ReturnType<typeof startAuthentication>>;

export interface AccountView {
  readonly handle: string;
  readonly createdDay: string;
  readonly lastUsedDay: string;
  readonly deletionDay: string;
  readonly retentionDays: number;
  readonly tokenHint: string;
  readonly usage: { readonly day: string; readonly used: number; readonly limit: number };
  readonly allowedHosts: readonly string[];
  readonly passkeys: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface WithAccount {
  readonly account: AccountView;
  readonly session?: string;
}

export function accountApi(origin: string, fetcher: typeof fetch = (...args) => fetch(...args)) {
  const base = `${origin.replace(/\/+$/u, '')}/v1/account`;

  async function call<T>(method: string, path: string, body?: unknown, session?: string): Promise<T> {
    const headers: Record<string, string> = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (session !== undefined) headers.authorization = `Bearer ${session}`;
    let response: Response;
    try {
      response = await fetcher(`${base}${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ApiError('Die API ist gerade nicht erreichbar.', 'offline', 0);
    }
    const value = (await response.json().catch(() => ({}))) as { error?: string; message?: string };
    if (!response.ok) {
      throw new ApiError(value.message ?? 'Das hat nicht geklappt.', value.error ?? 'unknown', response.status);
    }
    return value as T;
  }

  return {
    registerOptions: (turnstile: string) =>
      call<{ options: CreationOptions; challengeToken: string }>('POST', '/register/options', { turnstile }),
    register: (challengeToken: string, response: RegistrationResponse) =>
      call<WithAccount & { token: string; recoveryCode: string; session: string }>('POST', '/register', {
        challengeToken,
        response,
      }),
    loginOptions: () => call<{ options: RequestOptions; challengeToken: string }>('POST', '/login/options', {}),
    login: (challengeToken: string, response: AuthenticationResponse) =>
      call<WithAccount & { session: string }>('POST', '/login', { challengeToken, response }),
    recoverOptions: (recoveryCode: string) =>
      call<{ options: CreationOptions; challengeToken: string }>('POST', '/recover/options', { recoveryCode }),
    recover: (challengeToken: string, response: RegistrationResponse) =>
      call<WithAccount & { recoveryCode: string; session: string }>('POST', '/recover', { challengeToken, response }),
    passkeyOptions: (session: string) =>
      call<{ options: CreationOptions; challengeToken: string }>('POST', '/passkeys/options', {}, session),
    addPasskey: (session: string, challengeToken: string, response: RegistrationResponse) =>
      call<WithAccount>('POST', '/passkeys', { challengeToken, response }, session),
    renewToken: (session: string) => call<WithAccount & { token: string }>('POST', '/token', {}, session),
    renewRecoveryCode: (session: string) =>
      call<WithAccount & { recoveryCode: string }>('POST', '/recovery-code', {}, session),
    saveHosts: (session: string, hosts: readonly string[]) =>
      call<WithAccount>('PUT', '/allowed-hosts', { hosts }, session),
    deleteAccount: (session: string) => call<{ deleted: true }>('DELETE', '', undefined, session),
  };
}
