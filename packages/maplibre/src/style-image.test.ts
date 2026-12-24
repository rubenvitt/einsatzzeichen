import { describe, expect, it, vi } from 'vitest';
import { REFERENCE_THEME, draw, type RenderTheme } from '@einsatzzeichen/core';
import { mmToUnits, type Drawing } from '@einsatzzeichen/schema';
import {
  addSymbolImage,
  createStyleImage,
  type CanvasLike,
  type MapLike,
  type StyleImageData,
} from './style-image.js';

type Call = [string, ...unknown[]];

/**
 * Prüft nur die Oberfläche, die `renderCanvas` (core) tatsächlich aufruft — genug, um den Proxy
 * ohne `as <Typ>` auf `CanvasRenderingContext2D` zu verengen, ohne eine vollständige (und damit
 * unehrliche) Nachbildung der Browser-Schnittstelle zu behaupten.
 */
function looksLikeCanvasRenderingContext2D(value: object): value is CanvasRenderingContext2D {
  return 'save' in value && 'restore' in value && 'fill' in value && 'getImageData' in value;
}

interface RecordingCanvas {
  canvas: CanvasLike;
  calls: Call[];
  /** Eigenschaftszuweisungen am Kontext (z. B. `fillStyle`), in Aufrufreihenfolge. */
  sets: Call[];
}

/**
 * Aufzeichnende Leinwand-Attrappe: Node hat keine Canvas-Implementierung, und wir prüfen hier
 * die Verdrahtung (Maße, Theme, Rückgabe), nicht gerasterte Pixel. `getImageData` liefert
 * daher einen Nullpuffer in genau den angeforderten Maßen — so wie es ein echter Kontext für
 * eine unbemalte Fläche auch täte.
 */
function recordingCanvas(options: { contextAvailable?: boolean } = {}): RecordingCanvas {
  const calls: Call[] = [];
  const sets: Call[] = [];
  const canvas: CanvasLike = {
    width: 0,
    height: 0,
    getContext(type: '2d') {
      calls.push(['getContext', type]);
      if (options.contextAvailable === false) return null;
      const handler: ProxyHandler<Record<string, unknown>> = {
        get(_target, prop: string | symbol) {
          if (prop === 'canvas') return canvas;
          if (prop === 'getImageData') {
            return (x: number, y: number, width: number, height: number) => {
              calls.push(['getImageData', x, y, width, height]);
              return { data: new Uint8ClampedArray(width * height * 4), width, height };
            };
          }
          return (...args: unknown[]) => {
            calls.push([String(prop), ...args]);
          };
        },
        set(_target, prop: string | symbol, value: unknown) {
          sets.push([String(prop), value]);
          return true;
        },
        has() {
          return true;
        },
      };
      const candidate: object = new Proxy({}, handler);
      if (!looksLikeCanvasRenderingContext2D(candidate)) {
        throw new Error(
          'recordingCanvas: Proxy erfüllt nicht die minimale CanvasRenderingContext2D-Oberfläche.',
        );
      }
      return candidate;
    },
  };
  return { canvas, calls, sets };
}

const DRAWING: Drawing = {
  viewBox: { width: 32, height: 32 },
  children: [
    {
      type: 'rect',
      role: 'body',
      x: 2,
      y: 2,
      width: 28,
      height: 28,
      style: { fill: 'rot', stroke: 'schwarz', strokeWidth: 0.5 },
    },
    { type: 'circle', role: 'pictogram', cx: 16, cy: 16, r: 6, style: { fill: 'weiss' } },
  ],
};

const TEST_THEME: RenderTheme = {
  ...REFERENCE_THEME,
  id: 'test',
  palette: { ...REFERENCE_THEME.palette, rot: '#123456' },
};

