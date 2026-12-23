import { describe, expect, it } from 'vitest';
import { CAPABILITY_IDS, STATE_IDS, SYMBOL_KINDS } from '@einsatzzeichen/schema';
import {
  KIND_COMMON_NAMES,
  STATE_COMMON_NAMES,
  TASK_COMMON_NAMES,
  commonName,
  type CommonNameField,
} from './common-names.js';
import { symbolKindChoiceLabel } from '../geometry/labels.js';
import { stateLabel, taskLabel } from './labels.js';

const TABLES = [
  ['kind', SYMBOL_KINDS, KIND_COMMON_NAMES],
  ['tasks', CAPABILITY_IDS, TASK_COMMON_NAMES],
  ['states', STATE_IDS, STATE_COMMON_NAMES],
] as const satisfies readonly (readonly [CommonNameField, readonly string[], object])[];

describe('Alltagsnamen und Suchwörter (ESZ-156)', () => {
  for (const [field, values, table] of TABLES) {
    describe(field, () => {
      it('führt jeden Wert genau einmal, in der Reihenfolge des Vorrats', () => {
        expect(Object.keys(table)).toEqual([...values]);
      });

      it('Namen sind eindeutig, Suchwörter wiederholen weder Name noch Fachbezeichnung', () => {
        const names = new Map<string, string>();
        for (const value of values) {
          const { name, terms, official } = commonName(field, value);
          for (const word of [name, ...terms]) {
            expect(word, `${value}: „${word}“`).toBe(word.trim());
            expect(word.length, `${value}: leeres Wort`).toBeGreaterThan(0);
          }
          const key = name.toLocaleLowerCase('de');
          expect(names.get(key), `Name „${name}“ doppelt`).toBeUndefined();
          names.set(key, value);
          const seen = new Set<string>();
          for (const term of terms) {
            const t = term.toLocaleLowerCase('de');
            expect(t, `${value}: Suchwort gleich Name`).not.toBe(key);
            expect(t, `${value}: Suchwort gleich Fachbezeichnung`).not.toBe(official.toLocaleLowerCase('de'));
            expect(seen.has(t), `${value}: Suchwort „${term}“ doppelt`).toBe(false);
            seen.add(t);
          }
        }
      });
    });
  }

  it('liefert die Fachbezeichnung der Bibliothek getrennt vom Alltagsnamen', () => {
    expect(commonName('kind', 'circle-12')).toEqual({
      name: 'Stelle',
      terms: ['Einrichtung', 'Platz', 'Ortszeichen', 'Leitstelle'],
      official: symbolKindChoiceLabel('circle-12'),
    });
    expect(commonName('tasks', 'intensive-care').official).toBe(taskLabel('intensive-care'));
    expect(commonName('tasks', 'intensive-care').name).toBe('Rettungsdienst');
    expect(commonName('states', 'tactical-rescue').official).toBe(stateLabel('tactical-rescue'));
    expect(commonName('states', 'tactical-rescue').name).toBe('Retten');
  });

  it('wirft für einen Wert, den das Feld nicht kennt', () => {
    expect(() => commonName('kind', 'fire-fighting')).toThrow(RangeError);
    expect(() => commonName('tasks', 'toString')).toThrow(RangeError);
    expect(() => commonName('states', '')).toThrow(RangeError);
  });

  it('die Tabellen sind unveränderlich', () => {
    expect(Object.isFrozen(KIND_COMMON_NAMES)).toBe(true);
    expect(Object.isFrozen(TASK_COMMON_NAMES['water-rescue'])).toBe(true);
    expect(Object.isFrozen(STATE_COMMON_NAMES['person-missing'].terms)).toBe(true);
  });

  // Lifeline Hub ersetzt damit `GRUNDZEICHEN_NAMEN` und `GRUNDZEICHEN_SUCHE` (LLH-2304). Die
  // Namen sind wörtlich die des Hub, die Suchwörter dort sind alle enthalten: ein Umstieg ändert
  // weder, was die Kachel zeigt, noch, was die Suche findet.
  it('übernimmt Namen und Suchwörter des Hub ohne Verlust', () => {
    const hubSuche: Partial<Record<keyof typeof KIND_COMMON_NAMES, string>> = {
      'vehicle-land': 'Fahrzeug Kraftfahrzeug Kfz',
      'vehicle-air': 'Hubschrauber Flugzeug',
      'vehicle-water': 'Boot',
      event: 'Anlass Schadensereignis',
      'circle-12': 'Einrichtung',
      formation: 'Einheit',
      'two-wheeler': 'Fahrrad',
      'motorized-two-wheeler': 'Motorrad Krad',
    };
    for (const [kind, words] of Object.entries(hubSuche)) {
      const { terms } = KIND_COMMON_NAMES[kind as keyof typeof KIND_COMMON_NAMES];
      for (const word of words.split(' ')) expect(terms, `${kind}: ${word}`).toContain(word);
    }
    expect(KIND_COMMON_NAMES.container.name).toBe('Behälter');
    expect(KIND_COMMON_NAMES.point.name).toBe('Punkt');
    expect(KIND_COMMON_NAMES['reduced-house'].name).toBe('Haus, reduziert');
    expect(KIND_COMMON_NAMES['motorized-two-wheeler'].name).toBe('Kraftrad');
  });
});
