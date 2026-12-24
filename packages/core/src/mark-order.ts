import type { BodyMarkId, CapabilityId, SymbolSpec } from '@einsatzzeichen/schema';
import { BLOCK_ENTRIES } from './blocks/register.js';

/**
 * Feste Reihenfolge der Körpermarken und Fähigkeiten (ESZ-103, Entscheidung des Eigentümers vom
 * 29.09.2026, `docs/decisions/2026-09-29-lfh-561-zugaengliche-api.md` §5 Punkt 3).
 *
 * `compose()` zeichnet `bodyMarks` und `capabilities` nicht in Listenreihenfolge, sondern in der
 * Reihenfolge des Bausteinregisters (`BLOCK_ENTRIES`): erst die Fähigkeiten (`capability/…`), dann
 * die technischen Körpermarken (`body-mark/…`), je Kategorie in Registerreihenfolge. Damit ist die
 * Reihenfolge in der Spec bedeutungslos, und zwei Specs mit gleichem `specKey` zeichnen
 * byte-gleich, Kindreihenfolge und `<desc>` eingeschlossen.
 *
 * Eine Kennung, die das Register nicht kennt, steht hinter allen bekannten, untereinander in
 * Listenreihenfolge. `compose()` lässt sie gar nicht erst durch (`validateSpec`), die Regel hält
 * die Funktion aber auch für Aufrufe ohne Prüfung total.
 */
const REGISTER_RANK: ReadonlyMap<string, number> = new Map(
  BLOCK_ENTRIES.flatMap((entry, index) =>
    entry.category === 'capability' || entry.category === 'body-mark'
      ? [[entry.valueId, index] as const]
      : [],
  ),
);

function rank(id: string): number {
  return REGISTER_RANK.get(id) ?? Number.POSITIVE_INFINITY;
}

/** Die Marken in Registerreihenfolge; stabil, Dubletten bleiben stehen. */
export function inRegisterOrder<T extends BodyMarkId | CapabilityId>(ids: readonly T[]): T[] {
  return ids
    .map((id, position) => ({ id, position, rank: rank(id) }))
    .sort((a, b) => (a.rank === b.rank ? a.position - b.position : a.rank < b.rank ? -1 : 1))
    .map(({ id }) => id);
}

function sameOrder(a: readonly string[], b: readonly string[]): boolean {
  return a.every((id, index) => id === b[index]);
}

/**
 * Die Spec mit `bodyMarks` und `capabilities` in Registerreihenfolge. Stehen beide schon so da,
 * kommt dasselbe Objekt zurück.
 */
export function withRegisterMarkOrder(spec: SymbolSpec): SymbolSpec {
  const bodyMarks = spec.bodyMarks === undefined ? undefined : inRegisterOrder(spec.bodyMarks);
  const capabilities = spec.capabilities === undefined ? undefined : inRegisterOrder(spec.capabilities);
  const marksKept = bodyMarks === undefined || sameOrder(bodyMarks, spec.bodyMarks ?? []);
  const capabilitiesKept = capabilities === undefined || sameOrder(capabilities, spec.capabilities ?? []);
  if (marksKept && capabilitiesKept) return spec;
  return {
    ...spec,
    ...(marksKept ? {} : { bodyMarks }),
    ...(capabilitiesKept ? {} : { capabilities }),
  };
}
