import { describe, expect, it } from 'vitest';
import { SIGN_CATALOG, type CatalogEntry } from '@einsatzzeichen/core/catalog';
import { specKey } from '@einsatzzeichen/core/exact';
import { RECIPES } from './recipes.js';

/**
 * Warum ein Rezept nicht im Katalog benannter Zeichen steht (ESZ-163):
 *
 * - `example`: Beispiel mit Ort, Eigen- oder Typnamen („Steinfurt“, „ASB“, „Cessna 172“); als
 *   benanntes Zeichen müsste es jede Anwendung erst umbenennen.
 * - `building-block`: führt nur ein Grundzeichen oder eine Fähigkeit vor („Anhänger Grundzeichen“,
 *   „Versorgung mit Trinkwasser“); dafür gibt es die Alltagsnamen der Bausteine (ESZ-156).
 *
 * Zweite Darstellungen (`#alternative`) stehen nie im Katalog, die Hauptdarstellung schon.
 */
const EXCLUDED: Readonly<Record<string, 'example' | 'building-block'>> = {
  'D.1.5': 'example',
  'D.4.1': 'example',
  'D.4.2': 'example',
  'D.4.3': 'example',
  'F.1.5': 'example',
  'G.1.2': 'example',
  'N.1.4': 'example',
  'N.1.5': 'example',
  'N.1.6': 'example',
  'N.2.3': 'example',
  'G.1': 'building-block',
  'G.2': 'building-block',
  'G.3': 'building-block',
  'G.4': 'building-block',
  'G.5': 'building-block',
  'G.6': 'building-block',
  'G.7': 'building-block',
  'G.8': 'building-block',
  'E.1.17': 'building-block',
  'E.2.22': 'building-block',
  'E.2.27': 'building-block',
  '5.1.1.8': 'building-block',
  '5.1.1.9': 'building-block',
  '5.1.2.2': 'building-block',
  '5.1.2.3': 'building-block',
  '5.1.3.1': 'building-block',
  '5.1.3.2': 'building-block',
  '5.1.3.3': 'building-block',
  '5.1.3.4': 'building-block',
};

const dv102 = Object.values(SIGN_CATALOG).filter(
  (entry): entry is CatalogEntry & { source: { kind: 'dv102' } } => entry.source.kind === 'dv102',
);
const bySection = new Map(dv102.map((entry) => [entry.source.section, entry]));

describe('Katalog benannter Zeichen gegen die Rezepte (ESZ-163)', () => {
  it('jedes Rezept steht im Katalog oder ist mit Grund ausgeschlossen, nie beides', () => {
    for (const key of Object.keys(RECIPES)) {
      if (key.includes('#')) {
        expect(bySection.has(key), `${key}: zweite Darstellung im Katalog`).toBe(false);
        continue;
      }
      const listed = bySection.has(key);
      const excluded = Object.hasOwn(EXCLUDED, key);
      expect(listed !== excluded, `${key}: ${listed ? 'im Katalog und ausgeschlossen' : 'weder im Katalog noch ausgeschlossen'}`).toBe(true);
    }
    for (const key of Object.keys(EXCLUDED)) expect(Object.hasOwn(RECIPES, key), key).toBe(true);
    expect(bySection.size, 'ein Abschnitt steht zweimal im Katalog').toBe(dv102.length);
  });

  it.each(dv102.map((entry) => [entry.id, entry] as const))('%s: zeichnet wie das Rezept', (id, entry) => {
    const recipe = RECIPES[entry.source.section as keyof typeof RECIPES];
    expect(recipe, `${id}: Rezept ${entry.source.section} fehlt`).toBeDefined();
    expect(entry.source.title, id).toBe(recipe.title);
    expect(entry.spec, id).toEqual(recipe.spec);
    expect(specKey(entry.spec), id).toBe(specKey(recipe.spec));
  });

  it('die Muster der typischen Einsatzmittel sind Rezepte', () => {
    for (const entry of Object.values(SIGN_CATALOG)) {
      if (entry.source.kind !== 'typical') continue;
      for (const pattern of entry.source.pattern) {
        expect(Object.hasOwn(RECIPES, pattern), `${entry.id}: Muster ${pattern}`).toBe(true);
      }
    }
  });
});
