import type {
  BodyMarkRenditionId,
  BodySign,
  CapabilityId,
} from '@einsatzzeichen/schema';
import { bodyMarkRenditionsAnywhere } from '../derive/body-marks.js';
import { check } from './check.js';
import type { Choice } from './choices.js';
import { resolveBody } from './resolve.js';

/**
 * Deutsche Namen der Zweitfassungen einer Fachaufgabe (`exact.bodyMarkRenditions`, LFH-786).
 * Sie sagen, wie die Fassung von der Grundfassung abweicht, ohne Millimeter; die Kennungen selbst
 * sind geometrisch benannt und gehören in keine Auswahlliste (ESZ-113).
 */
export const BODY_MARK_RENDITION_LABELS: Readonly<Record<BodyMarkRenditionId, string>> = Object.freeze({
  'shifted-right-6.5mm': 'Nach rechts gerückt',
  'shifted-right-6.5mm-ladder-raised-1mm': 'Nach rechts gerückt, Leiter höher',
  'shifted-left-1mm': 'Leicht nach links',
  'shifted-left-7mm-jib-5mm': 'Nach links gerückt, Ausleger länger',
  'shifted-left-4mm': 'Nach links gerückt',
  'centered-large-tongs': 'Mittig und größer',
  'raised-wave-3mm-arrow-3mm': 'Angehoben',
  'tongs-only': 'Nur die Zange',
  'raised-small-tongs': 'Kleiner und angehoben',
});

/**
 * Die Zweitfassungen einer gewählten Fachaufgabe, mit Namen und Befund (ESZ-113). Die
 * Grundfassung steht nicht in der Liste; sie gilt, solange keine Fassung gewählt ist.
 *
 * Leer, wenn die Fachaufgabe nicht in `tasks` steht, wenn sie nirgends eine Zweitfassung hat oder
 * wenn `resolve` sie in die Box stellt: Fassungen gibt es nur für die randbündige Körpermarke,
 * und eine Wahl soll die Fachaufgabe nicht aus der Box an den Rand holen.
 *
 * Vermessen sind die Zweitfassungen am Landfahrzeug (C.2) und an der Formation (C.1.11, C.1.12,
 * ESZ-18); an anderen Körperformen überträgt die Bibliothek sie und meldet `derived`. Gesetzt ist der Wert aus `exact.bodyMarkRenditions`.
 */
export function renditionChoices(sign: BodySign, task: CapabilityId): Choice[] {
  if (!(sign.tasks ?? []).includes(task)) return [];
  const available = bodyMarkRenditionsAnywhere(task);
  if (available.length === 0) return [];
  const base = withRendition(sign, task, undefined);
  if (!(resolveBody(base).spec.bodyMarks ?? []).includes(task)) return [];
  const current = sign.exact?.bodyMarkRenditions?.[task];
  return available.map((rendition) => {
    const result = check(withRendition(sign, task, rendition));
    return {
      value: rendition,
      label: BODY_MARK_RENDITION_LABELS[rendition],
      selected: rendition === current,
      ...(result.ok
        ? { status: result.fidelity }
        : { status: 'blocked' as const, why: result.issues[0]?.message ?? 'Nicht zeichenbar.' }),
    };
  });
}

function withRendition(sign: BodySign, task: CapabilityId, rendition: BodyMarkRenditionId | undefined): BodySign {
  const renditions: Record<string, unknown> = { ...(sign.exact?.bodyMarkRenditions ?? {}) };
  if (rendition === undefined) delete renditions[task];
  else renditions[task] = rendition;
  const exact: Record<string, unknown> = { ...(sign.exact ?? {}) };
  if (Object.keys(renditions).length === 0) delete exact.bodyMarkRenditions;
  else exact.bodyMarkRenditions = renditions;
  const next: Record<string, unknown> = { ...sign };
  if (Object.keys(exact).length === 0) delete next.exact;
  else next.exact = exact;
  return next as unknown as BodySign;
}