describe('createStyleImage', () => {
  it('setzt standardmäßig eine Mindeststrichbreite von einem Gerätepixel (LFH-584)', () => {
    // 16 px auf 32 mm: 1 px ≙ 2 mm. Die 0,5-mm-Kontur wird deshalb mit 2 mm gezeichnet.
    const recorder = recordingCanvas();
    createStyleImage(DRAWING, { size: 16, createCanvas: () => recorder.canvas });
    expect(recorder.sets).toContainEqual(['lineWidth', mmToUnits(2)]);
  });

  it('rechnet die Untergrenze in Gerätepixeln, also mit pixelRatio', () => {
    // 16 CSS-px × 2 = 32 Gerätepixel: 1 px ≙ 1 mm.
    const recorder = recordingCanvas();
    createStyleImage(DRAWING, { size: 16, pixelRatio: 2, createCanvas: () => recorder.canvas });
    expect(recorder.sets).toContainEqual(['lineWidth', mmToUnits(1)]);
  });

  it('lässt sich mit null abschalten und nimmt einen eigenen Wert an', () => {
    const off = recordingCanvas();
    createStyleImage(DRAWING, { size: 16, minStrokeWidthPx: null, createCanvas: () => off.canvas });
    expect(off.sets).toContainEqual(['lineWidth', mmToUnits(0.5)]);

    const custom = recordingCanvas();
    createStyleImage(DRAWING, { size: 16, minStrokeWidthPx: 0.5, createCanvas: () => custom.canvas });
    expect(custom.sets).toContainEqual(['lineWidth', mmToUnits(1)]);
  });

  it('ändert ab 64 Gerätepixeln nichts gegenüber der abgeschalteten Untergrenze', () => {
    const plain = recordingCanvas();
    createStyleImage(DRAWING, { size: 64, minStrokeWidthPx: null, createCanvas: () => plain.canvas });
    const floored = recordingCanvas();
    createStyleImage(DRAWING, { size: 64, createCanvas: () => floored.canvas });
    expect(floored.sets).toEqual(plain.sets);
    expect(floored.calls).toEqual(plain.calls);
  });

  it('liefert Rastermaße aus Größe × pixelRatio und einen passend großen RGBA-Puffer', () => {
    const recorder = recordingCanvas();
    const image = createStyleImage(DRAWING, {
      size: 32,
      pixelRatio: 2,
      createCanvas: () => recorder.canvas,
    });

    expect(image.width).toBe(64);
    expect(image.height).toBe(64);
    expect(image.data).toBeInstanceOf(Uint8ClampedArray);
    expect(image.data.length).toBe(64 * 64 * 4);
    expect(recorder.calls).toContainEqual(['getImageData', 0, 0, 64, 64]);
  });

  it('übergibt die angeforderten Maße an createCanvas und lässt renderCanvas die Fläche setzen', () => {
    const recorder = recordingCanvas();
    const requested: Array<[number, number]> = [];
    createStyleImage(DRAWING, {
      size: 16,
      createCanvas: (width, height) => {
        requested.push([width, height]);
        return recorder.canvas;
      },
    });

    expect(requested).toEqual([[16, 16]]);
    expect(recorder.canvas.width).toBe(16);
    expect(recorder.canvas.height).toBe(16);
  });

  it('rundet die Höhe bei nichtquadratischer ViewBox proportional auf', () => {
    const recorder = recordingCanvas();
    const image = createStyleImage(
      { ...DRAWING, viewBox: { width: 32, height: 20 } },
      { size: 25, createCanvas: () => recorder.canvas },
    );

    expect(image.width).toBe(25);
    // 25 × 20 / 32 = 15,625 → aufgerundet, damit kein Rand abgeschnitten wird.
    expect(image.height).toBe(16);
    expect(image.data.length).toBe(25 * 16 * 4);
  });

  it('reicht das Theme an renderCanvas durch (nachweisbar über die Füllfarbe)', () => {
    const recorder = recordingCanvas();
    createStyleImage(DRAWING, { size: 32, theme: TEST_THEME, createCanvas: () => recorder.canvas });

    expect(recorder.sets).toContainEqual(['fillStyle', '#123456']);
    expect(recorder.sets).not.toContainEqual(['fillStyle', REFERENCE_THEME.palette.rot]);
  });

  it('verwendet ohne Theme die Referenzpalette', () => {
    const recorder = recordingCanvas();
    createStyleImage(DRAWING, { size: 32, createCanvas: () => recorder.canvas });

    expect(recorder.sets).toContainEqual(['fillStyle', REFERENCE_THEME.palette.rot]);
  });

  it.each([
    { size: 0 },
    { size: 1.5 },
    { size: Number.NaN },
    { size: -8 },
    { size: 5, pixelRatio: 0.3 },
    { size: 32, pixelRatio: 0 },
    { size: 32, pixelRatio: Number.POSITIVE_INFINITY },
  ])('wirft bei ungültigen Rastermaßen (%o), ohne eine Leinwand anzulegen', (options) => {
    let created = 0;
    expect(() =>
      createStyleImage(DRAWING, {
        ...options,
        createCanvas: () => {
          created += 1;
          return recordingCanvas().canvas;
        },
      }),
    ).toThrow(/ganze Zahl/u);
    expect(created).toBe(0);
  });

  it('akzeptiert eine nichtganzzahlige size, wenn size × pixelRatio ganzzahlig ist', () => {
    const image = createStyleImage(DRAWING, {
      size: 1.5,
      pixelRatio: 2,
      createCanvas: () => recordingCanvas().canvas,
    });
    expect(image.width).toBe(3);
  });

  it('wirft mit klarer Meldung, wenn keine Leinwand verfügbar ist', () => {
    // In Node gibt es weder OffscreenCanvas noch document; der Fehler muss das benennen.
    expect(typeof globalThis.OffscreenCanvas).toBe('undefined');
    expect(typeof globalThis.document).toBe('undefined');
    expect(() => createStyleImage(DRAWING, { size: 32 })).toThrow(
      /Keine Leinwand verfügbar.*createCanvas/u,
    );
  });

  it('wirft, wenn die Leinwand keinen 2D-Kontext liefert', () => {
    const recorder = recordingCanvas({ contextAvailable: false });
    expect(() =>
      createStyleImage(DRAWING, { size: 32, createCanvas: () => recorder.canvas }),
    ).toThrow(/2D-Kontext/u);
  });
});

