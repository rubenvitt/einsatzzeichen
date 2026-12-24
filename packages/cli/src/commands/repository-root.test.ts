import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { NotRepositoryRootError, assertRepositoryRoot } from './repository-root.js';

const REPOSITORY_ROOT = fileURLToPath(new URL('../../../../', import.meta.url));

describe('assertRepositoryRoot (ESZ-111)', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  function directory(): string {
    const root = mkdtempSync(join(tmpdir(), 'repository-root-'));
    roots.push(root);
    return root;
  }

  function writeCorePackage(root: string, source: string): void {
    mkdirSync(join(root, 'packages', 'core'), { recursive: true });
    writeFileSync(join(root, 'packages', 'core', 'package.json'), source, 'utf8');
  }

  it('lässt die Wurzel dieses Repositorys durch', () => {
    expect(() => assertRepositoryRoot('provenance:table', REPOSITORY_ROOT)).not.toThrow();
  });

  it('weist ein fremdes Verzeichnis ohne pnpm-workspace.yaml ab', () => {
    const root = directory();
    writeCorePackage(root, JSON.stringify({ name: '@einsatzzeichen/core' }));

    expect(() => assertRepositoryRoot('provenance:table', root)).toThrow(NotRepositoryRootError);
    expect(() => assertRepositoryRoot('provenance:table', root)).toThrow(
      `provenance:table läuft nur in der Wurzel des Repositorys rubenvitt/einsatzzeichen ` +
        `(dort liegen pnpm-workspace.yaml und packages/core/package.json). ` +
        `Im aktuellen Verzeichnis ${root} fehlt pnpm-workspace.yaml; es wurde nichts geschrieben.`,
    );
  });

  it('weist einen Workspace ohne packages/core/package.json ab', () => {
    const root = directory();
    writeFileSync(join(root, 'pnpm-workspace.yaml'), 'packages: []\n', 'utf8');

    expect(() => assertRepositoryRoot('visual-proof', root)).toThrow(
      'fehlt packages/core/package.json',
    );
  });

  it.each([
    ['fremdem Paketnamen', JSON.stringify({ name: '@fremd/core' })],
    ['unlesbarem JSON', '{ name: '],
  ])('weist einen Workspace mit %s in packages/core ab', (_label, source) => {
    const root = directory();
    writeFileSync(join(root, 'pnpm-workspace.yaml'), 'packages: []\n', 'utf8');
    writeCorePackage(root, source);

    expect(() => assertRepositoryRoot('visual-proof', root)).toThrow(
      'mit dem Namen @einsatzzeichen/core',
    );
  });
});
