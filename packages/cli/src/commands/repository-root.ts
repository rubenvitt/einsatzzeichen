import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * Wurzelprüfung für Befehle, die in den Quelltext dieses Repositorys schreiben (ESZ-111).
 *
 * `provenance:table` schreibt `packages/core/src/provenance/verbatim-table.generated.ts`,
 * `visual-proof` legt `out/lfh-421/` an — beide relativ zum aktuellen Verzeichnis. Beide Befehle
 * stecken im veröffentlichten Programm `einsatzzeichen`; außerhalb des Repositorys würden sie einen
 * fremden Ordnerbaum anlegen. Deshalb laufen sie nur in der Wurzel des Repositorys: Dort liegen
 * `pnpm-workspace.yaml` und `packages/core/package.json` mit dem Paketnamen von core.
 */
export const REPOSITORY_ROOT_MARKERS = ['pnpm-workspace.yaml', 'packages/core/package.json'] as const;

const CORE_PACKAGE_NAME = '@einsatzzeichen/core';

export class NotRepositoryRootError extends Error {
  constructor(command: string, directory: string, missing: string) {
    super(
      `${command} läuft nur in der Wurzel des Repositorys rubenvitt/einsatzzeichen ` +
        `(dort liegen ${REPOSITORY_ROOT_MARKERS.join(' und ')}). ` +
        `Im aktuellen Verzeichnis ${directory} fehlt ${missing}; es wurde nichts geschrieben.`,
    );
    this.name = 'NotRepositoryRootError';
  }
}

function readText(file: string): string | undefined {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return undefined;
  }
}

function corePackageName(source: string): unknown {
  try {
    return (JSON.parse(source) as { name?: unknown }).name;
  } catch {
    return undefined;
  }
}

/** Wirft `NotRepositoryRootError`, wenn `root` nicht die Wurzel des Repositorys ist. */
export function assertRepositoryRoot(command: string, root: string = process.cwd()): void {
  const directory = resolve(root);
  if (readText(join(directory, 'pnpm-workspace.yaml')) === undefined) {
    throw new NotRepositoryRootError(command, directory, 'pnpm-workspace.yaml');
  }
  const corePackage = readText(join(directory, 'packages/core/package.json'));
  if (corePackage === undefined) {
    throw new NotRepositoryRootError(command, directory, 'packages/core/package.json');
  }
  if (corePackageName(corePackage) !== CORE_PACKAGE_NAME) {
    throw new NotRepositoryRootError(
      command,
      directory,
      `ein packages/core/package.json mit dem Namen ${CORE_PACKAGE_NAME}`,
    );
  }
}