describe('addSymbolImage', () => {
  interface RecordingMap extends MapLike {
    added: Array<[string, StyleImageData, { pixelRatio?: number } | undefined]>;
  }

  function recordingMap(existing: readonly string[] = []): RecordingMap {
    const ids = new Set(existing);
    const map: RecordingMap = {
      added: [],
      hasImage: (id) => ids.has(id),
      addImage(id, image, options) {
        ids.add(id);
        map.added.push([id, image, options]);
      },
    };
    return map;
  }

  it('registriert das Bild unter der ID mit pixelRatio und gibt es zurück', () => {
    const map = recordingMap();
    const recorder = recordingCanvas();
    const image = addSymbolImage(map, 'drk-rtw', DRAWING, {
      size: 32,
      pixelRatio: 2,
      createCanvas: () => recorder.canvas,
    });

    expect(map.added).toHaveLength(1);
    const [id, added, options] = map.added[0]!;
    expect(id).toBe('drk-rtw');
    expect(added).toBe(image);
    expect(options).toEqual({ pixelRatio: 2 });
    expect(image.width).toBe(64);
  });

  it('meldet pixelRatio 1, wenn keines angegeben ist', () => {
    const map = recordingMap();
    addSymbolImage(map, 'drk-rtw', DRAWING, {
      size: 32,
      createCanvas: () => recordingCanvas().canvas,
    });

    expect(map.added[0]![2]).toEqual({ pixelRatio: 1 });
  });

  it('wirft bei doppelter ID, ohne addImage aufzurufen', () => {
    const map = recordingMap(['drk-rtw']);
    expect(() =>
      addSymbolImage(map, 'drk-rtw', DRAWING, {
        size: 32,
        createCanvas: () => recordingCanvas().canvas,
      }),
    ).toThrow(/drk-rtw/u);
    expect(map.added).toHaveLength(0);
  });
});

describe('Beschreibung statt Zeichnung (ESZ-149)', () => {
  it('rastert eine Beschreibung wie ihre Zeichnung', () => {
    const sign = { kind: 'formation', organization: 'thw' } as const;
    const recorder = recordingCanvas();
    const image = createStyleImage(sign, { size: 32, createCanvas: () => recorder.canvas });
    expect(image.width).toBe(32);
    expect(image.height).toBe(32);

    const reference = recordingCanvas();
    createStyleImage(draw(sign).drawing, { size: 32, createCanvas: () => reference.canvas });
    expect(recorder.calls).toEqual(reference.calls);
    expect(recorder.sets).toEqual(reference.sets);
    expect(recorder.calls.some(([name]) => name === 'fill' || name === 'stroke')).toBe(true);
  });
});

/**
 * Leinwand, deren Bild jede Spalte kennzeichnet: Rot = Spalte + 1, Alpha 255. So lässt sich nach
 * dem Rand ablesen, wohin jede Spalte des Zeichens gewandert ist (0 = durchsichtiger Rand).
 */
function columnCanvas(): CanvasLike {
  const recorder = recordingCanvas();
  return {
    get width() {
      return recorder.canvas.width;
    },
    set width(value: number) {
      recorder.canvas.width = value;
    },
    get height() {
      return recorder.canvas.height;
    },
    set height(value: number) {
      recorder.canvas.height = value;
    },
    getContext(type: '2d') {
      const ctx = recorder.canvas.getContext(type);
      if (ctx === null) return null;
      return new Proxy(ctx, {
        get(target, prop, receiver) {
          if (prop !== 'getImageData') return Reflect.get(target, prop, receiver) as unknown;
          return (_x: number, _y: number, width: number, height: number) => {
            const data = new Uint8ClampedArray(width * height * 4);
            for (let index = 0; index < width * height; index += 1) {
              data[index * 4] = (index % width) + 1;
              data[index * 4 + 3] = 255;
            }
            return { data, width, height };
          };
        },
      });
    },
  };
}

/** Rot je Spalte in Zeile `row`. */
function columns(image: StyleImageData, row: number): number[] {
  return Array.from({ length: image.width }, (_, x) => image.data[(row * image.width + x) * 4] ?? -1);
}

