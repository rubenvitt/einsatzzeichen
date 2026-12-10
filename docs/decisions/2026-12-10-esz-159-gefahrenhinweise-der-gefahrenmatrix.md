# Gefahrenhinweise für die Gefahrenmatrix: acht Typen ohne Zeichen

Stand: 10.12.2026

## Anlass

Lifeline Hub zeigt Gefahrengebiete mit dem Zeichen „Gefahr“ (5.8.1) und dem Gefahrenhinweis der
führenden Gefahr (LLH-2306, wie Schäden in LLH-1115). Die Gefahrenmatrix (AAAA-C-EEEE) kennt
13 Gefahrentypen. Für acht davon fehlt ein Hinweis: Atemgifte, Angstreaktion, Ausbreitung,
Erkrankung/Verletzung, Einsturz, Absturz, Brand und Durchbruch. ESZ-159 prüft, ob es für sie in
DV 102 oder einer anerkannten Sammlung einen Hinweis gibt. Eigene Zeichen erfindet das Projekt
nicht (Spec `schaden-gefahr`, LLH-1341).

## Geprüfte Quellen

| Quelle | Gefahrenhinweise darin |
|---|---|
| `babz-svg-2025` (Baseline, alle 661 Referenzdateien, `packages/conformance/src/fingerprints.json`) | 5.8.1.6 bis 5.8.1.12: Wassereinbruch, gefährliche Stoffe, Radioaktivität, elektrische Energie, Mineralöl, Explosion, explosionsfähige Kampfmittel |
| `skk-2010` (DLRG DV 102, 1. Auflage 2011, 10.9.20 bis 10.9.28, S. 48–49) | dieselben sieben: Radioaktivität, elektrische Energie, gefährliche Stoffe, Mineralöl, Wassereinbruch, Kampfmittel/Explosivstoffe, Explosion |
| `phjardas/taktische-zeichen` (MIT, Vergleichskorpus) | keine Gefahrenhinweise, nur Grundzeichen Gefahr (vermutet, akut) und die drei Brandphasen |
| `jonas-koeritz/Taktische-Zeichen` (CC BY 4.0, Vergleichskorpus) | die sieben aus DV 102, dazu „Gas“ und „Luftmangel“ als Buchstaben im Dreieck, ohne Quellenangabe |

Alle sieben Hinweise aus DV 102 stehen schon als `StateId` in der Bibliothek
(`STATE_IDS` in `packages/schema/src/taxonomy.ts`). Lifeline Hub nutzt davon bisher fünf.

## Befund je Typ

| Gefahrentyp | Ergebnis | Begründung |
|---|---|---|
| Atemgifte | kein Hinweis in DV 102 | Weder 5.8.1 (2025) noch 10.9 (2011) führen ihn. „Gas“ und „Luftmangel“ gibt es nur bei jonas-koeritz, ohne Beleg, und sie decken Atemgifte nur teilweise ab. |
| Angstreaktion | kein Hinweis in DV 102 | In keiner Quelle. |
| Ausbreitung | kein Hinweis in DV 102 | In keiner Quelle als Hinweis. 2.16 „Brandausbreitung“ ist eine Linie (`fire-spread`), kein Zustand im Dreieck. |
| Erkrankung/Verletzung | kein Hinweis in DV 102 | In keiner Quelle als Gefahrenhinweis. 5.8.8 beschreibt den Zustand von Personen (verletzt, kontaminiert, …), nicht eine Gefahr für Einsatzkräfte. |
| Einsturz | kein Hinweis in DV 102 | In keiner Quelle. 5.8.4 (angeschlagen, teilzerstört, zerstört) beschreibt eingetretenen Schaden, keine Gefahr. |
| Absturz | kein Hinweis in DV 102 | In keiner Quelle. |
| Brand | kein Hinweis in DV 102 | In keiner Quelle als Gefahrenhinweis. Die Brandphasen 5.8.5 sind Zustände eines Brandes, keine Gefahrenart. |
| Durchbruch | kein Hinweis in DV 102 | In keiner Quelle. |

## Entscheidung

- **Die Bibliothek bekommt keine neue `StateId`.** Für keinen der acht Typen gibt es einen
  belegten Hinweis. Die Liste der Gefahrenhinweise in 5.8.1 ist vollständig umgesetzt.
- **„Gas“ und „Luftmangel“ aus jonas-koeritz werden nicht übernommen.** Sie stehen in keiner
  DV 102, die Sammlung nennt keine Quelle, und „Gas“ oder „Luftmangel“ bilden Atemgifte nur zum
  Teil ab. Sie aufzunehmen hieße, ein Zeichen zu erfinden.
- **Für Lifeline Hub bleibt das leere Dreieck richtig.** Für diese acht Typen zeigt 5.8.1 die
  Gefahr ohne Hinweis. `GEFAHRENHINWEIS` in `frontend/src/zeichen/fachobjektZeichen.ts` braucht
  keinen neuen Eintrag.

## Hinweis für Lifeline Hub

`mineral-oil-hazard` (5.8.1.10) und `explosive-ordnance-hazard` (5.8.1.12) sind ausgeliefert,
aber in `GEFAHRENHINWEIS` nicht eingetragen. In der Gefahrenmatrix passen sie zu C (Chemische
Stoffe) und E (Explosion). Ob Lifeline Hub sie für eine Untergliederung dieser Typen nutzt,
entscheidet Lifeline Hub.
