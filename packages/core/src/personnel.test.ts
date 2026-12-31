import { describe, expect, it } from 'vitest';
import type { Primitive, SymbolSpec } from '@einsatzzeichen/schema';
import { drawSymbol } from './default-ports.js';
import {
  personnelDescription,
  personnelRun,
  personnelSum,
  personnelSumMismatch,
  personnelTotal,
} from './personnel.js';
import { parseSpec, serializeSpec } from './spec-codec.js';
import { draw, fromExact, parse, resolve, serialize } from './sign/index.js';
import { CompositionError, validateSpec } from './validate.js';

/** Alle Grundformen einer Zeichnung, Gruppen aufgelöst. */
function flat(children: readonly Primitive[]): Primitive[] {
  return children.flatMap((child) =>
    'children' in child && Array.isArray(child.children) ? [child, ...flat(child.children as Primitive[])] : [child],
  );
}

function rules(spec: SymbolSpec): string[] {
  return validateSpec(spec).map((issue) => issue.rule);
}

describe('Stärke als Zahlenreihe (ESZ-174)', () => {
  describe('Zahlen', () => {
    it('rechnet die Gesamtstärke aus den vier Stellen', () => {
      const personnel = { counts: [1, 1, 6, 40] as const };
      expect(personnelSum(personnel)).toBe(48);
      expect(personnelTotal(personnel)).toBe(48);
      expect(personnelRun(personnel)).toEqual({ text: '1/1/6/40//48', total: '48' });
      expect(personnelSumMismatch(personnel)).toBeNull();
    });

    it('nimmt eine eigene Gesamtstärke und meldet die Abweichung von der Summe', () => {
      const personnel = { counts: [0, 0, 1, 8] as const, total: 11 };
      expect(personnelRun(personnel).text).toBe('0/0/1/8//11');
      expect(personnelSumMismatch(personnel)).toEqual({ total: 11, sum: 9 });
    });

    it('trennt die Gesamtstärke auf Wunsch mit einfachem Schrägstrich ab', () => {
      expect(personnelRun({ counts: [1, 1, 6, 40], singleSeparator: true }).text).toBe('1/1/6/40/48');
      expect(personnelDescription({ counts: [1, 1, 6, 40], singleSeparator: true })).toBe('Stärke: 1/1/6/40/48');
    });

    it('zeigt auf Wunsch nur die Gesamtstärke', () => {
      expect(personnelRun({ counts: [2, 6, 18, 163], totalOnly: true })).toEqual({ text: '189', total: '189' });
    });

    it('beschreibt die Stärke in Worten', () => {
      expect(personnelDescription({ counts: [0, 1, 3, 18] })).toBe('Stärke: 0/1/3/18//22');
    });
  });

  describe('Prüfregeln', () => {
    it('lehnt die Stärke außerhalb der Formation ab', () => {
      expect(rules({ kind: 'vehicle-land', personnel: { counts: [0, 0, 1, 5] } })).toContain(
        'personnel-requires-formation',
      );
      expect(rules({ kind: 'person', personnel: { counts: [0, 0, 0, 1] } })).toContain('personnel-requires-formation');
    });

    it('lehnt Stärke und Bezeichnung zugleich ab, weil der Fuß nur eine Zeile trägt', () => {
      expect(rules({ kind: 'formation', designation: 'A', personnel: { counts: [0, 0, 1, 8] } })).toContain(
        'personnel-foot-conflict',
      );
    });

    it('nimmt die Stärke an der Formation an, auch mit Kopf und Organisation', () => {
      expect(rules({ kind: 'formation', organization: 'thw', strength: 'gruppe', personnel: { counts: [0, 0, 1, 8] } })).toEqual([]);
    });
  });

  describe('Format', () => {
    it('hält die Stärke über serialize/parse', () => {
      const spec: SymbolSpec = { kind: 'formation', strength: 'zug', personnel: { counts: [0, 1, 3, 18], total: 22 } };
      expect(parseSpec(serializeSpec(spec))).toEqual(spec);
      const only: SymbolSpec = { kind: 'formation', personnel: { counts: [2, 6, 18, 163], totalOnly: true } };
      expect(parseSpec(serializeSpec(only))).toEqual(only);
      const single: SymbolSpec = { kind: 'formation', personnel: { counts: [0, 0, 1, 8], singleSeparator: true } };
      expect(parseSpec(serializeSpec(single))).toEqual(single);
    });

    it.each([
      ['drei Stellen', { counts: [1, 2, 3] }],
      ['negative Zahl', { counts: [0, 0, -1, 8] }],
      ['Bruchzahl', { counts: [0, 0, 1.5, 8] }],
      ['zu groß', { counts: [0, 0, 1, 10000] }],
      ['totalOnly false', { counts: [0, 0, 1, 8], totalOnly: false }],
      ['singleSeparator false', { counts: [0, 0, 1, 8], singleSeparator: false }],
      ['unbekanntes Feld', { counts: [0, 0, 1, 8], special: 2 }],
    ])('weist eine kaputte Stärke ab: %s', (_name, personnel) => {
      expect(() => parseSpec({ kind: 'formation', personnel })).toThrow();
    });

    it('trägt die Stärke durch Beschreibung, Bauplan und zurück', () => {
      const sign = parse(serialize({ kind: 'formation', head: 'gruppe', personnel: { counts: [0, 0, 1, 8] } }));
      expect(sign).toMatchObject({ personnel: { counts: [0, 0, 1, 8] } });
      const spec = resolve(sign as Parameters<typeof resolve>[0]) as SymbolSpec;
      expect(spec.personnel).toEqual({ counts: [0, 0, 1, 8] });
      expect(fromExact(spec)).toMatchObject({ personnel: { counts: [0, 0, 1, 8] } });
    });
  });

  describe('Zeichnung', () => {
    it('setzt die Reihe unter den Körper und unterstreicht nur die Gesamtstärke', () => {
      const drawing = drawSymbol({ kind: 'formation', strength: 'zug', personnel: { counts: [1, 1, 6, 40] } });
      const parts = flat(drawing.children);
      const text = parts.find((part) => part.type === 'text' && part.content === '1/1/6/40//48');
      expect(text).toBeDefined();
      const underline = parts.find((part) => part.type === 'line' && part.role === 'foot');
      expect(underline).toBeDefined();
      if (text?.type !== 'text' || underline?.type !== 'line') return;
      // Die Linie liegt unter der Grundlinie und endet rechts am Lauf; sie ist kürzer als der Lauf.
      expect(Number(underline.y1)).toBeGreaterThan(Number(text.y));
      expect(Number(underline.x2) - Number(underline.x1)).toBeGreaterThan(0);
      expect(Number(underline.x2) - Number(underline.x1)).toBeLessThan(8);
      expect(drawing.description).toContain('Stärke: 1/1/6/40//48');
    });

    it('unterstreicht bei „nur Gesamtstärke“ die ganze Zahl', () => {
      const drawing = drawSymbol({ kind: 'formation', personnel: { counts: [2, 6, 18, 163], totalOnly: true } });
      const parts = flat(drawing.children);
      expect(parts.some((part) => part.type === 'text' && part.content === '189')).toBe(true);
    });

    it('meldet eine zu lange Reihe, statt sie zu verkleinern', () => {
      expect(() => drawSymbol({ kind: 'formation', personnel: { counts: [12, 30, 120, 1200] } })).toThrow(CompositionError);
      try {
        drawSymbol({ kind: 'formation', personnel: { counts: [12, 30, 120, 1200] } });
      } catch (error) {
        expect((error as CompositionError).issues.map((issue) => issue.rule)).toEqual(['personnel-too-wide']);
      }
    });

    it('lässt die Stärke in draw() weg, wenn sie nicht passt, und nennt sie', () => {
      const drawn = draw({ kind: 'formation', personnel: { counts: [12, 30, 120, 1200] } });
      expect(drawn.fidelity).toBe('simplified');
      expect(drawn.omitted.map((omission) => omission.field)).toContain('personnel');
    });
  });
});
