/** Alle Längen im IR sind Millimeter. Die Umrechnung geschieht ausschließlich im Renderer. */
export type Length = number;

export type Point = readonly [Length, Length];

export type ColorToken =
  | 'schwarz'
  | 'funktionslauf-kontrast'
  | 'koerperlauf-kontrast'
  | 'weiss'
  | 'rot'
  | 'blau'
  | 'gelb'
  | 'gruen'
  | 'hellgruen'
  | 'orange'
  | 'braun'
  | 'grau'
  | 'hellgrau'
  | 'hellblau';

/** Hexfarbe am Rendererrand. Das IR selbst trägt weiterhin ausschließlich semantische Tokens. */
export type RgbHex = `#${string}`;

/** Ein Theme muss jeden Farbtoken auflösen; partielle Paletten würden still auf Defaults fallen. */
export type ColorPalette = Readonly<Record<ColorToken, RgbHex>>;

/** Aus dem BABZ-Referenzbestand abgeleitete Organisations- und Signalfarben. */
export const PALETTE: ColorPalette = Object.freeze({
  schwarz: '#000000',
  /** Quellengetreuer Rollenlauf; nur das Drucktheme darf ihn zur Kontrasterhaltung invertieren. */
  'funktionslauf-kontrast': '#000000',
  /**
   * Quellengetreuer schwarzer Körperlauf auf Feuerwehrrot (LFH-786, C.1.8 „P“). In Farbe schwarz
   * wie die Referenz; nur das Drucktheme hebt ihn auf Weiß, weil Druckrot `#666666` gegen Schwarz
   * die Textschwelle verfehlt. Begründung und Kontrastwerte an `PRINT_MONOCHROME_PALETTE`.
   */
  'koerperlauf-kontrast': '#000000',
  weiss: '#ffffff',
  rot: '#fa1919',
  blau: '#003296',
  gelb: '#fafa00',
  gruen: '#14a01e',
  hellgruen: '#64dc32',
  orange: '#fa8c00',
  braun: '#b4783c',
  grau: '#787878',
  hellgrau: '#bebebe',
  hellblau: '#3264fa',
});

/** Die beiden Tinten der Palette: Schriftfarben für Läufe, keine Körperfläche. */
export type InkToken = 'funktionslauf-kontrast' | 'koerperlauf-kontrast';

/** Ein Palettentoken, der eine Körperfläche füllen darf. */
export type TechnicalFillToken = Exclude<ColorToken, InkToken>;

const INK_TOKENS: ReadonlySet<string> = new Set(
  Object.keys({
    'funktionslauf-kontrast': true,
    'koerperlauf-kontrast': true,
  } satisfies Record<InkToken, true>),
);

/**
 * Der Wertevorrat von `SymbolSpec.technicalFill` (LFH-990): jeder Palettentoken außer den
 * Tinten, in der Reihenfolge der Palette. `funktionslauf-kontrast` und `koerperlauf-kontrast`
 * färben nur Schrift; das Drucktheme hebt sie eigens gegen den Körper, auf dem sie stehen. Als
 * Füllung gäbe es diesen Körper nicht.
 *
 * `SymbolSpec.technicalFill` bleibt im Typ `ColorToken`, damit die Korrektur keinen Verbraucher
 * bricht; die Regel `technical-fill-token-invalid` weist die Tinten zur Laufzeit ab.
 */
export const TECHNICAL_FILL_TOKENS: readonly TechnicalFillToken[] = Object.freeze(
  (Object.keys(PALETTE) as ColorToken[]).filter(
    (token): token is TechnicalFillToken => !INK_TOKENS.has(token),
  ),
);

export const DEFAULT_STROKE_WIDTH_MM = 0.5;
export const DEFAULT_VIEWBOX_MM = { width: 32, height: 32 } as const;

/** Drehung um einen expliziten Mittelpunkt. Die Referenz zeichnet gedrehte Quadrate so. */
export interface Rotation {
  angle: number;
  cx: Length;
  cy: Length;
}

