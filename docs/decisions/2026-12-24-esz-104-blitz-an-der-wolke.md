# Blitz an der Wolke auf halbe Höhe

Stand: 24.12.2026 (ESZ-104; Varianten vorgelegt am 23.12., Größe C gewählt von Ruben am 24.12.2026)

## Anlass

Regen, Hagel und Gewitter an der Wolke sind seit dem 29.09.2026 wie der belegte Schnee gebaut
(`2026-09-28-lfh-565-kapitel-5-8-bausteine.md` §10.3): Jede Marke füllt das Band der kleinen Flocke,
y 23 bis 29. Den Blitz aus 5.8.7.7 (18 mm hoch) verkleinerte das auf 1/3. Die Kopfarme wurden
rund 1 mm lang, und bei 0,5 mm Strich verlief der Pfeilkopf. Auf der Lagekarte (34 px) war der
Blitz kaum noch als Blitz zu erkennen. Die Größe war ausdrücklich offen.

## Geprüfte Varianten

Gerendert je „schwach“ und „extrem“, in echten Pixeln bei 34 px (1× und 2×) und als Vektor:

| Variante | Höhe | Lage | Ergebnis |
| --- | --- | --- | --- |
| A | 1/3, 6 mm | y 23–29 (Band) | Pfeilkopf verläuft, bisheriger Stand |
| B | 4/9, 8 mm | y 22,5–30,5 | Kopf ab 2× erkennbar |
| C | 1/2, 9 mm | y 22–31 | Kopf am deutlichsten, nutzt den Raum unter der Wolke |
| D | 1/3, 6 mm, Kopf 1/2 | y 23–29 | im Band, aber Pfeilkopf nicht maßstäblich |

3/4 wie bei der Flocke (13,5 mm) schied aus: Der Blitz überdeckte die Wolke (Unterkante y 21).

## Entscheidung

**Variante C.** Der Blitz an der Wolke ist der ganze Blitz aus 5.8.7.7 auf 1/2 (9 mm), Mitte auf
(x | 26,5), also y 22 bis 31: 1 mm Luft zur Wolke, 1 mm zum Rand des 32-mm-Felds. Teilung (8 mm,
mittig auf x 16), Anzahl je Stufe und Strich (0,5 mm) bleiben. Der Blitz ist damit die einzige
Marke, die das Band der Flocke verlässt; Regen und Hagel bleiben im Band.

Gebaut in `packages/core/src/geometry/weather.ts` (`CLOUD_LIGHTNING_HEIGHT_MM`,
`CLOUD_LIGHTNING_CENTER_Y_MM`). Der Befund `weather-thunderstorm` in `WEATHER_CLOUD_PRECIPITATION`
verweist auf diese Notiz (`decidedOn: 2026-12-24`). Es bleibt eine Übertragung, kein Beleg.
