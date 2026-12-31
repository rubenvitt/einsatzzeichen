import { startAuthentication, startRegistration } from '@simplewebauthn/browser';
import { useEffect, useRef, useState } from 'react';

import { accountApi, type AccountView } from '../../lib/api-account.js';

/**
 * Das Konto der Web-API (ESZ-176): Passkey anlegen, Token holen, mehr nicht. Kein Name, keine
 * E-Mail. Die Sitzung lebt nur in dieser Seite; neu laden heißt neu anmelden.
 */

interface Props {
  /** Adresse des API-Workers; leer, solange er nicht eingerichtet ist. */
  readonly apiOrigin: string;
  readonly turnstileSiteKey: string;
}

interface Secrets {
  token?: string;
  recoveryCode?: string;
}

declare global {
  interface Window {
    turnstile?: {
      render(element: HTMLElement, options: { sitekey: string; callback(token: string): void; 'expired-callback'(): void }): string;
      reset(id?: string): void;
    };
  }
}

const TURNSTILE_SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

function useTurnstile(siteKey: string) {
  const box = useRef<HTMLDivElement>(null);
  const widget = useRef<string | undefined>(undefined);
  const [token, setToken] = useState('');

  useEffect(() => {
    if (siteKey === '' || box.current === null) return;
    const element = box.current;
    const render = () => {
      if (window.turnstile === undefined || widget.current !== undefined) return;
      widget.current = window.turnstile.render(element, {
        sitekey: siteKey,
        callback: setToken,
        'expired-callback': () => setToken(''),
      });
    };
    if (window.turnstile !== undefined) {
      render();
      return;
    }
    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.addEventListener('load', render);
    document.head.append(script);
  }, [siteKey]);

  const reset = () => {
    setToken('');
    window.turnstile?.reset(widget.current);
  };
  return { box, token, reset };
}

function errorText(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    const { name, message } = error as { name?: string; message: string };
    // Abgebrochen im Passkey-Dialog: kein Fehler, nur nichts passiert.
    if (name === 'NotAllowedError' || name === 'AbortError') return 'Abgebrochen. Es ist nichts passiert.';
    return message;
  }
  return 'Das hat nicht geklappt. Bitte noch einmal versuchen.';
}

function CopyField({ label, value, hint }: { label: string; value: string; hint: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="ez-account__secret">
      <span className="ez-account__label">{label}</span>
      <code>{value}</code>
      <button
        type="button"
        className="ez-action"
        onClick={() => {
          void navigator.clipboard.writeText(value).then(() => setCopied(true));
        }}
      >
        <strong>{copied ? 'Kopiert' : 'Kopieren'}</strong>
      </button>
      <p className="ez-account__note">{hint}</p>
    </div>
  );
}

function number(value: number): string {
  return value.toLocaleString('de-DE');
}

function formatDay(day: string): string {
  const [year, month, date] = day.split('-');
  return `${date ?? ''}.${month ?? ''}.${year ?? ''}`;
}

