import { describe, expect, it } from 'vitest';
import { BLOCK_REGISTER, boundsOfMm, unitGroupingHead } from '@einsatzzeichen/core/blocks';
import type { SourceReference, SymbolSpec, UnitGroupingId } from '@einsatzzeichen/schema';
import fingerprints from './fingerprints.json' with { type: 'json' };
import { RECIPES } from './recipes.js';

/**
 * Gate der Verbandsmarken aus 5.5 gegen das Kennzahlenartefakt (LFH-577).
 *
 * Die Zeichnung von Verband I und II, 1 mm unter die Oberkante gesetzt wie `placeHead` es am
 * Formationskörper tut, wird gegen jede im Register genannte Anhangsdatei gehalten. Seit dem
 * Integrationsschritt tragen die sechs Rezepte mit diesen Balken das Feld `unitGrouping`
 * (Entscheidung 8 des Eigentümers vom 29.09.2026); bis 8.0 zeichnete die technische Kopfmarke
 * dasselbe (ESZ-165).
 */

interface Bounds {
  readonly minXMm: number;
  readonly minYMm: number;
  readonly maxXMm: number;
  readonly maxYMm: number;
}

interface Fingerprint {
  readonly asset: string;
  readonly shapes: readonly { readonly kind: string; readonly boundsMm: Bounds; readonly fill?: string }[];
}

const FINGERPRINTS = fingerprints as readonly Fingerprint[];

/** Kopfzone am Formationskörper: Oberkante y 1 (Anker 6 − Abstand 1 − Höhe 4). */
const HEAD_TOP_ON_FORMATION_MM = 1;
/** I.5.7: der Balken reicht am Personenkörper bis y 0. */
const HEAD_TOP_ON_PERSON_MM = 0;

function fingerprintOfSection(section: string): Fingerprint {
  const found = FINGERPRINTS.filter((entry) => entry.asset.startsWith(`${section}_`));
  expect(found.map((entry) => entry.asset), section).toHaveLength(1);
  return found[0] as Fingerprint;
}

/** Die Hülle aller Balken eines Verbands, auf die Kopfoberkante gesetzt. */
function hullAt(id: 'verband-i' | 'verband-ii', topMm: number): Bounds {
  const boxes = unitGroupingHead(id)!.primitives.map(boundsOfMm);
  return {
    minXMm: Math.min(...boxes.map((box) => box.minX)),
    minYMm: Math.min(...boxes.map((box) => box.minY)) + topMm,
    maxXMm: Math.max(...boxes.map((box) => box.maxX)),
    maxYMm: Math.max(...boxes.map((box) => box.maxY)) + topMm,
  };
}

function annexSections(valueId: 'verband-i' | 'verband-ii'): readonly string[] {
  const entry = BLOCK_REGISTER['unit-grouping'].find((candidate) => candidate.valueId === valueId);
  if (entry?.binding.status !== 'measured') throw new Error(`${valueId} ist nicht vermessen`);
  const refs: readonly SourceReference[] = entry.binding.geometry.sourceRefs ?? [];
  return refs
    .map((ref) => ref.section)
    .filter((section): section is string => section !== undefined && !section.startsWith('5.5'));
}

describe('Verband gegen das Kennzahlenartefakt', () => {
  it('Verband I: jede genannte Anhangsdatei führt den Balken x 15,25…16,75 in der Kopfzone', () => {
    const sections = annexSections('verband-i');
    expect([...sections].sort()).toEqual(['C.1.6', 'F.1.13', 'F.1.21', 'I.1.4', 'I.5.7']);
    for (const section of sections) {
      const top = section === 'I.5.7' ? HEAD_TOP_ON_PERSON_MM : HEAD_TOP_ON_FORMATION_MM;
      const expected = hullAt('verband-i', top);
      const shapes = fingerprintOfSection(section).shapes.map((shape) => shape.boundsMm);
      expect(shapes, section).toContainEqual(expected);
    }
  });

  it('Verband II: jede genannte Anhangsdatei führt die zwei Balken x 11,25…20,75 in der Kopfzone', () => {
    const sections = annexSections('verband-ii');
    expect([...sections].sort()).toEqual(['E.1.31', 'F.1.1', 'F.1.3']);
    const expected = hullAt('verband-ii', HEAD_TOP_ON_FORMATION_MM);
    for (const section of sections) {
      const shapes = fingerprintOfSection(section).shapes.map((shape) => shape.boundsMm);
      expect(shapes, section).toContainEqual(expected);
    }
  });

  it('die Kapiteldateien zeigen die Marke vergrößert: Balken 4 × 10 mm statt 1,5 × 4 mm', () => {
    expect(fingerprintOfSection('5.5.1').shapes.map((shape) => shape.boundsMm)).toEqual([
      { minXMm: 14, minYMm: 11, maxXMm: 18, maxYMm: 21 },
    ]);
    for (const section of ['5.5.2', '5.5.3']) {
      expect(fingerprintOfSection(section).shapes.map((shape) => shape.boundsMm), section).toEqual([
        { minXMm: 5, minYMm: 11, maxXMm: 27, maxYMm: 21 },
      ]);
    }
  });
});

/** Die Rezepte, die bis LFH-577 den Verband als technische Kopfmarke trugen. */
const UNIT_GROUPING_RECIPES: readonly (readonly [keyof typeof RECIPES, UnitGroupingId])[] = [
  ['I.1.4', 'verband-i'],
  ['F.1.13', 'verband-i'],
  ['F.1.21', 'verband-i'],
  ['F.1.1', 'verband-ii'],
  ['F.1.3', 'verband-ii'],
  ['E.1.31', 'verband-ii'],
];

describe('Rezepte mit Verband (LFH-577, Entscheidung 8)', () => {
  it('tragen den Verband im eigenen Feld', () => {
    for (const [section, unitGrouping] of UNIT_GROUPING_RECIPES) {
      const spec: SymbolSpec = RECIPES[section].spec;
      expect(spec.unitGrouping, section).toBe(unitGrouping);
    }
  });

});
