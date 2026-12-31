import { describe, expect, it } from 'vitest';
import {
  addSaved,
  cleanName,
  exportSaved,
  fileBaseOf,
  ImportFileError,
  importLine,
  importSaved,
  MY_SIGNS_STORAGE_KEY,
  parseSaved,
  readSaved,
  removeSaved,
  renameSaved,
  restoreSaved,
  serializeSaved,
  storageAvailable,
  uniqueFileBases,
  updateSaved,
  writeSaved,
  type SavedSign,
  type SignStorage,
} from './my-signs';

function memoryStorage(): SignStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

const A: SavedSign = { id: 'a', name: 'LF 20', spec: 'spec-a', savedAt: '2026-12-31T10:00:00.000Z' };
const B: SavedSign = { id: 'b', name: 'RTW', spec: 'spec-b', savedAt: '2026-12-31T11:00:00.000Z' };

describe('Meine Zeichen: Liste (ESZ-175)', () => {
  it('schreibt und liest die Liste über denselben Schlüssel', () => {
    const storage = memoryStorage();
    writeSaved(storage, [A, B]);
    expect(storage.data.has(MY_SIGNS_STORAGE_KEY)).toBe(true);
    expect(readSaved(storage)).toEqual([A, B]);
  });

  it('überspringt Unlesbares, statt alles zu verlieren', () => {
    expect(parseSaved(null)).toEqual([]);
    expect(parseSaved('kein json')).toEqual([]);
    expect(parseSaved(JSON.stringify({ v: 1, signs: [A, { id: 'x' }, 7, { ...A }, B] }))).toEqual([A, B]);
  });

  it('säubert Namen', () => {
    expect(cleanName('  LF\n 20 ')).toBe('LF 20');
    expect(cleanName('   ')).toBe('Zeichen');
    expect(cleanName('x'.repeat(200))).toHaveLength(80);
  });

  it('stellt Neues und Geändertes nach vorn', () => {
    const list = addSaved([A], { ...B, name: ' RTW ' });
    expect(list.map((item) => item.id)).toEqual(['b', 'a']);
    expect(list[0]?.name).toBe('RTW');
    const updated = updateSaved(list, 'a', 'spec-a2', '2026-12-31T12:00:00.000Z');
    expect(updated.map((item) => item.id)).toEqual(['a', 'b']);
    expect(updated[0]).toMatchObject({ spec: 'spec-a2', savedAt: '2026-12-31T12:00:00.000Z', name: 'LF 20' });
  });

  it('benennt um, löscht und holt Gelöschtes an seine Stelle zurück', () => {
    const renamed = renameSaved([A, B], 'b', 'Rettungswagen');
    expect(renamed[1]?.name).toBe('Rettungswagen');
    const removed = removeSaved(renamed, 'a');
    expect(removed.map((item) => item.id)).toEqual(['b']);
    expect(restoreSaved(removed, A, 0).map((item) => item.id)).toEqual(['a', 'b']);
    expect(restoreSaved([A, B], A, 1)).toEqual([A, B]);
  });

  it('meldet einen gesperrten Speicher', () => {
    expect(storageAvailable(() => memoryStorage())).toBe(true);
    expect(
      storageAvailable(() => {
        throw new Error('SecurityError');
      }),
    ).toBe(false);
    const full: SignStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(storageAvailable(() => full)).toBe(false);
  });

  it('serialisiert mit Version', () => {
    expect(JSON.parse(serializeSaved([A]))).toEqual({ v: 1, signs: [A] });
  });
});

describe('Meine Zeichen: Sicherungsdatei (ESZ-175)', () => {
  let counter = 0;
  const options = {
    valid: (spec: string) => spec.startsWith('spec-'),
    newId: () => `neu-${++counter}`,
    now: '2027-01-01T00:00:00.000Z',
  };

  it('nimmt eine eigene Sicherung wieder auf und überspringt Doppelte', () => {
    counter = 0;
    const file = exportSaved([A, B]);
    expect(JSON.parse(file).signs[0]).toEqual({ name: 'LF 20', spec: 'spec-a', savedAt: A.savedAt });
    const result = importSaved([A], file, options);
    expect(result.added).toBe(1);
    expect(result.duplicates).toBe(1);
    expect(result.list.map((item) => item.name)).toEqual(['LF 20', 'RTW']);
    expect(result.list[1]?.id).toBe('neu-1');
  });

  it('zählt unlesbare Einträge und lehnt fremde Dateien ab', () => {
    const file = JSON.stringify({ format: 'einsatzzeichen/meine-zeichen', v: 1, signs: [{ spec: 'kaputt' }, { name: 'x' }, { spec: 'spec-c' }] });
    const result = importSaved([], file, options);
    expect(result).toMatchObject({ added: 1, duplicates: 0, invalid: 2 });
    expect(result.list[0]?.name).toBe('Zeichen');
    expect(() => importSaved([], '{"signs":[]}', options)).toThrow(ImportFileError);
    expect(() => importSaved([], 'kein json', options)).toThrow(ImportFileError);
  });

  it('sagt in einem Satz, was passiert ist', () => {
    expect(importLine({ added: 1, duplicates: 0, invalid: 0 })).toBe('1 Zeichen geladen.');
    expect(importLine({ added: 3, duplicates: 2, invalid: 1 })).toBe('3 Zeichen geladen, 2 schon vorhanden, 1 nicht lesbar.');
  });
});

describe('Meine Zeichen: Dateinamen (ESZ-175)', () => {
  it('macht aus Namen Dateinamen', () => {
    expect(fileBaseOf('LF 20')).toBe('lf-20');
    expect(fileBaseOf('Löschzug Süd / Straße')).toBe('loeschzug-sued-strasse');
    expect(fileBaseOf('***')).toBe('zeichen');
  });

  it('vergibt jeden Dateinamen nur einmal', () => {
    expect(uniqueFileBases(['RTW', 'RTW', 'rtw-2', 'LF 20'])).toEqual(['rtw', 'rtw-2', 'rtw-2-2', 'lf-20']);
  });
});