/**
 * Verschiebung in Millimetern. Ausschließlich an Gruppen belegt: an einem Primitiv, das zugleich
 * `rotate` trägt, hätte sie dasselbe Problem wie `shiftY` — sie träfe die Koordinate, nicht das
 * Rotationszentrum. Auf der Gruppe wirkt sie nach außen auf das fertige Ergebnis und ist damit
 * von der Drehung der Kinder unabhängig.
 */
export interface Translation {
  dxMm: Length;
  dyMm: Length;
}

export interface Transform {
  rotate?: Rotation;
  translate?: Translation;
}

/**
 * Fachliche Rolle eines Primitivs. Steuert Fingerprint-Vergleich und Kompositionslogik.
 *
 * `label` trägt die Beschriftungen **im** Körper (Anhang E: Kürzel in der Mitte,
 * Organisations- und Zusatzkürzel unten) und ist damit von `foot` unterschieden, das den
 * Textlauf **unterhalb** des Körpers bezeichnet. Beide sind Text, aber nicht dieselbe Zone:
 * `foot` hängt außen an der Körperunterkante, `label` liegt innen auf der Körperfläche und
 * trägt deshalb auch eine andere Farbe (weiß auf der Organisationsfarbe statt schwarz auf der
 * Oberfläche). `innerField` bleibt weiterhin unbelegt — es bezeichnet die *Fläche* des
 * Innenfelds, nicht ihre Beschriftung.
 *
 * `chassis` trägt die Fahrwerksmarken aus Kapitel 5.1 (Räder, Kette, Verbindungsstrich). Es ist
 * **nicht** `head` und **nicht** `foot`: `head` verankert an der Oberkante seiner Zone, `foot`
 * bezeichnet den Textlauf unterhalb des Körpers. Die Fahrwerkszone hängt an der
 * Körper**unterkante** und ist Geometrie, kein Text — gemessen an `5.1.1.x`:
 * Körperunterkante 26,0004 mm, Markenmitte 28,2501 mm, Markenradius 2,2501 mm.
 */
/**
 * `bodyExtra` ist Geometrie, die zum **Grundzeichen** gehört, aber nicht sein farbtragender
 * Körper ist: die Deichsel des Anhängers und der L-Rahmen des Wechselladers. Sie nimmt keine
 * Organisationsfarbe an (das tut allein `body`, siehe `svg.ts` und `canvas.ts`), und sie ist für
 * `findBody` unsichtbar — sonst könnte der Fingerprintvergleich statt des Körpers eine Deichsel
 * greifen.
 */
export type PrimitiveRole =
  | 'body'
  | 'bodyExtra'
  | 'innerField'
  | 'head'
  | 'chassis'
  | 'foot'
  | 'label'
  | 'pictogram';

export interface Style {
  fill?: ColorToken | 'none';
  stroke?: ColorToken | 'none';
  strokeWidth?: Length;
  fillRule?: 'nonzero' | 'evenodd';
  /**
   * Eckenform eines Strichs. Nur `bevel` ist belegt: `1.10 Maßnahme` und `1.11 Gefahr` schneiden
   * die spitzen Dreiecksecken ihres 1-mm-Strichs gerade ab (Außenkontur der Referenz). Fehlt der
   * Wert, gilt der SVG-Default (miter) und die Ausgabe bleibt bytegleich. Piktogramme behalten
   * ihren runden Vertrag des Clipping-Gates; dort wird der Wert nicht ausgewertet.
   */
  strokeLinejoin?: 'bevel';
  /**
   * Expliziter Schlüssel für die nicht-farbliche Organisationssignatur einer Körperkontur.
   * Getrennt von `fill`: dieselbe Farbe kann eine Organisation oder eine rein technische
   * Füllung darstellen. Nur eine tatsächlich gesetzte Organisationssemantik trägt diesen Wert.
   */
  bodyStrokeDashToken?: ColorToken;
}

