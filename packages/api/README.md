# @einsatzzeichen/api

Die Web-API als Cloudflare Worker (ESZ-176, nicht veröffentlicht): `GET /v1/render.svg` zeichnet
jedes Zeichen aus dem Baukasten als SVG, mit einem kostenlosen Token. Unter `/v1/account/` liegt das
Konto, das nur einen Passkey kennt. Die Kontoseite selbst ist `/api/account/` auf der Website, die
Doku `/docs/anleitungen/web-api/`.

Der Katalog (`/api/v1/catalog.json`, `/zeichen/<slug>.svg|png`) gehört nicht hierher: Er ist eine
Sammlung statischer Dateien der Website und braucht keinen Token.

## Kosten und Grenzen

Alles im Gratis-Tarif eines **eigenen** Cloudflare-Kontos, damit ein volles Tageskontingent nur die
API trifft:

- Workers Free: 100.000 Aufrufe am Tag, 10 ms Rechenzeit je Aufruf. Auch abgelehnte Aufrufe zählen.
- D1 Free: je Bild eine Zeile lesen, eine schreiben (100.000 Schreibvorgänge am Tag).
- Turnstile beim Registrieren, Rate-Limit-Bindung (drei Versuche je IP und Minute, nur im Speicher).
- Ein Cron am Tag löscht Konten, die 180 Tage nicht genutzt wurden.

## Einrichten (nur nach Rubens Go)

```bash
cd packages/api
pnpm dlx wrangler login                       # im eigenen API-Konto
pnpm dlx wrangler d1 create einsatzzeichen-api # Kennung in wrangler.jsonc eintragen
pnpm dlx wrangler d1 migrations apply einsatzzeichen-api --remote
pnpm dlx wrangler secret put SESSION_SECRET    # langer Zufallswert, z. B. openssl rand -base64 48
pnpm dlx wrangler secret put TURNSTILE_SECRET  # aus dem Turnstile-Widget im selben Konto
pnpm run deploy
```

Danach auf der Website (Cloudflare Pages, Umgebungsvariablen des Builds):

- `PUBLIC_EZ_API_ORIGIN` = Adresse des Workers, z. B. `https://einsatzzeichen-api.<konto>.workers.dev`
- `PUBLIC_EZ_TURNSTILE_SITE_KEY` = öffentlicher Schlüssel des Turnstile-Widgets (Domain der Website)

Die Passkey-Domain ist die Website (`RP_ID` in `wrangler.jsonc`). Wechselt sie, gelten die
angelegten Passkeys nicht mehr.

## Entwickeln

Tests laufen mit D1 auf `node:sqlite` und einem Passkey in Software (`src/testing.ts`), ohne Netz:

```bash
pnpm exec vitest run packages/api
```
