import {
  RASTER_MIN_STROKE_WIDTH_PX,
  baseAreaOf,
  drawingOf,
  rasterDimensionsForWidth,
  renderCanvas,
  type RenderTheme,
} from '@einsatzzeichen/core';
import type { Drawing, Sign } from '@einsatzzeichen/schema';

/**
 * Rohes RGBA-Bild in der Form, die MapLibres `map.addImage` als Eingabe akzeptiert
 * (`{ width, height, data }`). Bewusst strukturell statt über `maplibre-gl` typisiert: das Paket
 * trägt keine Laufzeitabhängigkeit auf die Kartenbibliothek, damit es sich in jede
 * MapLibre-/Mapbox-GL-Version einhängen lässt, die diese Eingabeform versteht.
 */
export interface StyleImageData {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** Minimale Leinwand-Oberfläche: `HTMLCanvasElement` und `OffscreenCanvas` erfüllen sie beide. */
export interface CanvasLike {
  width: number;
  height: number;
  getContext(type: '2d'): CanvasRenderingContext2D | null;
}

/**
 * Der Ausschnitt der MapLibre-`Map`, den dieses Paket braucht. Strukturell typisiert, damit Tests
 * und Aufrufer keine `maplibre-gl`-Instanz benötigen (siehe `StyleImageData`).
 */
export interface MapLike {
  hasImage(id: string): boolean;
  addImage(
    id: string,
    image: StyleImageData,
    options?: { pixelRatio?: number },
  ): void;
}

export interface SymbolImageOptions {
  /** Breite des Symbols in CSS-Pixeln; die Höhe folgt proportional der ViewBox. */
  readonly size: number;
  /**
   * Gerätepixel je CSS-Pixel (Standard 1). Das Raster wird entsprechend größer gezeichnet und
   * MapLibre über `addImage(..., { pixelRatio })` mitgeteilt, damit es das Bild auf HiDPI-Karten
   * scharf, aber in derselben CSS-Größe darstellt.
   */
  readonly pixelRatio?: number;
  /** Farbprofil der Ausgabe; ohne Angabe die Referenzpalette. */
  readonly theme?: RenderTheme;
  /**
   * Mindeststrichbreite in Gerätepixeln (LFH-584). Kartensymbole sind immer Rasterbilder und meist
   * klein; die referenztreuen 0,5-mm-Striche wären dort nur eine blassgraue Spur (bei 24 px
   * 0,375 px breit). Deshalb hier standardmäßig an, mit `RASTER_MIN_STROKE_WIDTH_PX` (1 px) aus
   * core. `null` schaltet die Untergrenze ab und liefert die unveränderte Katalograsterung. Ab
   * 64 Gerätepixeln Breite ändert die Vorgabe an den üblichen 0,5-mm-Strichen nichts mehr, weil sie
   * dort schon 1 px breit sind.
   */
  readonly minStrokeWidthPx?: number | null;
  /**
   * Leinwandfabrik für Umgebungen ohne `OffscreenCanvas`/`document` (Node mit `@napi-rs/canvas`,
   * Tests). Ohne Angabe wird `OffscreenCanvas`, dann `document.createElement('canvas')` versucht.
   */
  readonly createCanvas?: (width: number, height: number) => CanvasLike;
  /**
   * Welcher Punkt des Zeichens in der Bildmitte liegt (ESZ-106). MapLibre setzt die Bildmitte
   * auf den Ort (`icon-anchor: center`), bei `bottom`/`top` die Mitte der Unter- bzw. Oberkante.
   *
   * - `'base-area'` (Vorgabe seit 7.4): die Mitte der Grundfläche (`anchorOf` in core). Das Bild
   *   bekommt dazu auf der kürzeren Seite einen durchsichtigen Rand. Zeichen, deren Grundfläche die ganze Fläche ist,
   *   bleiben unverändert; ein Hinweis „?“/„!“ an Person oder Verband (36 × 32 mm, Grundfläche
   *   x 4…36) wird um 4 mm rechts breiter. `size` bleibt die Breite der Zeichnung ohne Rand; der
   *   Rand wird auf ganze Gerätepixel gerundet (Abweichung höchstens ½ Gerätepixel).
   * - `'canvas'` (wie bis 7.3): die Mitte der ganzen Zeichenfläche, ohne Rand.
   */
  readonly anchor?: 'canvas' | 'base-area';
}

/**
 * Löst die Rasterbreite in Gerätepixeln auf. `size × pixelRatio` muss ganzzahlig sein, weil ein
 * Bildpuffer keine Bruchteile von Pixeln kennt; stilles Runden würde die CSS-Größe verfälschen,
 * die MapLibre aus `width / pixelRatio` zurückrechnet. Die Ganzzahlprüfung des Produkts übernimmt
 * `rasterDimensionsForWidth` (core); hier werden nur die Faktoren vorab geprüft, damit die
 * Meldung den eigentlichen Verursacher benennt und keine Leinwand angelegt wird.
 */
function devicePixelWidth(size: number, pixelRatio: number): number {
  if (!Number.isFinite(size) || size <= 0) {
    throw new RangeError(
      `size muss endlich und positiv sein (ist ${String(size)}); ` +
        'size × pixelRatio muss eine ganze Zahl ergeben.',
    );
  }
  if (!Number.isFinite(pixelRatio) || pixelRatio <= 0) {
    throw new RangeError(
      `pixelRatio muss endlich und positiv sein (ist ${String(pixelRatio)}); ` +
        'size × pixelRatio muss eine ganze Zahl ergeben.',
    );
  }
  return size * pixelRatio;
}

/**
 * `OffscreenCanvas.getContext('2d')` liefert einen `OffscreenCanvasRenderingContext2D`, den
 * TypeScript nicht als `CanvasRenderingContext2D` durchlässt — obwohl `renderCanvas` nur die
 * gemeinsame Zeichenoberfläche (Transformationen, Pfade, Füllen/Streichen, `canvas.width/height`)
 * verwendet. Das Type-Predicate ersetzt einen Cast durch eine Laufzeitprüfung dieser Oberfläche;
 * ehrlicherweise ist der Fehlerzweig praktisch unerreichbar, weil jede Browserimplementierung
 * diese Methoden trägt — es ist ein Feigenblatt gegenüber `as`, kein echter Schutz. Derselbe
 * Grenzfall wie `looksLikeCanvasRenderingContext2D` in den Core-Tests.
 */
function isDrawableContext2D(value: object): value is CanvasRenderingContext2D {
  return (
    'canvas' in value &&
    'save' in value &&
    'restore' in value &&
    'scale' in value &&
    'beginPath' in value &&
    'fill' in value &&
    'stroke' in value &&
    'fillText' in value &&
    'getImageData' in value
  );
}

function offscreenCanvasLike(offscreen: OffscreenCanvas): CanvasLike {
  return {
    get width() {
      return offscreen.width;
    },
    set width(value: number) {
      offscreen.width = value;
    },
    get height() {
      return offscreen.height;
    },
    set height(value: number) {
      offscreen.height = value;
    },
    getContext(type: '2d') {
      const ctx = offscreen.getContext(type);
      if (ctx === null) return null;
      if (!isDrawableContext2D(ctx)) {
        throw new Error(
          'OffscreenCanvas liefert einen 2D-Kontext ohne die von renderCanvas benötigte Oberfläche.',
        );
      }
      return ctx;
    },
  };
}

function defaultCreateCanvas(width: number, height: number): CanvasLike {
  if (typeof OffscreenCanvas !== 'undefined') {
    return offscreenCanvasLike(new OffscreenCanvas(width, height));
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }
  throw new Error(
    'Keine Leinwand verfügbar: weder OffscreenCanvas noch document sind definiert. ' +
      'Übergib `createCanvas` (z. B. aus @napi-rs/canvas oder node-canvas).',
  );
}

/**
 * Rastert eine Zeichnung als RGBA-Bild für `map.addImage`. Die Maße entstehen als
 * `rasterDimensionsForWidth(viewBox, size × pixelRatio)` — also erst multiplizieren, dann die Höhe
 * proportional aufrunden. Das ist pixelgenauer als `rasterDimensionsForWidth(viewBox, size) ×
 * pixelRatio`: bei nichtquadratischer ViewBox kann die Höhe der naiven Rechnung um 1 px abweichen,
 * weil dort bereits die CSS-Höhe aufgerundet und der Rundungsfehler mitskaliert würde. Dieselbe
 * Regel wie bei allen anderen Rasterausgaben, damit ein Symbol auf der Karte die Proportionen des
 * Katalogs behält.
 */
export function createStyleImage(input: Drawing | Sign, options: SymbolImageOptions): StyleImageData {
  // Eine Beschreibung (ESZ-149) geht durch `draw` und ergibt damit immer ein Bild.
  const drawing = drawingOf(input);
  const pixelRatio = options.pixelRatio ?? 1;
  const widthPx = devicePixelWidth(options.size, pixelRatio);
  const raster = rasterDimensionsForWidth(drawing.viewBox, widthPx);

  const createCanvas = options.createCanvas ?? defaultCreateCanvas;
  const canvas = createCanvas(raster.widthPx, raster.heightPx);
  const ctx = canvas.getContext('2d');
  if (ctx === null) {
    throw new Error(
      'Die Leinwand liefert keinen 2D-Kontext — ein Symbolbild kann nicht gezeichnet werden.',
    );
  }

  // `renderCanvas` setzt bei `size` selbst `ctx.canvas.width/height` auf dieselben Maße und
  // skaliert den Kontext; wir übergeben die Gerätepixelbreite, nicht die CSS-Breite.
  // Die Untergrenze gilt in Gerätepixeln: gezeichnet wird in `raster.widthPx`, nicht in CSS-Pixeln.
  const minStrokeWidthPx =
    options.minStrokeWidthPx === null
      ? undefined
      : (options.minStrokeWidthPx ?? RASTER_MIN_STROKE_WIDTH_PX);
  renderCanvas(drawing, ctx, { size: raster.widthPx, theme: options.theme, minStrokeWidthPx });
  const imageData = ctx.getImageData(0, 0, raster.widthPx, raster.heightPx);
  const image = { width: raster.widthPx, height: raster.heightPx, data: imageData.data };

  return options.anchor === 'canvas' ? image : centeredOnBaseArea(image, drawing);
}

/**
 * Legt einen durchsichtigen Rand um das Raster, sodass die Mitte der Grundfläche in der
 * Bildmitte liegt. Gerechnet in ganzen Gerätepixeln: Der Ankerpunkt wird einmal auf das
 * Pixelraster gerundet, danach liegt er exakt in der Mitte des neuen Bildes. Eine Achse, auf der
 * die Grundfläche die ganze Fläche einnimmt, bleibt unberührt; so ändert die Vorgabe kein Bild
 * ohne abweichende Grundfläche, auch nicht bei ungerader Pixelzahl.
 */
function centeredOnBaseArea(image: StyleImageData, drawing: Drawing): StyleImageData {
  if (drawing.baseArea === undefined) return image;
  const area = baseAreaOf(drawing);
  const pad = (min: number, max: number, extentMm: number, extentPx: number) => {
    if (min <= 0 && max >= extentMm) return { size: extentPx, offset: 0 };
    const before = Math.round(((min + max) / 2 / extentMm) * extentPx);
    const half = Math.max(before, extentPx - before);
    return { size: 2 * half, offset: half - before };
  };
  const x = pad(area.minX, area.maxX, drawing.viewBox.width, image.width);
  const y = pad(area.minY, area.maxY, drawing.viewBox.height, image.height);
  if (x.size === image.width && y.size === image.height) return image;

  const data = new Uint8ClampedArray(x.size * y.size * 4);
  const rowBytes = image.width * 4;
  for (let row = 0; row < image.height; row += 1) {
    const from = row * rowBytes;
    data.set(image.data.subarray(from, from + rowBytes), ((row + y.offset) * x.size + x.offset) * 4);
  }
  return { width: x.size, height: y.size, data };
}

/**
 * Rastert die Zeichnung (oder die Beschreibung, ESZ-149) und registriert sie unter `id` im Stil der Karte. Eine bereits belegte ID
 * ist ein Fehler: MapLibre selbst würde `addImage` mit einer stillen Warnung übergehen, und der
 * Aufrufer sähe dann das alte Bild unter dem neuen Namen.
 */
export function addSymbolImage(
  map: MapLike,
  id: string,
  drawing: Drawing | Sign,
  options: SymbolImageOptions,
): StyleImageData {
  if (map.hasImage(id)) {
    throw new Error(
      `Die Karte hat bereits ein Bild mit der ID "${id}". ` +
        'Entferne es zuerst (map.removeImage) oder wähle eine andere ID.',
    );
  }
  const image = createStyleImage(drawing, options);
  map.addImage(id, image, { pixelRatio: options.pixelRatio ?? 1 });
  return image;
}
