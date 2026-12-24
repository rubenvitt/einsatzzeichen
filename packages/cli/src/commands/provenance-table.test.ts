import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { VERBATIM_TABLE_MODULE, verbatimTableSource } from '@einsatzzeichen/conformance';
import { writeProvenanceTable } from './provenance-table.js';

const CLI_ENTRY = fileURLToPath(new URL('../index.ts', import.meta.url));
const TSX_ENTRY = fileURLToPath(
  new URL('../../../../node_modules/tsx/dist/cli.mjs', import.meta.url),
);

describe('provenance:table', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  it('schreibt das generierte core-Modul unter die angegebene Wurzel', () => {
    const root = mkdtempSync(join(tmpdir(), 'provenance-table-'));
    roots.push(root);

    const result = writeProvenanceTable({ root });

    expect(result.file).toBe(join(root, VERBATIM_TABLE_MODULE));
    // 241 bis LFH-786, dazu die 37 Anhang-C-Fixtures, C.1.4 (LFH-787), acht aus ESZ-117,
    // C.1.13/C.1.14 aus ESZ-143 und aus ESZ-136 die Leitstelle D.2.5 sowie 19 Specs mit
    // Referenzdatei (17 Personenzustände, 2 Hinweise an der Gefahr).
    // ESZ-132 ergänzt C.1.10 (Dekontaminationsgruppe Gerät).
    // ESZ-18 ergänzt C.1.5, C.1.6, C.1.9, C.1.11, C.1.12 und C.1.15.
    // ESZ-18 ergänzt außerdem C.2.1 bis C.2.3, C.2.19, C.2.21 und C.2.22 (je mit Alternative).
    expect(result.rows).toBe(324);
    expect(readFileSync(result.file, 'utf8')).toBe(verbatimTableSource());
  });

  it('bricht außerhalb der Repository-Wurzel ab und legt keinen Ordnerbaum an (ESZ-111)', () => {
    const root = mkdtempSync(join(tmpdir(), 'provenance-table-fremd-'));
    roots.push(root);

    const result = spawnSync(process.execPath, [TSX_ENTRY, CLI_ENTRY, 'provenance:table'], {
      cwd: root,
      encoding: 'utf8',
    });

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('provenance:table läuft nur in der Wurzel des Repositorys');
    expect(existsSync(join(root, 'packages'))).toBe(false);
  });
});