interface PrimitiveBase {
  style?: Style;
  transform?: Transform;
  role?: PrimitiveRole;
}

export type Primitive =
  | (PrimitiveBase & {
      type: 'rect';
      x: Length;
      y: Length;
      width: Length;
      height: Length;
      rx?: Length;
    })
  | (PrimitiveBase & { type: 'circle'; cx: Length; cy: Length; r: Length })
  | (PrimitiveBase & { type: 'line'; x1: Length; y1: Length; x2: Length; y2: Length })
  | (PrimitiveBase & { type: 'polyline'; points: readonly Point[]; closed?: boolean })
  | (PrimitiveBase & { type: 'path'; d: string })
  /**
   * Text. Die einzige Primitivart, deren Ausdehnung nicht berechenbar ist — sie hängt an
   * Fontmetrik, Schriftgrad und Laufweite. `boxMm` ist deshalb **keine Messung**, sondern eine
   * Zusicherung des Autors, in die der Text zu passen hat; `boundsOfMm` gibt sie unverändert
   * zurück, und die Gates prüfen gegen sie statt gegen die Glyphen.
   *
   * Die Schriftfamilie steht bewusst nicht hier: es gibt genau eine, und sie gehört in die
   * Renderpolitik, nicht in jedes Primitiv.
   */
  | (PrimitiveBase & {
      type: 'text';
      content: string;
      x: Length;
      y: Length;
      sizeMm: Length;
      anchor: 'start' | 'middle' | 'end';
      baseline: 'alphabetic' | 'middle' | 'hanging';
      boxMm: { xMm: Length; yMm: Length; widthMm: Length; heightMm: Length };
      /**
       * Untere Einsatzgrenze dieses Laufs: die kleinste Rendergröße, für die der Autor Lesbarkeit
       * beansprucht. **Pixel, nicht Millimeter** — das einzige Feld im IR, das keine Länge ist,
       * weil es keine Eigenschaft der Zeichnung beschreibt, sondern ihrer Ausgabe.
       *
       * Sie sitzt am Lauf und nicht an der Definition, weil ein Zeichen mehrere Läufe
       * verschiedener Größe tragen kann (J.3.15: „VoIP" bei ~4 mm neben einem Großglyph bei
       * ~10 mm) — eine Grenze je Zeichen zwänge beide auf den Wert des schwächeren Laufs.
       *
       * Kein Freibrief: oberhalb der Grenze gilt `MINIMUM_TEXT_RENDER_PX` unverändert. Nicht
       * gesetzt heißt „beansprucht Lesbarkeit in jeder Rendergröße".
       */
      minRenderPx?: number;
      /**
       * Schriftgewicht des Laufs: 400 (Normalschnitt, Default), 500 („Medium") oder 700 (fett).
       * Die Projektschrift ist „Einsatzzeichen Sans" (aus IBM Plex Sans abgeleitet), gerastert
       * mit resvg, das keine Achsen auswertet. Jede belegte Stufe ist deshalb eine eigene
       * statische Datei (`EinsatzzeichenSans-Regular.ttf`, `-Medium.ttf`, `-Bold.ttf`), aus der
       * resvg den Lauf zeichnet; ein Browser bekommt dieselben Stufen als WOFF2
       * (`@einsatzzeichen/core/fonts`). Andere Zwischenwerte (etwa 480 oder 600) rasterte resvg
       * aus einer der drei Dateien, ein Browser dagegen anders — zwei verschiedene Bilder aus
       * derselben IR. Deshalb gibt es sie nicht.
       *
       * Der Katalog setzt allen Text in 500 (`CATALOG_TEXT_FONT_WEIGHT` in core, LFH-585): Die
       * Referenz kennt nur eine Strichstärke, und 500 trifft sie. 400
       * und 700 bleiben für eigene IR und Hilfsausgaben (Beweisblätter, Kontaktbögen).
       *
       * Fehlt der Wert, bleibt die Ausgabe bytegleich zum Stand ohne dieses Feld; auch 400
       * schreibt kein Attribut.
       */
      fontWeight?: 400 | 500 | 700;
      /**
       * Kursiv, **nur zusammen mit `fontWeight: 500` zulässig** (LFH-585). Die Referenz setzt
       * genau einen Lauf kursiv, „Bezeichnung" in D.1.1. Gerastert wird er aus der statischen
       * Datei `EinsatzzeichenSans-MediumItalic.ttf`. resvg gibt jedem kursiven Lauf diese eine Datei, auch
       * einem, der 400 oder 700 verlangt; ein Browser setzte dort eine andere Stufe. Andere
       * Kombinationen ergäben also wieder zwei verschiedene Bilder aus derselben IR.
       *
       * Die Regel prüft das Textmetrik-Gate in core (`checkTextMetrics`, Befund
       * `unsupported-font-style`; `measureTextRun` wirft). Im Typ steht sie bewusst nicht als
       * Vereinigung: Die Deklarationen der Piktogrammtabellen falten jedes Primitiv aus, und eine
       * zweite Textvariante sprengte dort die Grenze des Compilers (TS7056) und die Paketgröße.
       *
       * Fehlt der Wert, bleibt die Ausgabe bytegleich zum Stand ohne dieses Feld.
       */
      fontStyle?: 'italic';
    })
  | (PrimitiveBase & { type: 'group'; children: readonly Primitive[] });

