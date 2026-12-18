import { describe, expect, it } from 'vitest';
import type { AnySpec, FreestandingSpec, PictogramId, SymbolSpec } from '@einsatzzeichen/schema';
import { stateGroupNameHint } from './blocks/state-groups.js';
import { drawAnySpec } from './draw-freestanding.js';
import { pictogramDrawing } from './geometry/standalone-pictogram.js';
import { parseAnySpec, parseSpec } from './spec-codec.js';
import { validateFreestandingSpec } from './validate-freestanding.js';
import { CompositionError, validateSpec } from './validate.js';
import { checkAnySpec } from './vocabulary.js';

/**
 * ESZ-157: „Brand“ als Zeichen. DV 102 kennt keinen Brand ohne Phase; `fire` ist die Gruppe
 * „Brandphase“ (5.8.5) und kein Wert. Leser und Prüfung lehnen ihn erklärt ab und nennen die
 * gemeinten Werte, statt einen fehlenden Katalogeintrag nahezulegen; die drei Phasen zeichnen
 * freistehend.
 */

const FIRE_HINT =
  '„fire“ ist die Zustandsgruppe „Brandphase“ (5.8.5), kein einzelner Zustand; gemeint ist einer von incipient-fire, developed-fire, fully-developed-fire';

describe('stateGroupNameHint', () => {
  it('nennt für eine Gruppe deren Werte', () => {
    expect(stateGroupNameHint('fire')).toBe(FIRE_HINT);
  });

  it('nennt bei mehr als zehn Werten nur ihre Zahl und den Abschnitt', () => {
    expect(stateGroupNameHint('persons')).toBe(
      '„persons“ ist die Zustandsgruppe „Personenzustand“ (5.8.8), kein einzelner Zustand; gemeint ist einer der 17 Werte aus 5.8.8',
    );
  });

  it('schweigt bei einem Wert, einem fremden Wort oder einer fremden Gruppe', () => {
    expect(stateGroupNameHint('developed-fire')).toBeUndefined();
    expect(stateGroupNameHint('brand')).toBeUndefined();
    expect(stateGroupNameHint(5)).toBeUndefined();
    expect(stateGroupNameHint('fire', 'weather')).toBeUndefined();
  });
});

describe('Leser: Gruppenname statt Zustand', () => {
  it('freistehender Zustand', () => {
    expect(() => parseAnySpec({ kind: 'state', state: 'fire' })).toThrow(
      `$.state: unbekannter Wert „fire“; ${FIRE_HINT}.`,
    );
  });

  it('Zustand am Ereignis und an der Gefahr', () => {
    expect(() => parseSpec({ kind: 'event', states: ['fire'] })).toThrow(`$.states[0]: unbekannter Wert „fire“; ${FIRE_HINT}.`);
    expect(() => parseSpec({ kind: 'hazard', states: ['fire'] })).toThrow(`$.states[0]: unbekannter Wert „fire“; ${FIRE_HINT}.`);
  });

  it('ein Feld mit eigenem Vorrat zeigt nur auf seine eigene Gruppe', () => {
    expect(() => parseAnySpec({ kind: 'weather', values: ['fire'] })).toThrow(
      '$.values[0]: unbekannter Wert „fire“; erlaubt sind: ',
    );
    expect(() => parseAnySpec({ kind: 'weather', values: ['weather'] })).toThrow(
      '„weather“ ist die Zustandsgruppe „Wetter“ (5.8.7)',
    );
    expect(() => parseAnySpec({ kind: 'animal-state', state: 'animals' })).toThrow(
      '„animals“ ist die Zustandsgruppe „Tierzustand“ (5.8.6)',
    );
  });

  it('ein unbekanntes Wort behält die bisherige Meldung', () => {
    expect(() => parseAnySpec({ kind: 'state', state: 'brand' })).toThrow(
      '$.state: unbekannter Wert „brand“; erlaubt sind die Werte aus STATE_IDS.',
    );
  });
});

describe('Prüfung: Gruppenname am Leser vorbei', () => {
  const asSpec = (value: unknown): AnySpec => value as AnySpec;
  const MESSAGE = `Der Zustand "fire" ist kein Wert aus 5.8; ${FIRE_HINT}.`;

  it.each([
    [{ kind: 'state', state: 'fire' }, 'state-unknown'],
    [{ kind: 'event', states: ['fire'] }, 'state-value-unknown'],
    [{ kind: 'hazard', states: ['fire'] }, 'state-value-unknown'],
  ] as const)('%j lehnt mit Regel ab und nennt die Brandphasen', (spec, rule) => {
    const check = checkAnySpec(asSpec(spec));
    expect(check.ok).toBe(false);
    if (check.ok || check.reason !== 'rule') throw new Error('erwartet eine Regelablehnung');
    expect(check.issues.map((issue) => [issue.rule, issue.message])).toEqual([[rule, MESSAGE]]);
    expect(check.issues[0]!.title).toBe('Unbekannter Zustand');
    expect(() => drawAnySpec(asSpec(spec))).toThrow(CompositionError);
  });

  it('ein unbekannter Wert verweist auf STATE_IDS', () => {
    expect(validateFreestandingSpec(asSpec({ kind: 'state', state: 'brand' }) as FreestandingSpec)).toEqual([
      { rule: 'state-unknown', message: 'Der Zustand "brand" ist kein Wert aus 5.8; erlaubt sind die Werte aus STATE_IDS.' },
    ]);
    expect(validateSpec(asSpec({ kind: 'event', states: ['developed-fire', 'brand'] }) as SymbolSpec)).toEqual([
      { rule: 'state-value-unknown', message: 'Der Zustand "brand" ist kein Wert aus 5.8; erlaubt sind die Werte aus STATE_IDS.' },
    ]);
  });

  it('der Piktogrammkatalog nennt die Brandphasen, wer ihn direkt fragt', () => {
    expect(() => pictogramDrawing('state.fire' as PictogramId)).toThrow(
      `Kein Piktogramm "state.fire" in Variante "primary" im Katalog: ${FIRE_HINT}.`,
    );
    expect(() => pictogramDrawing('state.brand' as PictogramId)).toThrow(
      /^Kein Piktogramm "state\.brand" in Variante "primary" im Katalog\.$/,
    );
  });
});

describe('Brand ohne Grundzeichen: die dokumentierten Specs', () => {
  it.each(['incipient-fire', 'developed-fire', 'fully-developed-fire'] as const)('%s zeichnet freistehend', (state) => {
    const drawing = drawAnySpec({ kind: 'state', state });
    expect(drawing.children.length).toBeGreaterThan(0);
    expect(drawing.description).toMatch(/^Zustand: /);
  });

  it('Brand als Ereignis zeichnet mit der Phase', () => {
    expect(drawAnySpec({ kind: 'event', states: ['developed-fire'] }).children.length).toBeGreaterThan(0);
  });
});
