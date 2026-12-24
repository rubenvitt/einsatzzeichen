# Anhang C vollständig: Kommandowagen, ELW 1 und 2, Wechsellader, GW-L1 und GW-L2

> Stand: 24. Dezember 2026
> Status: Umsetzung zu ESZ-18 (Zunder), zweiter von zwei Teilen (nach
> `2026-12-24-esz-18-anhang-c1-vollstaendig.md`)

## Anlass

Nach dem ersten Teil fehlten in Anhang C noch sechs Beispiele: C.2.1, C.2.2, C.2.3, C.2.19,
C.2.21 und C.2.22, die letzten beiden je mit Alternative. Allen gemeinsam: Sie tragen kein
Piktogramm aus Kapitel 4, nur Körper, Kürzel und bei den Führungsfahrzeugen eine Kappe.

## Messung

Methode wie im ersten Teil (mm = pt × 32 / 90,709). Körper ist überall das Landfahrzeug der
Feuerwehr mit Kategorie 1 (zwei Räder bei x 3,75 und 28,25 wie C.2.4).

| | Körper | Inhalt | Rasterabgleich (Fläche) |
|---|---|---|---|
| C.2.1 Kommandowagen | Landfahrzeug | schwarze Kappe bis 4,25 mm unter die Sehne, „KdoW“ darunter | 0,74 % |
| C.2.2 Einsatzleitwagen 1 | Landfahrzeug | Kappe, „ELW 1“ | 0,63 % |
| C.2.3 Einsatzleitwagen 2 | Landfahrzeug | Kappe, „ELW 2“ | 0,61 % |
| C.2.19 Wechselladerfahrzeug | `roll-off-loader` aus 5.1.1.8 | ohne Lauf | 0,10 % |
| C.2.21 Gerätewagen Logistik 1 | Landfahrzeug mit Fußband | „GW-L1“, Alternative „L1“ | 0,75 % / 0,25 % |
| C.2.22 Gerätewagen Logistik 2 | Landfahrzeug mit Fußband | „GW-L2“, Alternative „L2“ | 0,80 % / 0,27 % |

Die Kappe ist am Original eine gefüllte Fläche: oben die Dachkurve des Landfahrzeugs, unten
eine Waagerechte auf y 10,0 (Körperoberkante 5,75, Sehne 5,75, also 4,25 mm darunter). Die
Kürzel der Führungsfahrzeuge haben die Versalhöhe des Profils (2,9192 mm), stehen aber auf
y 14,5, also 8,75 mm unter der Körperoberkante statt 6,75. Linke Tintenkante 2,8677 (`K`) bzw.
2,8681 (`E`); daraus der Anker 1,5293 mm wie bei C.2.10. Die Gerätewagen setzen ihre Kürzel im
Profildefault (Grundlinie y 12,5).

Was nach den Messwerten übrig bleibt, ist Schrift: Die Katalogschrift läuft etwas breiter als
die Referenzschrift.

## Entscheidung

1. **Eine neue technische Körpermarke** `land-solid-cap-4.25mm`
   (`core/src/geometry/body-marks-anhang-c/command.ts`). Sie folgt der Dachkurve des
   Landfahrzeugs und ist nicht die Kappe `circle-solid-cap-4mm` der Leitstelle D.2.5, die zum
   Kreiskörper gehört.
2. **Der Wechsellader** nimmt den Körper `roll-off-loader` aus 5.1.1.8 in Feuerwehrfarbe;
   Rahmen, Haken und Behälter fallen mit 5.1.1.8 zusammen. Keine neue Geometrie.
3. **Die Gerätewagen Logistik** nehmen die Körpervariante `foot-band` (wie F.2.13). Keine neue
   Geometrie.
4. **Acht Rezepte** mit Manifestzeile, eigenem technischem Review, offenem Fachreview,
   Snapshots, Zeile in der verbatim-Tabelle und benannten Ausnahmen (`inBodyInk` überall mit
   Lauf, `topLeftMetrics` an C.2.1 bis C.2.3). Dazu **sechs Einträge im Katalog benannter
   Zeichen** (`feuerwehr.kommandowagen`, `…einsatzleitwagen-1`, `…einsatzleitwagen-2`,
   `…wechselladerfahrzeug`, `…geraetewagen-logistik-1`, `…geraetewagen-logistik-2`).
5. **Der Umfang nennt `C` als ganzen Anhang** statt `C.1` und 25 einzelner C.2-Nummern. Belegt
   durch den Test „führt Anhang C lückenlos“ in `coverage-manifest.test.ts`.
6. **Versionierung:** neue Kennung in `TECHNICAL_BODY_MARK_IDS`, neue Katalog-IDs:
   Minor-Release. Das Format bleibt `{"v":1}`.

## Was offen bleibt

- Alle acht Zeilen stehen fachlich auf `pending`.
- Die Alternative von C.2.24 bleibt `deferred` (bildgleich mit C.2.20#alternative, wartet auf
  das Fachreview). Sie ist keine eigene Abschnittsnummer; `C` im Umfang bleibt davon unberührt.
