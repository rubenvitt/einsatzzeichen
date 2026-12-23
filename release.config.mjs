/**
 * Automatische Versionierung und Veröffentlichung mit semantic-release.
 *
 * Ablauf pro Push auf main (.github/workflows/release.yml):
 *  0. exec prüft vorab (verifyConditions), ob jedes publizierbare Paket schon auf npm existiert —
 *     Trusted Publishing kann keine neuen Pakete anlegen (`scripts/release/check-registry.mjs`).
 *  1. commit-analyzer bestimmt aus den Conventional Commits die nächste Version
 *     (feat → minor, fix/perf/refactor → patch, BREAKING CHANGE/`!` → major).
 *  2. Claude schreibt deutschsprachige Release Notes (`scripts/release/ki-notizen.mjs`: ein
 *     Aufruf der Messages-API über `@anthropic-ai/sdk`, ohne Werkzeuge). Angemeldet wird per
 *     Workload Identity Federation (GitHub-OIDC, Schritt „Claude-Anmeldung“ in `release.yml`),
 *     nicht mit festem Schlüssel.
 *     Ohne Anmeldung oder bei unbrauchbarem Text gelten die konventionellen Notizen, mit
 *     Warnung — ein Release scheitert nie an Prosa.
 *  3. changelog schreibt CHANGELOG.md fort.
 *  4. exec setzt die Version in alle package.json und publiziert die Pakete per
 *     `scripts/release/publish.mjs` in die npm-Org @einsatzzeichen. Das Skript vergleicht mit
 *     dem letzten Release-Tag und überspringt npm ganz, wenn sich kein publizierbares Paket
 *     bewegt hat — ein reines Website-, Doku- oder CI-Release bekommt Tag, CHANGELOG und
 *     GitHub-Release, schiebt aber keine unveränderten Pakete nach. Sonst bekommt jedes Paket
 *     eine Kopie von CHANGELOG.md mit dem Eintrag dieser Version (`copy-changelog.mjs`).
 *  5. git committet CHANGELOG.md und die package.json zurück auf main.
 *  6. github legt das GitHub-Release an und kommentiert erledigte Issues/PRs.
 *
 * Seit semantic-release 26 ist die CLI eine dünne Hülle um `@semantic-release/core`; die Plugins
 * ab commit-analyzer 14, release-notes-generator 15, changelog 8, exec 8, git 12 und github 13
 * verlangen den Kern als Peer (LLH-2596). Kern und jedes Plugin stehen deshalb direkt in
 * package.json: der Kern lädt ein Plugin zuerst aus seinem eigenen Umfeld, dann aus diesem
 * Verzeichnis, und ohne Eintrag liefen still die Fassungen, die die CLI mitbringt.
 * `conventionalcommits` 10 braucht `conventional-changelog-writer@9`, den
 * release-notes-generator 15 mitbringt; der frühere Pin auf 9 ist gefallen.
 *
 * @type {import('semantic-release').GlobalConfig}
 */
export default {
  repositoryUrl: 'https://github.com/rubenvitt/einsatzzeichen',
  branches: ['main'],
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'conventionalcommits',
        releaseRules: [
          { type: 'refactor', release: 'patch' },
          { type: 'perf', release: 'patch' },
        ],
      },
    ],
    /*
     * Die Hülle reicht `preset` an den konventionellen Generator (Rückfall und Quelle der
     * Versionskopfzeile mit Vergleichslink und Datum); `promptTemplate` wird der ganze Prompt,
     * ohne System-Prompt. `{{version}}` und `{{commits}}` (Pflicht) setzt `promptAus` an jeder
     * Stelle ein, andere Platzhalter gibt es nicht. Wie und warum eine Hülle, steht in ihrem
     * Kopf. Die Versionsüberschrift schreibt deshalb nicht das Modell.
     */
    [
      './scripts/release/ki-notizen.mjs',
      {
        preset: 'conventionalcommits',
        promptTemplate: `Erstelle Release Notes für Version {{version}} des Projekts Einsatzzeichen – ein semantisches Symbolsystem für taktische Zeichen der Gefahrenabwehr (npm-Pakete unter @einsatzzeichen, u.a. core, conformance, react, web-component, maplibre, qgis, cli).

Hier sind die Commits dieses Releases:

\`\`\`json
{{commits}}
\`\`\`

WICHTIG: Deine Antwort darf NUR die Release Notes im Markdown-Format enthalten. Kein zusätzlicher Text, keine Erklärungen, keine Überschrift mit der Versionsnummer.

Die Release Notes sollen:

1. Auf Deutsch geschrieben sein
2. Änderungen thematisch nach Bereichen gruppieren (z.B. "Katalog", "Rendering", "Website", "CLI") statt nach Commit-Typ (Feature/Bugfix)
3. Technische Commit-Messages in benutzerfreundliche Beschreibungen übersetzen
4. Wichtige Änderungen hervorheben, die Nutzerinnen und Nutzer der Pakete betreffen
5. Rein technische Commits weglassen (CI-Fixes, Linter-Config, Refactoring ohne User-Impact, Release-Pipeline-Änderungen)
6. Bugfixes den jeweiligen Bereichen zuordnen, nicht separat auflisten
7. Keine Commit-Hashes, keine Aufgaben-Kennungen (LFH-…, ESZ-…) oder Aufgaben-Links (zunder.rubeen.dev/…), keine Pull-Request-Nummern
8. Nichts behaupten, was nicht aus den Commits hervorgeht
9. Markdown-Formatierung mit ## für Abschnitts-Überschriften
10. Kompakt und scanbar sein – Qualität vor Quantität
11. Breaking Changes prominent am Anfang unter "## ⚠️ Breaking Changes" hervorheben. Jeder Eintrag nennt die betroffene API (Export, Typ, Funktion, Feld) oder Regel-ID wörtlich in Backticks und schließt mit einem Migrationshinweis: was Verbraucherinnen und Verbraucher ändern müssen, damit ihr Code weiterläuft. Ohne Breaking Changes entfällt der Abschnitt.
12. Neue Prüfregeln, die bisher gültige Eingaben ablehnen, mit ihrer Regel-ID unter den Breaking Changes aufführen

Starte direkt mit den Release Notes, gruppiert wie oben beschrieben, mit ## ...`,
      },
    ],
    [
      '@semantic-release/changelog',
      {
        changelogFile: 'CHANGELOG.md',
      },
    ],
    [
      '@semantic-release/exec',
      {
        verifyConditionsCmd: 'node scripts/release/check-registry.mjs',
        prepareCmd: 'node scripts/release/set-version.mjs ${nextRelease.version}',
        publishCmd: 'node scripts/release/publish.mjs ${lastRelease.gitTag}',
      },
    ],
    [
      '@semantic-release/git',
      {
        assets: ['CHANGELOG.md', 'package.json', 'packages/*/package.json'],
        message: 'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
      },
    ],
    [
      '@semantic-release/github',
      {
        successComment:
          // Link direkt aus dem Tag bauen: `releases` enthält auch die Einträge von exec (ohne url),
          // die vor dem GitHub-Release stehen — `releases[0].url` war dadurch leer.
          '🎉 Dieses Issue/PR wurde in Release [${nextRelease.gitTag}](https://github.com/rubenvitt/einsatzzeichen/releases/tag/${nextRelease.gitTag}) veröffentlicht.',
        failComment: '❌ Das Release ist fehlgeschlagen. Details in den CI-Logs.',
      },
    ],
  ],
};
