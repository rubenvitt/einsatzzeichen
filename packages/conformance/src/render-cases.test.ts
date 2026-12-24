import { describe, expect, it } from 'vitest';
import { checkA11yMetadata, checkViewBox } from '@einsatzzeichen/core/gates';
import { DEFAULT_VIEWBOX_MM } from '@einsatzzeichen/schema';
import { COVERAGE_MANIFEST } from './coverage-manifest.js';
import { pictogramRenderId } from '@einsatzzeichen/core/blocks';
import { ALL_PICTOGRAMS } from '@einsatzzeichen/core/blocks';
import { RENDER_CASES } from './test-support/render-cases.js';

describe('vollständige Renderfallmenge', () => {
  it('bildet Piktogrammvarianten eindeutig auf Render-IDs ab', () => {
    expect(pictogramRenderId({ id: 'capability.fire-fighting', variant: 'primary' })).toBe(
      'capability.fire-fighting',
    );
    expect(pictogramRenderId({ id: 'capability.fire-fighting', variant: 'alternative' })).toBe(
      'capability.fire-fighting.alternative',
    );
  });

  it('ist nicht leer und über die Implementierungs-ID eindeutig', () => {
    const ids = RENDER_CASES.map((renderCase) => renderCase.id);
    // 591: 14 Grundzeichen, 305 Rezeptfälle und 272 Piktogrammvarianten. Die Anhang-I-Slices
    // I.2.4 bis I.2.7 ergänzen den bereits vollständigen I.3-Bestand und I.5.1 bis I.5.3; LFH-786
    // ergänzt 37 Rezeptfälle aus Anhang C (525 + 37), LFH-787 C.1.4, ESZ-117 die acht
    // Behälterzeichen aus Kapitel 5.1 (571), ESZ-134 die drei Sonderformen (574), ESZ-143 C.1.13
    // und C.1.14 (576).
    // ESZ-132 ergänzt C.1.10 (Dekontaminationsgruppe Gerät).
    // ESZ-18 ergänzt C.1.5, C.1.6, C.1.9, C.1.11, C.1.12 und C.1.15.
    // ESZ-18 ergänzt außerdem C.2.1 bis C.2.3, C.2.19, C.2.21 und C.2.22 (je mit Alternative).
    expect(ids).toHaveLength(591);
    // 3 Belegfälle des Kompositionsmotors (C.1.1, C.1.2, D.3.7) plus die 16 Zeichen aus E-a, die
    // zwölf aus E-b und die neun aus E-c — mit ihnen sind die 37 E.1-Abschnitte vollständig —,
    // Dazu 21 aus E-d, fünf aus E-e und fünf aus E-f. Anhang F ergänzt 66, G 21, H drei,
    // I-c, I-d, I-f und I-g je vier, I-e fünf, I.2 sieben, I.3 elf, I-j drei und I.5 drei,
    // C.1.3 einen, N neun und D 26 Rezeptfälle. LFH-786 ergänzt C.1.7, C.1.8 und 35 aus C.2,
    // LFH-787 C.1.4, ESZ-117 die acht Behälterzeichen aus Kapitel 5.1, ESZ-143 C.1.13 und C.1.14.
    // ESZ-132 ergänzt C.1.10 (Dekontaminationsgruppe Gerät).
    // ESZ-18 ergänzt C.1.5, C.1.6, C.1.9, C.1.11, C.1.12 und C.1.15.
    // ESZ-18 ergänzt außerdem C.2.1 bis C.2.3, C.2.19, C.2.21 und C.2.22 (je mit Alternative).
    expect(ids.filter((id) => id.startsWith('recipe.'))).toHaveLength(305);
    const anhangIRecipeIds = ids.filter((id) => id.startsWith('recipe.I.'));
    const expectedAnhangIRecipeIds = [
      ...Array.from({ length: 4 }, (_, index) => `recipe.I.1.${index + 1}`),
      ...Array.from({ length: 4 }, (_, index) => `recipe.I.1.${index + 5}`),
      'recipe.I.1.9',
      'recipe.I.1.9#alternative',
      ...Array.from({ length: 3 }, (_, index) => `recipe.I.1.${index + 10}`),
      ...Array.from({ length: 4 }, (_, index) => `recipe.I.1.${index + 13}`),
      ...Array.from({ length: 4 }, (_, index) => `recipe.I.1.${index + 17}`),
      ...Array.from({ length: 7 }, (_, index) => `recipe.I.2.${index + 1}`),
      ...Array.from({ length: 11 }, (_, index) => `recipe.I.3.${index + 1}`),
      ...Array.from({ length: 3 }, (_, index) => `recipe.I.4.${index + 1}`),
      ...Array.from({ length: 3 }, (_, index) => `recipe.I.5.${index + 1}`),
    ];
    expect(anhangIRecipeIds).toHaveLength(45);
    expect(new Set(anhangIRecipeIds)).toEqual(new Set(expectedAnhangIRecipeIds));
    expect(ids.filter((id) => id.startsWith('recipe.G.'))).toHaveLength(21);
    expect(ids.filter((id) => id.startsWith('recipe.N.'))).toEqual([
      'recipe.N.1.1', 'recipe.N.1.2', 'recipe.N.1.3', 'recipe.N.1.4', 'recipe.N.1.5',
      'recipe.N.1.6', 'recipe.N.2.1', 'recipe.N.2.2', 'recipe.N.2.3',
    ]);
    expect(ids.filter((id) => id.startsWith('recipe.H.'))).toEqual([
      'recipe.H.1',
      'recipe.H.2',
      'recipe.H.3',
    ]);
    expect(ids.filter((id) => id.startsWith('recipe.E.1.'))).toHaveLength(37);
    expect(ids.filter((id) => id.startsWith('recipe.F.1.'))).toHaveLength(25);
    expect(ids).toContain('recipe.F.1.11#alternative');
    expect(ids.filter((id) => id.startsWith('recipe.F.2.'))).toHaveLength(22);
    expect(ids.filter((id) => id.startsWith('recipe.F.3.'))).toHaveLength(19);
    expect(ids.filter((id) => id.startsWith('recipe.E.2.'))).toHaveLength(31);
    expect(ids.filter((id) => id.startsWith('capability.'))).toHaveLength(92);
    expect(ids.filter((id) => id.startsWith('state.'))).toHaveLength(67);
    expect(ids.filter((id) => id.startsWith('comms.'))).toHaveLength(53);
    expect(ids.filter((id) => id.startsWith('damage.'))).toHaveLength(28);
    expect(ids.filter((id) => id.startsWith('wildfire.'))).toHaveLength(14);
    expect(ids.filter((id) => id.startsWith('water-rescue-personnel.'))).toEqual([
      'water-rescue-personnel.formation-leader',
      'water-rescue-personnel.group-leader',
      'water-rescue-personnel.platoon-leader',
      'water-rescue-personnel.team-leader',
      'water-rescue-personnel.technical-advisor',
    ]);
    expect(ids.filter((id) => id.startsWith('leadership.'))).toEqual([
      'leadership.command-post-in-operation',
      'leadership.control-center',
      'leadership.guide-post',
      'leadership.helicopter-landing-site',
      'leadership.helicopter-landing-zone',
      'leadership.red-cross-commissioner',
      'leadership.reporting-head',
      'leadership.staging-area',
      'leadership.staging-area-with-reporting-head',
      'leadership.technical-advisor-thw',
    ]);
    expect(ids.filter(
      (id) =>
        !id.startsWith('recipe.') &&
        !id.startsWith('capability.') &&
        !id.startsWith('state.') &&
        !id.startsWith('comms.') &&
        !id.startsWith('damage.') &&
        !id.startsWith('wildfire.') &&
        !id.startsWith('leadership.') &&
        !id.startsWith('water-rescue-personnel.') &&
        !id.startsWith('special-form.'),
    )).toHaveLength(14);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('entspricht exakt allen Manifest-Einträgen mit SVG-Snapshot-Nachweis', () => {
    const cases = RENDER_CASES.map((renderCase) => renderCase.id).sort();
    const claimed = COVERAGE_MANIFEST.entries
      .filter((entry) => entry.testEvidence.includes('svg-snapshot'))
      // Zwei Ableitungen, weil es zwei Namensregeln gibt. Ein Piktogramm trägt seine ID ohne
      // Darstellung und bekommt das Suffix hier angehängt (`capability.x` +
      // `capability.x.alternative`). Ein Rezept trägt sie seit F-a **im Schlüssel** — die
      // Implementierungs-ID lautet `recipe.F.1.11#alternative`, weil `RECIPES` beide
      // Darstellungen als eigene Einträge führt und der Schlüssel deshalb eindeutig sein muss.
      // Beide durch `pictogramRenderId` zu schicken hinge dem Rezept die Darstellung ein
      // zweites Mal an (`…#alternative.alternative`) und vergliche eine ID, die es nirgends
      // gibt.
      .map((entry) =>
        entry.coverage === 'composition-recipe'
          ? entry.implementation
          : pictogramRenderId({ id: entry.implementation, variant: entry.variant }),
      )
      .sort();
    expect(cases).toEqual(claimed);
  });

  it.each(RENDER_CASES)('$id trägt vollständige semantische Metadaten', ({ drawing }) => {
    expect(checkA11yMetadata(drawing)).toEqual([]);
  });

  it.each(RENDER_CASES)('$id verwendet seine deklarierte ViewBox und clippt keine Geometrie', ({ drawing }) => {
    expect(checkViewBox(drawing)).toEqual([]);
  });

  it('hält nur D.1.1 rechteckig und alle übrigen Definitionen bei 32×32 mm', () => {
    const rectangular = ALL_PICTOGRAMS.filter(
      (definition) => definition.viewBox.width !== definition.viewBox.height,
    );
    expect(rectangular.map((definition) => [definition.id, definition.viewBox])).toEqual([
      ['leadership.command-post-in-operation', { width: 32, height: 46 }],
    ]);
    for (const definition of ALL_PICTOGRAMS.filter(
      (candidate) => !rectangular.includes(candidate),
    )) {
      expect(definition.viewBox).toEqual(DEFAULT_VIEWBOX_MM);
    }
  });
});
