import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { checkSpec } from '../vocabulary.js';
import { drawSymbol } from '../default-ports.js';
import { renderSvg } from '../render/svg.js';
// Liegt außerhalb von src, damit der Build sie nicht nach dist kopiert.
import publishedIds from '../../catalog-ids.json' with { type: 'json' };
import { DV102_RECORDS } from './dv102.js';
import {
  CATALOG_ALIASES,
  CATALOG_GROUP_IDS,
  CATALOG_GROUP_TITLES,
  SIGN_CATALOG,
  catalogEntry,
  type CatalogEntry,
} from './index.js';
import { TYPICAL_RECORDS } from './typical/index.js';

const ID = /^[a-z]+\.[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const entries = Object.values(SIGN_CATALOG);
const fold = (word: string): string => word.toLocaleLowerCase('de-DE');

describe('Katalog benannter Zeichen (ESZ-163)', () => {
  it('verliert beim Zusammenführen keinen Eintrag', () => {
    const sources = [...Object.keys(DV102_RECORDS), ...Object.keys(TYPICAL_RECORDS)];
    expect(new Set(sources).size, 'eine ID steht in beiden Quellen').toBe(sources.length);
    expect(entries).toHaveLength(sources.length);
  });

  it('jede ID hat die Form sachgebiet.slug und gehört zu ihrem Sachgebiet', () => {
    expect(Object.keys(CATALOG_GROUP_TITLES)).toEqual([...CATALOG_GROUP_IDS]);
    for (const [id, entry] of Object.entries(SIGN_CATALOG)) {
      expect(entry.id).toBe(id);
      expect(id, id).toMatch(ID);
      expect(id.startsWith(`${entry.group}.`), id).toBe(true);
    }
  });

  it('ordnet nach Sachgebiet', () => {
    const ranks = entries.map((entry) => CATALOG_GROUP_IDS.indexOf(entry.group));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
    for (const groupId of CATALOG_GROUP_IDS) {
      expect(entries.some((entry) => entry.group === groupId), groupId).toBe(true);
    }
  });

  describe('IDs sind stabil', () => {
    it('jede veröffentlichte ID löst weiter auf, direkt oder über einen Alias', () => {
      for (const id of publishedIds) {
        expect(catalogEntry(id), `${id} fehlt: umbenennen nur mit Eintrag in CATALOG_ALIASES`).toBeDefined();
      }
    });

    it('jede ID ist veröffentlicht (neue IDs in catalog-ids.json aufnehmen)', () => {
      const published = new Set<string>(publishedIds);
      for (const id of Object.keys(SIGN_CATALOG)) expect(published.has(id), id).toBe(true);
      expect([...publishedIds]).toEqual([...publishedIds].sort());
    });

    it('ein Alias zeigt auf eine bestehende ID und verdeckt keine', () => {
      for (const [from, to] of Object.entries(CATALOG_ALIASES)) {
        expect(Object.hasOwn(SIGN_CATALOG, from), `${from} ist noch eine ID`).toBe(false);
        expect(Object.hasOwn(SIGN_CATALOG, to), `${from} → ${to}`).toBe(true);
      }
    });
  });

  it('Name eindeutig je Sachgebiet, Suchwörter ohne Name, Kürzel und Doppelte', () => {
    const names = new Map<string, string>();
    for (const entry of entries) {
      const words = [entry.name, ...entry.terms, ...(entry.abbreviation === undefined ? [] : [entry.abbreviation])];
      for (const word of words) {
        expect(word, `${entry.id}: „${word}“`).toBe(word.trim());
        expect(word.length, `${entry.id}: leeres Wort`).toBeGreaterThan(0);
      }
      const key = `${entry.group}:${fold(entry.name)}`;
      expect(names.get(key), `${entry.id}: Name „${entry.name}“ doppelt im Sachgebiet`).toBeUndefined();
      names.set(key, entry.id);
      const own = new Set([fold(entry.name), ...(entry.abbreviation === undefined ? [] : [fold(entry.abbreviation)])]);
      const seen = new Set<string>();
      for (const term of entry.terms) {
        expect(own.has(fold(term)), `${entry.id}: Suchwort „${term}“ wiederholt Name oder Kürzel`).toBe(false);
        expect(seen.has(fold(term)), `${entry.id}: Suchwort „${term}“ doppelt`).toBe(false);
        seen.add(fold(term));
      }
    }
  });

  it('nennt die Quelle', () => {
    for (const entry of entries) {
      if (entry.source.kind === 'dv102') {
        expect(entry.source.section, entry.id).toMatch(/^(?:[A-N]\.\d+(?:\.\d+)*|\d+(?:\.\d+)+)$/u);
        expect(entry.source.title.length, entry.id).toBeGreaterThan(0);
        expect(entry.note, entry.id).toBeUndefined();
      } else {
        expect(entry.source.pattern.length, entry.id).toBeGreaterThan(0);
        expect(entry.note?.trim().length, entry.id).toBeGreaterThan(0);
      }
    }
  });

  it.each(entries.map((entry) => [entry.id, entry] as const))('%s: gültig und zeichnet', (id, entry) => {
    // checkSpec statt nacktem validateSpec: ohne den Kontext aus `compose()` lehnt validateSpec
    // jede Funktionsfassung ab (siehe vocabulary.ts).
    const check = checkSpec(entry.spec, { title: entry.name });
    expect(check, id).toMatchObject({ ok: true });
    expect(renderSvg(drawSymbol(entry.spec, { title: entry.name }), { size: 64 }).startsWith('<svg')).toBe(true);
  });

  it('ist unveränderlich', () => {
    const rtw = catalogEntry('rettungsdienst.rettungswagen') as CatalogEntry;
    expect(Object.isFrozen(SIGN_CATALOG)).toBe(true);
    expect(Object.isFrozen(rtw)).toBe(true);
    expect(Object.isFrozen(rtw.terms)).toBe(true);
    expect(Object.isFrozen(rtw.source)).toBe(true);
  });

  it('kennt eine fremde ID nicht', () => {
    expect(catalogEntry('rettungsdienst.gibt-es-nicht')).toBeUndefined();
    expect(catalogEntry('toString')).toBeUndefined();
    expect(catalogEntry('__proto__')).toBeUndefined();
  });

  describe('was der Wortkatalog des Hub braucht (LLH-2650)', () => {
    it.each([
      ['rettungsdienst.rettungswagen', 'F.2.3', 'RTW'],
      ['rettungsdienst.krankentransportwagen', 'F.2.1', 'KTW'],
      ['rettungsdienst.notarzteinsatzfahrzeug', 'F.2.4', 'NEF'],
      ['rettungsdienst.notarztwagen', 'F.2.5', 'NAW'],
    ])('%s ist %s mit dem Kürzel oben links', (id, section, abbreviation) => {
      const entry = catalogEntry(id);
      expect(entry?.source).toEqual({ kind: 'dv102', section, title: abbreviation });
      expect(entry?.abbreviation).toBe(abbreviation);
      expect(entry?.spec.labels?.topLeft).toBe(abbreviation);
    });

    it('LF 10/20 sind C.2.8/C.2.9 mit „(H)LF“, ELW 1 ist ein typisches Einsatzmittel', () => {
      expect(catalogEntry('feuerwehr.loeschfahrzeug-10')?.spec.labels?.topLeft).toBe('(H)LF 10');
      expect(catalogEntry('feuerwehr.loeschfahrzeug-20')?.spec.labels?.topLeft).toBe('(H)LF 20');
      expect(catalogEntry('fuehrung.elw-1')).toMatchObject({ abbreviation: 'ELW 1', source: { kind: 'typical' } });
    });
  });

  it('der Einstieg lädt zur Laufzeit nichts außer seinen Daten (keine Schriften, kein Prüfpaket)', () => {
    const dir = new URL('./', import.meta.url);
    const files = [
      ...readdirSync(dir).filter((name) => name.endsWith('.ts')),
      ...readdirSync(new URL('./typical/', dir)).map((name) => `typical/${name}`),
    ].filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'));
    expect(files.length).toBeGreaterThan(10);
    for (const name of files) {
      const source = readFileSync(new URL(name, dir), 'utf8');
      for (const [, statement, from] of source.matchAll(/^(import(?! type)[^;]*?|export[^;]*?) from '([^']+)';/gmu)) {
        expect(from, `${name}: ${statement}`).toMatch(/^\.\.?\/(?:typical\/)?[a-z0-9-]+\.js$/u);
        expect(from, `${name}: ${statement}`).not.toMatch(/^\.\.\//u);
      }
    }
  });
});