export default function Account({ apiOrigin, turnstileSiteKey }: Props) {
  const api = accountApi(apiOrigin);
  const turnstile = useTurnstile(apiOrigin === '' ? '' : turnstileSiteKey);
  const [session, setSession] = useState('');
  const [account, setAccount] = useState<AccountView | null>(null);
  const [secrets, setSecrets] = useState<Secrets>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [hostsInput, setHostsInput] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (apiOrigin === '') {
    return (
      <p className="ez-account__note ez-account__note--error">
        Die Anmeldung ist noch nicht freigeschaltet. Bis dahin gibt es den Katalog und den Weg über das
        Web-Component-Paket, beides ohne Token.
      </p>
    );
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(errorText(error));
    } finally {
      setBusy(false);
    }
  }

  function signedIn(next: { session?: string; account: AccountView }, revealed: Secrets = {}) {
    if (next.session !== undefined) setSession(next.session);
    setAccount(next.account);
    setHostsInput(next.account.allowedHosts.join('\n'));
    setSecrets(revealed);
    setConfirmDelete(false);
  }

  const register = () =>
    run(async () => {
      const { options, challengeToken } = await api.registerOptions(turnstile.token);
      turnstile.reset();
      const response = await startRegistration({ optionsJSON: options });
      const created = await api.register(challengeToken, response);
      signedIn(created, { token: created.token, recoveryCode: created.recoveryCode });
    });

  const login = () =>
    run(async () => {
      const { options, challengeToken } = await api.loginOptions();
      const response = await startAuthentication({ optionsJSON: options });
      signedIn(await api.login(challengeToken, response));
    });

  const recover = () =>
    run(async () => {
      const { options, challengeToken } = await api.recoverOptions(recoveryInput.trim());
      const response = await startRegistration({ optionsJSON: options });
      const recovered = await api.recover(challengeToken, response);
      setRecoveryInput('');
      signedIn(recovered, { recoveryCode: recovered.recoveryCode });
    });

  if (account === null) {
    return (
      <div className="ez-account">
        <section className="ez-account__block">
          <h2>Neu hier</h2>
          <p>
            Du brauchst nur einen Passkey, also dein Gerät oder deinen Passwortmanager. Wir fragen nicht
            nach Name oder E-Mail.
          </p>
          <div ref={turnstile.box} className="ez-account__turnstile" />
          <button type="button" className="ez-action ez-action--primary" disabled={busy || turnstile.token === ''} onClick={() => void register()}>
            <strong>Passkey anlegen</strong>
            <span>Token kostenlos</span>
          </button>
        </section>
        <section className="ez-account__block">
          <h2>Schon ein Konto</h2>
          <button type="button" className="ez-action" disabled={busy} onClick={() => void login()}>
            <strong>Mit Passkey anmelden</strong>
          </button>
          <details className="ez-account__recover">
            <summary>Passkey verloren?</summary>
            <label className="ez-account__field">
              <span className="ez-account__label">Wiederherstellungscode</span>
              <input
                value={recoveryInput}
                onChange={(event) => setRecoveryInput(event.target.value)}
                placeholder="ezr_…"
                autoComplete="off"
                spellCheck={false}
              />
            </label>
            <button type="button" className="ez-action" disabled={busy || recoveryInput.trim() === ''} onClick={() => void recover()}>
              <strong>Neuen Passkey anlegen</strong>
            </button>
          </details>
        </section>
        {message === '' ? null : (
          <p className="ez-account__note ez-account__note--error" role="alert">
            {message}
          </p>
        )}
      </div>
    );
  }

  const left = account.usage.limit - account.usage.used;
  return (
    <div className="ez-account">
      {secrets.token === undefined && secrets.recoveryCode === undefined ? null : (
        <section className="ez-account__block ez-account__block--secrets">
          <h2>Jetzt sichern</h2>
          <p>Wir zeigen das nur dieses eine Mal und speichern es selbst nicht im Klartext.</p>
          {secrets.token === undefined ? null : (
            <CopyField label="Token" value={secrets.token} hint="Gehört in deine Anwendung, als ?key=… oder Authorization: Bearer …." />
          )}
          {secrets.recoveryCode === undefined ? null : (
            <CopyField
              label="Wiederherstellungscode"
              value={secrets.recoveryCode}
              hint="Damit legst du einen neuen Passkey an, wenn du deinen verlierst. Gilt einmal."
            />
          )}
        </section>
      )}

      <section className="ez-account__block">
        <h2>Konto {account.handle}</h2>
        <dl className="ez-account__facts">
          <dt>Token</dt>
          <dd>
            <code>{account.tokenHint}</code>
          </dd>
          <dt>Heute</dt>
          <dd>
            {number(account.usage.used)} von {number(account.usage.limit)} Aufrufen, noch {number(left)}. Ab
            Mitternacht UTC zählt es neu.
          </dd>
          <dt>Passkeys</dt>
          <dd>{account.passkeys}</dd>
          <dt>Löschung</dt>
          <dd>
            am {formatDay(account.deletionDay)}, wenn du das Konto bis dahin nicht nutzt. Jeder Abruf und jede
            Anmeldung schiebt das um {account.retentionDays} Tage.
          </dd>
        </dl>
        <div className="ez-account__actions">
          <button
            type="button"
            className="ez-action"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const renewed = await api.renewToken(session);
                signedIn(renewed, { token: renewed.token });
              })
            }
          >
            <strong>Token erneuern</strong>
            <span>Der alte gilt sofort nicht mehr</span>
          </button>
          <button
            type="button"
            className="ez-action"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const { options, challengeToken } = await api.passkeyOptions(session);
                const response = await startRegistration({ optionsJSON: options });
                signedIn(await api.addPasskey(session, challengeToken, response));
              })
            }
          >
            <strong>Weiteren Passkey hinzufügen</strong>
          </button>
          <button
            type="button"
            className="ez-action"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                const renewed = await api.renewRecoveryCode(session);
                signedIn(renewed, { recoveryCode: renewed.recoveryCode });
              })
            }
          >
            <strong>Neuer Wiederherstellungscode</strong>
            <span>Der alte gilt dann nicht mehr</span>
          </button>
        </div>
      </section>

      <section className="ez-account__block">
        <h2>Erlaubte Webseiten</h2>
        <p>
          Steht der Token in einer Bildadresse, kann ihn jeder im Quelltext lesen. Trag hier ein, auf welchen
          Seiten er stehen darf. Leer heißt: überall. Programme, die den Token im Kopf schicken, betrifft das nicht.
        </p>
        <label className="ez-account__field">
          <span className="ez-account__label">Eine Seite je Zeile</span>
          <textarea
            rows={4}
            value={hostsInput}
            onChange={(event) => setHostsInput(event.target.value)}
            placeholder="lagekarte.example.org"
            spellCheck={false}
          />
        </label>
        <button
          type="button"
          className="ez-action"
          disabled={busy}
          onClick={() => void run(async () => signedIn(await api.saveHosts(session, hostsInput.split('\n')), secrets))}
        >
          <strong>Speichern</strong>
        </button>
      </section>

      <section className="ez-account__block">
        <h2>Konto löschen</h2>
        <p>Token, Passkeys und Zähler sind dann sofort weg.</p>
        {confirmDelete ? (
          <button
            type="button"
            className="ez-action ez-account__danger"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await api.deleteAccount(session);
                setAccount(null);
                setSession('');
                setSecrets({});
                setMessage('Das Konto ist gelöscht.');
              })
            }
          >
            <strong>Ja, endgültig löschen</strong>
          </button>
        ) : (
          <button type="button" className="ez-action" disabled={busy} onClick={() => setConfirmDelete(true)}>
            <strong>Konto löschen</strong>
          </button>
        )}
      </section>

      {message === '' ? null : (
        <p className="ez-account__note ez-account__note--error" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