const HINT_DRAWING: Drawing = {
  ...DRAWING,
  viewBox: { width: 36, height: 32 },
  baseArea: { minX: 4, minY: 0, maxX: 36, maxY: 32 },
};

describe('Anker an der Grundfläche (ESZ-106)', () => {
  it('setzt ohne Option die Grundfläche in die Bildmitte (Vorgabe seit 7.5)', () => {
    const image = createStyleImage(HINT_DRAWING, { size: 36, createCanvas: columnCanvas });
    expect([image.width, image.height]).toEqual([40, 32]);
  });

  it("lässt das Bild mit anchor: 'canvas' wie bis 7.4", () => {
    const image = createStyleImage(HINT_DRAWING, { size: 36, anchor: 'canvas', createCanvas: columnCanvas });
    expect([image.width, image.height]).toEqual([36, 32]);
    expect(columns(image, 16)).toEqual(Array.from({ length: 36 }, (_, x) => x + 1));
  });

  it('legt beim Hinweis links rechts 4 mm Rand an, sodass die Grundfläche mittig sitzt', () => {
    const image = createStyleImage(HINT_DRAWING, { size: 36, anchor: 'base-area', createCanvas: columnCanvas });
    // Grundflächenmitte x 20 von 36 → 20 px links, 16 px rechts → Bild 40 px, Mitte 20.
    expect([image.width, image.height]).toEqual([40, 32]);
    const row = columns(image, 16);
    expect(row.slice(0, 36)).toEqual(Array.from({ length: 36 }, (_, x) => x + 1));
    expect(row.slice(36)).toEqual([0, 0, 0, 0]);
    expect(image.data[(16 * 40 + 39) * 4 + 3]).toBe(0);
  });

  it('rechnet in Gerätepixeln, auch mit pixelRatio', () => {
    const image = createStyleImage(HINT_DRAWING, {
      size: 18,
      pixelRatio: 2,
      anchor: 'base-area',
      createCanvas: columnCanvas,
    });
    expect([image.width, image.height]).toEqual([40, 32]);
  });

  it('legt den Rand links an, wenn die Grundfläche links liegt (Tendenz rechts)', () => {
    const mirrored: Drawing = { ...HINT_DRAWING, viewBox: { width: 40, height: 32 }, baseArea: { minX: 0, minY: 0, maxX: 32, maxY: 32 } };
    const image = createStyleImage(mirrored, { size: 40, anchor: 'base-area', createCanvas: columnCanvas });
    // Mitte x 16 von 40 → 16 px links, 24 px rechts → Bild 48 px, 8 px Rand links.
    expect(image.width).toBe(48);
    const row = columns(image, 0);
    expect(row.slice(0, 8)).toEqual(Array(8).fill(0));
    expect(row.slice(8)).toEqual(Array.from({ length: 40 }, (_, x) => x + 1));
  });

  it('gibt ein Zeichen ohne abweichende Grundfläche unverändert zurück', () => {
    const plain = createStyleImage(DRAWING, { size: 32, anchor: 'canvas', createCanvas: columnCanvas });
    const anchored = createStyleImage(DRAWING, { size: 32, createCanvas: columnCanvas });
    expect(anchored).toEqual(plain);
  });

  it('lässt die Höhe bei ungerader Pixelzahl, wenn die Grundfläche sie ganz einnimmt', () => {
    // 36 × 32 mm bei size 34 → ungerade Höhe; die Grundfläche reicht über die ganze Höhe.
    const plain = createStyleImage(HINT_DRAWING, { size: 34, anchor: 'canvas', createCanvas: columnCanvas });
    const image = createStyleImage(HINT_DRAWING, { size: 34, createCanvas: columnCanvas });
    expect(plain.height % 2).toBe(1);
    expect(image.height).toBe(plain.height);
    expect(image.width).toBeGreaterThan(plain.width);
  });

  it('setzt eine Beschreibung mit Hinweis an der Person auf die Grundfläche', () => {
    const sign = { kind: 'person', states: ['suspected-situation'] } as const;
    expect(draw(sign).drawing.baseArea).toEqual({ minX: 4, minY: 0, maxX: 36, maxY: 32 });
    // Node kennt kein Path2D; die Attrappe zeichnet ohnehin nichts.
    vi.stubGlobal('Path2D', class {});
    try {
      const image = createStyleImage(sign, { size: 36, anchor: 'base-area', createCanvas: columnCanvas });
      expect(image.width).toBe(40);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('registriert über addSymbolImage dasselbe Bild', () => {
    const added: StyleImageData[] = [];
    const map: MapLike = {
      hasImage: () => false,
      addImage: (_id, image) => {
        added.push(image);
      },
    };
    addSymbolImage(map, 'hinweis', HINT_DRAWING, { size: 36, createCanvas: columnCanvas });
    expect(added[0]?.width).toBe(40);
  });
});
