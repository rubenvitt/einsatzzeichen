# @einsatzzeichen/api

Die Web-API als Cloudflare Worker (ESZ-176), unter `https://einsatzzeichen-api.dev7320.workers.dev`:
`GET /v1/render.svg` zeichnet jedes Zeichen aus dem Baukasten als SVG, mit einem kostenlosen Token.
`POST /mcp` ist der MCP-Server für KI-Werkzeuge (`src/mcp.ts`, offizielles SDK
`@modelcontextprotocol/server`, zustandslos, Fassung 2026-07-28 und ältere mit `initialize`). Er
holt den Katalog von der Website (`src/catalog.ts`) und zählt jeden Werkzeugaufruf gegen denselben
Topf wie `render.svg`.
Unter `/v1/account/` liegt das Konto, das nur einen Passkey kennt. Die Kontoseite selbst ist `/api/account/` auf der Website, die
Doku `/docs/anleitungen/web-api/`.

Der Katalog (`/api/v1/catalog.json`, `/zeichen/<slug>.svg|png`) gehört nicht hierher: Er ist eine
Sammlung statischer Dateien der Website und braucht keinen Token.

## Kosten und Grenzen

Alles im Gratis-Tarif von Rubens Cloudflare-Hauptkonto (Entscheidung 31.12.2026). Die API teilt
sich das Tageskontingent mit den anderen Workern dort; wird es knapp, zieht sie in ein eigenes
Konto um.

- Workers Free: 100.000 Aufrufe am Tag je Konto, 10 ms Rechenzeit je Aufruf. Auch abgelehnte
  Aufrufe zählen.
- D1 Free: je Bild oder Werkzeugaufruf eine Zeile lesen, eine schreiben (100.000 Schreibvorgänge am Tag).
- 1.000 Aufrufe am Tag je Konto, `render.svg` und MCP-Werkzeuge zusammen (Ruben 31.12.2026: „ein
  Topf“). Verbindungsaufbau und Werkzeugliste zählen nicht.
- Turnstile beim Registrieren, Rate-Limit-Bindung (drei Versuche je IP und Minute, nur im Speicher).
- Ein Cron am Tag löscht Konten, die 180 Tage nicht genutzt wurden.

## Betrieb

Eingerichtet am 31.12.2026:

- **Deploy:** Workers Builds im Konto baut bei jedem Push auf `main` (Wurzel des Repos,
  `pnpm install --frozen-lockfile`, dann `pnpm --filter @einsatzzeichen/api run deploy`).
- **D1** `einsatzzeichen-api` (Kennung in `wrangler.jsonc`). Neue Migrationen von Hand:
  `pnpm dlx wrangler@4 d1 migrations apply einsatzzeichen-api --remote`, vor dem Push auf `main`.
- **Geheimnisse** am Worker: `SESSION_SECRET` (Zufallswert) und `TURNSTILE_SECRET` (Widget
  „einsatzzeichen-api Konto“, Domain `einsatzzeichen.rubeen.dev`). Ein Deploy behält sie.
- **Nutzungszahlen:** Workers Analytics Engine, Datensatz `einsatzzeichen_api` (`src/usage.ts`).
  Je Aufruf ein Punkt mit Art, Ergebnis, Status, Thema und Schrift (MCP: `mcp:<werkzeug>`), täglich einer mit den
  Kontozahlen des Vortags. Kein Konto, kein Token, keine IP, keine Beschreibung. Grafana liest das
  über die SQL-API (Dashboard im Repo `rubenvitt/r-server`, `stacks/grafana/gen/einsatzzeichen.py`).
- **Website** (Cloudflare Pages, nur Produktion): `PUBLIC_EZ_API_ORIGIN` = Adresse des Workers,
  `PUBLIC_EZ_TURNSTILE_SITE_KEY` = öffentlicher Schlüssel des Widgets. Ohne sie (etwa in
  Vorschauen) sagt die Kontoseite, dass die Anmeldung nicht freigeschaltet ist.

Die Passkey-Domain ist die Website (`RP_ID` in `wrangler.jsonc`). Die Kontoseite leitet von den
Zweitadressen (`einsatzzeichen.dev`, `einsatz-zeichen.rubeen.dev`) auf `einsatzzeichen.rubeen.dev`
um. Wechselt die Hauptadresse, gelten die angelegten Passkeys nicht mehr; Token und
Wiederherstellungscode bleiben gültig.

## Entwickeln

Tests laufen mit D1 auf `node:sqlite` und einem Passkey in Software (`src/testing.ts`), ohne Netz:

```bash
pnpm exec vitest run packages/api
```
