-- Konten der Web-API (ESZ-176). Mit Absicht so wenig wie möglich: keine E-Mail, kein Name, keine
-- IP-Adresse, kein Abrufprotokoll. Token und Wiederherstellungscode nur als SHA-256-Prüfsumme.
CREATE TABLE accounts (
  -- base64url der zufälligen WebAuthn-Nutzerkennung (16 Byte)
  id TEXT PRIMARY KEY,
  -- zufällige Kennung wie „K7F3“, damit man das Konto im Passwortmanager wiederfindet
  handle TEXT NOT NULL,
  created_day TEXT NOT NULL,
  -- letzter Abruf oder letzte Anmeldung (JJJJ-MM-TT, UTC); nach 180 Tagen ohne Nutzung gelöscht
  last_used_day TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  -- die ersten Zeichen des Tokens, damit das Konto zeigen kann, welcher gilt
  token_hint TEXT NOT NULL,
  recovery_hash TEXT NOT NULL UNIQUE,
  -- JSON-Liste der Webseiten, von denen der Token in einer Adresse kommen darf
  allowed_hosts TEXT NOT NULL DEFAULT '[]',
  usage_day TEXT NOT NULL DEFAULT '',
  usage_count INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX accounts_last_used_day ON accounts (last_used_day);

CREATE TABLE passkeys (
  -- base64url der Passkey-Kennung
  id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  -- öffentlicher Schlüssel (COSE, base64url); damit kann sich niemand anmelden
  public_key TEXT NOT NULL,
  counter INTEGER NOT NULL,
  transports TEXT NOT NULL DEFAULT '[]',
  created_day TEXT NOT NULL
);

CREATE INDEX passkeys_account_id ON passkeys (account_id);