/**
 * Ein Teil der Zeichnung, den kein vermessenes Original belegt und den der Motor aus einer
 * vermessenen Nachbarfassung abgeleitet hat (Entscheidung vom 2. Oktober 2026). Die Zeichnung
 * als Ganzes ist dann `derived`; diese Notiz sagt, **welcher** Teil es ist und woher er stammt.
 */
export interface DerivationNote {
  /** Die Dimension der Spec, deren Lücke geschlossen wurde, etwa `bodyMarks` oder `labels.center`. */
  readonly dimension: string;
  /** Was genau abgeleitet wurde, in Worten. */
  readonly part: string;
  /**
   * `transferred`: eine vermessene Fassung wurde auf eine andere Hülle übertragen (verschoben,
   * skaliert, gespiegelt). `constructed`: die Lage folgt einer Regel ohne unmittelbare Vorlage.
   */
  readonly basis: 'transferred' | 'constructed';
  /** Die vermessene Quelle der Ableitung: Referenzdatei, Profil oder Konstante. */
  readonly from: string;
}

export interface Drawing {
  viewBox: { readonly width: Length; readonly height: Length };
  children: readonly Primitive[];
  /** Wird als <title> ausgegeben und für A11y verwendet. */
  title?: string;
  /** Wird als <desc> ausgegeben. */
  description?: string;
  /**
   * Abgeleitete Teile dieser Zeichnung. Fehlt das Feld, ist jeder Teil an einer Fassung der
   * Referenz vermessen; Renderer geben es nicht aus.
   */
  derivations?: readonly DerivationNote[];
  /**
   * Die Grundfläche des Zeichens in ViewBox-Einheiten (mm), wenn sie nicht die ganze Fläche ist
   * (ESZ-106). Ein Hinweis „?“/„!“ links neben Person oder Verband etwa verbreitert die Fläche auf
   * 36 × 32 mm, die Grundfläche bleibt x 4…36. Ihre Mitte ist der Punkt, der auf einer Karte auf
   * dem Ort sitzt (`anchorOf` in core). Fehlt das Feld, ist die Grundfläche die ganze ViewBox;
   * Renderer geben es nicht aus.
   */
  baseArea?: DrawingArea;
}

/** Rechteck in ViewBox-Einheiten (mm), etwa die Grundfläche einer Zeichnung. */
export interface DrawingArea {
  readonly minX: Length;
  readonly minY: Length;
  readonly maxX: Length;
  readonly maxY: Length;
}
