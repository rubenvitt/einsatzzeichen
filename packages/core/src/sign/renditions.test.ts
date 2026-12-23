import { BODY_MARK_RENDITION_IDS, type BodySign, type SymbolSpec } from '@einsatzzeichen/schema';
import { describe, expect, it } from 'vitest';
import { draw } from './draw.js';
import { BODY_MARK_RENDITION_LABELS, renditionChoices } from './renditions.js';

const ladder: BodySign = {
  kind: 'vehicle-land',
  organization: 'feuerwehr',
  chassis: 'kfz-kategorie-1',
  tasks: ['rescue-aerial-ladder'],
  text: { topLeft: 'DLAK 23/12' },
};

describe('renditionChoices() (ESZ-113)', () => {
  it('nennt die Zweitfassungen der Drehleiter am Landfahrzeug, vermessen und mit Namen', () => {
    expect(renditionChoices(ladder, 'rescue-aerial-ladder')).toEqual([
      { value: 'shifted-right-6.5mm', label: 'Nach rechts gerückt', selected: false, status: 'measured' },
      {
        value: 'shifted-right-6.5mm-ladder-raised-1mm',
        label: 'Nach rechts gerückt, Leiter höher',
        selected: false,
        status: 'measured',
      },
    ]);
  });

  it('markiert die gewählte Fassung aus `exact.bodyMarkRenditions`', () => {
    const sign: BodySign = {
      ...ladder,
      exact: { bodyMarkRenditions: { 'rescue-aerial-ladder': 'shifted-right-6.5mm-ladder-raised-1mm' } },
    };
    expect(renditionChoices(sign, 'rescue-aerial-ladder').map((entry) => [entry.value, entry.selected])).toEqual([
      ['shifted-right-6.5mm', false],
      ['shifted-right-6.5mm-ladder-raised-1mm', true],
    ]);
  });

  it('meldet an einer anderen Körperform die übertragene Fassung als abgeleitet', () => {
    const sign: BodySign = { kind: 'vehicle-water', tasks: ['rescue-aerial-ladder'] };
    const entries = renditionChoices(sign, 'rescue-aerial-ladder');
    expect(entries.length).toBe(2);
    expect(entries.every((entry) => entry.status === 'derived')).toBe(true);
  });

  it('ist leer für eine Fachaufgabe ohne Zweitfassung oder ohne Wahl', () => {
    expect(renditionChoices({ kind: 'vehicle-land', tasks: ['care'] }, 'care')).toEqual([]);
    expect(renditionChoices({ kind: 'vehicle-land' }, 'rescue-aerial-ladder')).toEqual([]);
  });

  it('ist leer, wenn die Fachaufgabe in der Box steht', () => {
    const sign: BodySign = { kind: 'formation', tasks: ['water-conveyance'] };
    expect((draw(sign).exact as SymbolSpec).capabilities).toEqual(['water-conveyance']);
    expect(renditionChoices(sign, 'water-conveyance')).toEqual([]);
  });

  it('jede gewählte Fassung zeichnet ohne Weglassen', () => {
    const tasks = ['rescue-aerial-ladder', 'rescue-articulated-boom', 'crane-lifting', 'lifting-clearing', 'cbrn-protection', 'decontamination', 'water-conveyance'] as const;
    for (const task of tasks) {
      const sign: BodySign = { kind: 'vehicle-land', tasks: [task] };
      const entries = renditionChoices(sign, task);
      expect(entries.length, task).toBeGreaterThan(0);
      for (const entry of entries) {
        const chosen = draw({ ...sign, exact: { bodyMarkRenditions: { [task]: entry.value } } });
        expect(chosen.omitted, `${task} ${entry.value}`).toEqual([]);
        expect((chosen.exact as SymbolSpec).bodyMarks, `${task} ${entry.value}`).toEqual([task]);
      }
    }
  });

  it('hat für jede Kennung einen Namen', () => {
    expect(Object.keys(BODY_MARK_RENDITION_LABELS).sort()).toEqual([...BODY_MARK_RENDITION_IDS].sort());
  });
});
