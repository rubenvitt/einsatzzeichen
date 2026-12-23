import { TYPICAL_BETREUUNG } from './betreuung.js';
import { TYPICAL_FACHDIENSTE } from './fachdienste.js';
import { TYPICAL_FEUERWEHR } from './feuerwehr.js';
import { TYPICAL_FUEHRUNG } from './fuehrung.js';
import { TYPICAL_RETTUNGSDIENST } from './rettungsdienst.js';
import { TYPICAL_SANITAET } from './sanitaet.js';
import { TYPICAL_THW } from './thw.js';
import type { TypicalSymbol } from './types.js';
import { TYPICAL_VERSORGUNG } from './versorgung.js';

/**
 * Typische Einsatzmittel ohne Beispiel in der DV 102 (ESZ-147), je Sachgebiet eine Datei.
 * Entscheidung in `docs/decisions/2026-11-02-esz-147-typische-einsatzmittel.md`.
 */
export const TYPICAL_RECORDS: Readonly<Record<string, TypicalSymbol>> = Object.freeze({
  ...TYPICAL_SANITAET,
  ...TYPICAL_RETTUNGSDIENST,
  ...TYPICAL_BETREUUNG,
  ...TYPICAL_VERSORGUNG,
  ...TYPICAL_FUEHRUNG,
  ...TYPICAL_FACHDIENSTE,
  ...TYPICAL_FEUERWEHR,
  ...TYPICAL_THW,
});
