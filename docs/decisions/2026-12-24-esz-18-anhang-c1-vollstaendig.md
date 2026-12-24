# C.1 vollständig: Fachzug, Fachdienst Brandschutz, ABC-Erkundungsgruppe, Gefahrstoffzug, ATF und Tauchergruppe

> Stand: 24. Dezember 2026
> Status: Umsetzung zu ESZ-18 (Zunder), erster von zwei Teilen (C.1, danach C.2)

## Anlass

ESZ-18 sammelt die Beispiele aus Anhang C, die noch kein Rezept haben. Laut `pnpm cli coverage`
fehlten am 23. Dezember 2026 zwölf: C.1.5, C.1.6, C.1.9, C.1.11, C.1.12, C.1.15 sowie C.2.1,
C.2.2, C.2.3, C.2.19, C.2.21 und C.2.22. Zugeschnitten ist in zwei Teile; dieser schließt C.1.

## Messung

Alle sechs Referenzdateien vermessen (Methode `2026-09-19-masse-an-der-referenz-ablesen.md`,
mm = pt × 32 / 90,709; Umrisse auf die Mittellinie zurückgerechnet, ± 0,25 bzw. ± 0,3536 an
45°-Kanten). Körper ist überall die Formation 30 × 20 mm der Feuerwehr.

| | Stärke | Inhalt | Rasterabgleich (Fläche) |
|---|---|---|---|
| C.1.5 Fachzug | zug | Lauf „FZ-“ links: Tinte x 2,61…11,68, Grundlinie y 18,0, Versalhöhe 4,87 | 0,38 % |
| C.1.6 Fachdienst Brandschutz | Verband I | Löschmarke aus C.1.1 bis C.1.3, „FD“ oben links | 0,20 % |
| C.1.9 ABC-Erkundungsgruppe | gruppe | Zange mit Messstrich aus C.1.7 | 0,01 % |
| C.1.11 Gefahrstoffzug | zug | C.1-Zange allein, Kreuzung 0,5 mm über der Mitte, Reichweite 6,5 | 0,02 % |
| C.1.12 Analytische Task Force | zug | kleinere Zange (Köpfe r 1,75) 3 mm über der Mitte, Reichweite 5,5, Messstrich, darunter „ATF“ auf y 24,0 | 0,69 % |
| C.1.15 Tauchergruppe | gruppe | zwei Wellen 1,5 mm hoch (Täler 3 und 5,5 mm über der Mitte), Raute mit halber Diagonale 4, 2,5 mm unter der Mitte | 0,41 % |

Die Abweichungen von C.1.5 und C.1.12 kommen aus den Läufen: die Katalogschrift läuft etwas
breiter als die Referenzschrift. Anker 5,95 bis 6,05 für „FZ-“ sind gleich gut; die mittige
Lage für „ATF“ ist besser als jede verschobene (14,8 und 14,9 schlechter).

## Entscheidung

1. **Zwei neue Fassungen an der Formation** (`BODY_MARK_RENDITIONS`, LFH-786):
   - `tongs-only` für `cbrn-protection` (C.1.11). Die Grundfassung von 4.1.1 an der Formation
     ist die Fachdienstteilung aus F.1.2; der Gefahrstoffzug zeichnet stattdessen die Zange
     allein, mit denselben Maßen wie die Zange in C.1.7.
   - `raised-small-tongs` für `cbrn-detection` (C.1.12): kleinere Köpfe
     (`C1_SMALL_TONGS_HEAD`), damit unter der Zange ein Lauf Platz hat.
2. **Eine neue technische Körpermarke** `formation-two-high-waves-diamond` (C.1.15). Sie ist
   nicht `formation-two-waves-diamond` aus I.1.1 bis I.1.4: dort sind die Wellen 1 mm hoch und
   2 mm voneinander entfernt, und die Raute sitzt anders (3,75 % Fläche Unterschied).
3. **Ein vermessener Anker am Formationsprofil** (`measuredCenterAnchorsFromBodyLeftMm: [6]`) für
   „FZ-“ in C.1.5. `validateSpec()` nimmt `centerAnchorFromBodyLeftMm` weiterhin nur an, wo der
   Wert vermessen ist.
4. **Sechs Rezepte** mit Manifestzeile, eigenem technischem Review, offenem Fachreview,
   Snapshots, Zeile in der verbatim-Tabelle und **Eintrag im Katalog benannter Zeichen**
   (`feuerwehr.fachzug`, `…fachdienst-brandschutz`, `…abc-erkundungsgruppe-einer-feuerwehr`,
   `…gefahrstoffzug`, `…analytische-task-force`, `…tauchergruppe-einer-feuerwehr`).
5. **Der Umfang nennt `C.1` als ganzen Abschnitt** statt neun Einzelnummern. Belegt durch den
   Test „führt C.1 lückenlos“ in `coverage-manifest.test.ts`.
6. **Versionierung:** neue Kennungen in `TECHNICAL_BODY_MARK_IDS` und `BODY_MARK_RENDITIONS`,
   neue Katalog-IDs: Minor-Release. Das Format bleibt `{"v":1}`.

## Was offen bleibt

- Alle sechs Zeilen stehen fachlich auf `pending`.
- C.1.5 zeigt „FZ-“ mit Bindestrich: die Quelle lässt offen, welche Fachrichtung angehängt wird.
  Das Rezept zeichnet die Vorlage so, wie sie steht.
- C.2 (Kommandowagen, ELW 1 und 2, Wechsellader, GW-L1 und GW-L2) folgt im zweiten Teil.
