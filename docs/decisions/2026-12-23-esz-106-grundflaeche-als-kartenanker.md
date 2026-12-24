# Grundfläche als Kartenanker (`Drawing.baseArea`)

Stand: 23.12.2026 (ESZ-106, Folgeaufgabe aus LFH-577, siehe
`2026-09-29-lfh-561-zugaengliche-api.md` §6). Entwurf von Ruben am 24.12.2026 freigegeben: Rand
ins Raster (A), und zwar als Vorgabe.

## Anlass

Ein Hinweis „?“/„!“ links neben Person oder Verband verbreitert die Zeichenfläche auf 36 × 32 mm;
die Grundfläche liegt bei x 4…36. Mehrere Randmarken oder eine Tendenz rechts verschieben sie
weiter. Die Zustandsplatzierung kannte die Grundfläche (`baseAreaMm`), die Zeichnung nicht. MapLibre
und QGIS setzen die Mitte der ganzen Fläche auf den Ort, also 2 mm (oder mehr) neben die Mitte der
Grundfläche.

## Entscheidung

- **Schema:** `Drawing.baseArea?: DrawingArea` (`minX`, `minY`, `maxX`, `maxY` in ViewBox-mm).
  Nur gesetzt, wenn die Grundfläche nicht die ganze Fläche ist. Alle übrigen Zeichnungen,
  Snapshots und SVG-Ausgaben bleiben bytegleich. Renderer geben das Feld nicht aus. Ein Rechteck
  statt eines Punkts: die Vorlage vermisst die Fläche, der Punkt folgt daraus.
- **core:** `stateDrawing` (vermessen) und `composeDerivedStates` (abgeleitet) übernehmen
  `placement.baseAreaMm`; `draw` reicht es durch. Neu in der Wurzel: `baseAreaOf(drawing)` und
  `anchorOf(drawing)` (Mitte der Grundfläche). Eine Grundfläche außerhalb der ViewBox wirft.
- **maplibre:** Option `anchor: 'canvas' | 'base-area'` an `createStyleImage`/`addSymbolImage`,
  Vorgabe `'base-area'` (Rubens Wahl: sofort richtig für alle). `'canvas'` behält das Bild wie bis
  7.3. Folge der Vorgabe: Zeichen mit abweichender Grundfläche liefern ein breiteres Bild (Hinweis
  an Person/Verband 40 statt 36 bei `size: 36`); alle übrigen bleiben gleich. `'base-area'` legt
  einen durchsichtigen Rand an die kürzere Seite, sodass die Grundflächenmitte in der Bildmitte
  liegt. Gerechnet in Gerätepixeln: der Anker
  wird einmal gerundet (≤ ½ Gerätepixel), danach exakt mittig. Gewählt statt einer Hilfe für
  `icon-offset`, weil der Rand mit jeder `icon-anchor`-Einstellung und auch in DOM-Markern wirkt
  und keinen Ausdruck je Feature braucht.
- **qgis:** `offset` je Symbol aus der Grundfläche, immer (Korrektur der erzeugten Bibliothek).
  QGIS setzt die SVG-Mitte auf den Punkt, `size` ist die SVG-Breite, `offset` in mm auf der Karte
  mit y nach unten: `((W/2 − ax) · s/W, (H/2 − ay) · s/W)`. Ohne abweichende Grundfläche `0,0`.

## Offen

- Lifeline Hub nutzt `@einsatzzeichen/maplibre`; mit der Vorgabe genügt dort das Update auf 7.4,
  ein Umbau ist nicht nötig. Wer im Hub die Bildbreite fest annimmt, muss sie aus dem Bild lesen.
- Die Befehlsstelle (D.1.1, 32 × 46 mm) und Zeichen mit Fuß tragen kein `baseArea`; ob ihr
  Kartenpunkt anders liegt (Fußpunkt), ist nicht Teil dieser Entscheidung.
