import type { Drawing } from '@einsatzzeichen/schema';
import { describe, expect, it } from 'vitest';
import { anchorOf, baseAreaOf } from './anchor.js';
import { drawSymbol } from './default-ports.js';
import { renderSvg } from './render/svg.js';
import { draw } from './sign/draw.js';

/**
 * Grundfläche und Kartenanker (ESZ-106). Die Werte stammen aus der Zustandsplatzierung:
 * `STATE_HINT_LAYOUTS.person.baseAreaMm` (x 4…36 auf 36 × 32 mm) und deren Verschiebung, wenn
 * die Randlage über den Rand wächst.
 */
describe('Grundfläche in der Zeichnung (ESZ-106)', () => {
  it('führt sie beim vermessenen Hinweis an Person und Verband', () => {
    for (const kind of ['person', 'formation'] as const) {
      for (const hint of ['suspected-situation', 'acute-situation'] as const) {
        const drawing = drawSymbol({ kind, states: [hint] });
        expect(drawing.viewBox, `${kind} ${hint}`).toEqual({ width: 36, height: 32 });
        expect(drawing.baseArea, `${kind} ${hint}`).toEqual({ minX: 4, minY: 0, maxX: 36, maxY: 32 });
        expect(anchorOf(drawing)).toEqual({ x: 20, y: 16 });
      }
    }
  });

  it('führt sie auch in abgeleiteten Lagen, links gewachsen und gespiegelt', () => {
    const grown = drawSymbol({ kind: 'person', states: ['suspected-situation', 'explosion-hazard'] });
    expect(grown.derivations?.length).toBeGreaterThan(0);
    const area = baseAreaOf(grown);
    // Die Grundfläche bleibt 32 mm breit und reicht bis an den rechten Rand.
    expect(area.maxX - area.minX).toBeCloseTo(32, 9);
    expect(area.maxX).toBe(grown.viewBox.width);

    const mirrored = drawSymbol({ kind: 'formation', states: [], tendency: 'tendency-rising' });
    expect(mirrored.viewBox.width).toBeGreaterThan(32);
    expect(mirrored.baseArea).toEqual({ minX: 0, minY: 0, maxX: 32, maxY: 32 });
    expect(anchorOf(mirrored)).toEqual({ x: 16, y: 16 });
  });

  it('lässt das Feld weg, wo die Grundfläche die ganze Fläche ist', () => {
    expect(drawSymbol({ kind: 'formation' })).not.toHaveProperty('baseArea');
    expect(drawSymbol({ kind: 'hazard', states: ['suspected-situation'] })).not.toHaveProperty('baseArea');
    expect(anchorOf(drawSymbol({ kind: 'formation' }))).toEqual({ x: 16, y: 16 });
  });

  it('geht durch draw und nicht in die SVG-Ausgabe', () => {
    const drawn = draw({ kind: 'person', states: ['suspected-situation'] }).drawing;
    expect(drawn.baseArea).toEqual({ minX: 4, minY: 0, maxX: 36, maxY: 32 });
    const { baseArea: _ignored, ...without } = drawn;
    expect(renderSvg(drawn)).toBe(renderSvg(without));
  });

  it('weist eine Grundfläche außerhalb der Fläche ab', () => {
    const drawing: Drawing = {
      viewBox: { width: 32, height: 32 },
      children: [],
      baseArea: { minX: 4, minY: 0, maxX: 36, maxY: 32 },
    };
    expect(() => anchorOf(drawing)).toThrow(RangeError);
  });
});
