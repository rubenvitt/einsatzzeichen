import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as ts from '@typescript/typescript6';
import { describe, expect, it } from 'vitest';
import { CORE_7_MOVES, CORE_8_REMOVED, type Core7Subpath } from './core-7-map.js';

/*
 * ESZ-151: Die Tabelle des Codemods muss stimmen, sonst schreibt er Importe auf einen Subpfad, der
 * den Namen nicht hat. Geprüft mit dem Typprüfer, damit Typen mitzählen (zur Laufzeit gäbe es nur
 * die Werte).
 */
const CORE_SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../../../core/src');
const ENTRIES: Readonly<Record<Core7Subpath, string>> = {
  '': 'index.ts',
  exact: 'exact.ts',
  blocks: 'blocks/index.ts',
  sketch: 'sketch/index.ts',
  gates: 'gates.ts',
};

function exportedNames(): Map<Core7Subpath, Set<string>> {
  const files = Object.values(ENTRIES).map((file) => join(CORE_SRC, file));
  const program = ts.createProgram(files, {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    target: ts.ScriptTarget.ES2022,
    resolveJsonModule: true,
    noEmit: true,
    paths: { '@einsatzzeichen/schema': [resolve(CORE_SRC, '../../schema/src/index.ts')] },
  });
  const checker = program.getTypeChecker();
  const result = new Map<Core7Subpath, Set<string>>();
  for (const [subpath, file] of Object.entries(ENTRIES) as [Core7Subpath, string][]) {
    const source = program.getSourceFile(join(CORE_SRC, file))!;
    const symbol = checker.getSymbolAtLocation(source)!;
    result.set(subpath, new Set(checker.getExportsOfModule(symbol).map((entry) => entry.name)));
  }
  return result;
}

describe('Tabelle des Codemods für 7.0 (ESZ-151)', () => {
  const names = exportedNames();

  it('jeder Name steht an seinem Ziel', () => {
    const missing = Object.entries(CORE_7_MOVES)
      .filter(([name]) => !Object.hasOwn(CORE_8_REMOVED, name))
      .filter(([name, subpath]) => !names.get(subpath)!.has(name))
      .map(([name, subpath]) => `${name} → ${subpath || 'Wurzel'}`);
    expect(missing).toEqual([]);
  });

  it('nennt die 412 Namen der 6.x-Wurzel, 61 davon bleiben', () => {
    const moves = Object.values(CORE_7_MOVES);
    expect(moves).toHaveLength(412);
    expect(moves.filter((subpath) => subpath === '')).toHaveLength(61);
  });

  it('was an der Wurzel bleibt, steht auch dort; was zieht, steht dort nicht mehr', () => {
    const root = names.get('')!;
    for (const [name, subpath] of Object.entries(CORE_7_MOVES)) {
      expect(root.has(name), name).toBe(subpath === '');
    }
  });

  // Namen, die nach 7.0 an die Wurzel gekommen sind. Für den Codemod zählen sie nicht: 6.x kannte
  // sie nicht, es gibt keinen Import umzuschreiben.
  const ADDED_AFTER_7_0 = [
    // ESZ-156 (7.2): Alltagsnamen und Suchwörter
    'KIND_COMMON_NAMES',
    'STATE_COMMON_NAMES',
    'TASK_COMMON_NAMES',
    'commonName',
    'CommonName',
    'CommonNameField',
    'Naming',
    // ESZ-113 (7.4): Fassungen der Fachaufgaben
    'BODY_MARK_RENDITION_LABELS',
    'renditionChoices',
    // ESZ-106 (7.5): Grundfläche als Kartenanker
    'anchorOf',
    'baseAreaOf',
    'DrawingArea',
    // ESZ-174: Stärke als Zahlenreihe
    'PERSONNEL_COUNT_LABELS',
    'PERSONNEL_MAX',
    'personnelRun',
    'personnelSum',
    'personnelSumMismatch',
    'personnelTotal',
    'PersonnelRun',
    'PersonnelStrength',
  ];

  it('die neue Wurzel hat nur einen Namen, den 6.x nicht an der Wurzel hatte: den Typ Drawing', () => {
    expect(
      [...names.get('')!].filter((name) => !Object.hasOwn(CORE_7_MOVES, name) && !ADDED_AFTER_7_0.includes(name)),
    ).toEqual(['Drawing']);
  });
});
