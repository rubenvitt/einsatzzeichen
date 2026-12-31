/**
 * „Meine Zeichen“ (ESZ-175): gespeicherte Zeichen im Browser, ohne Konto und ohne Server.
 *
 * Ein Eintrag hält die Beschreibung in derselben Form wie der Link (`encodeSign`, Hülle v2). Was
 * alte Links liest, liest damit auch alte Einträge; gespeicherte Zeichen veralten nicht. Alles hier
 * ist rein: Speicher, Uhr und Kennung kommen von außen, damit es ohne Browser testbar bleibt.
 */

/** Schlüssel im `localStorage`. */
export const MY_SIGNS_STORAGE_KEY = 'einsatzzeichen:meine-zeichen';

/** Kennung der Sicherungsdatei, damit „Aus Datei laden“ fremde JSON-Dateien erkennt. */
export const MY_SIGNS_FILE_FORMAT = 'einsatzzeichen/meine-zeichen';

const NAME_MAX = 80;

export interface SavedSign {
  id: string;
  name: string;
  /** Die Beschreibung als Link-Parameter (`encodeSign`). */
  spec: string;
  /** ISO-Zeitpunkt der letzten Änderung. */
  savedAt: string;
}

/** Der Ausschnitt von `Storage`, den die Liste braucht. */
export interface SignStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Name ohne Ränder und Zeilenumbrüche, gekürzt; leer wird „Zeichen“. */
export function cleanName(name: string): string {
  const flat = name.replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  return flat === '' ? 'Zeichen' : flat;
}

function entryOf(value: unknown): SavedSign | null {
  if (!isRecord(value)) return null;
  const { id, name, spec, savedAt } = value;
  if (typeof id !== 'string' || id === '') return null;
  if (typeof spec !== 'string' || spec === '') return null;
  return {
    id,
    name: cleanName(typeof name === 'string' ? name : ''),
    spec,
    savedAt: typeof savedAt === 'string' ? savedAt : '',
  };
}

/** Liest die Liste. Unlesbares wird übersprungen, nie geworfen: ein kaputter Eintrag kostet nicht alle. */
export function parseSaved(raw: string | null): SavedSign[] {
  if (raw === null || raw === '') return [];
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  const list = isRecord(data) && Array.isArray(data.signs) ? data.signs : [];
  const seen = new Set<string>();
  const result: SavedSign[] = [];
  for (const item of list) {
    const entry = entryOf(item);
    if (entry === null || seen.has(entry.id)) continue;
    seen.add(entry.id);
    result.push(entry);
  }
  return result;
}

export function serializeSaved(list: readonly SavedSign[]): string {
  return JSON.stringify({ v: 1, signs: list });
}

export function readSaved(storage: SignStorage): SavedSign[] {
  return parseSaved(storage.getItem(MY_SIGNS_STORAGE_KEY));
}

/** Schreibt die Liste. Wirft, wenn der Browser den Speicher verweigert (voll, gesperrt). */
export function writeSaved(storage: SignStorage, list: readonly SavedSign[]): void {
  storage.setItem(MY_SIGNS_STORAGE_KEY, serializeSaved(list));
}

/** Ob der Browser speichern lässt. Privatfenster und gesperrte Einstellungen werfen schon beim Zugriff. */
export function storageAvailable(get: () => SignStorage): boolean {
  try {
    const storage = get();
    const probe = `${MY_SIGNS_STORAGE_KEY}:probe`;
    storage.setItem(probe, '1');
    return storage.getItem(probe) === '1';
  } catch {
    return false;
  }
}

/** Neuer Eintrag vorn: das zuletzt Gespeicherte steht zuerst. */
export function addSaved(list: readonly SavedSign[], entry: { id: string; name: string; spec: string; savedAt: string }): SavedSign[] {
  return [{ ...entry, name: cleanName(entry.name) }, ...list.filter((item) => item.id !== entry.id)];
}

/** Ersetzt die Beschreibung eines Eintrags und rückt ihn nach vorn. */
export function updateSaved(list: readonly SavedSign[], id: string, spec: string, savedAt: string): SavedSign[] {
  const found = list.find((item) => item.id === id);
  if (found === undefined) return [...list];
  return [{ ...found, spec, savedAt }, ...list.filter((item) => item.id !== id)];
}

export function renameSaved(list: readonly SavedSign[], id: string, name: string): SavedSign[] {
  return list.map((item) => (item.id === id ? { ...item, name: cleanName(name) } : item));
}

export function removeSaved(list: readonly SavedSign[], id: string): SavedSign[] {
  return list.filter((item) => item.id !== id);
}

/** Setzt einen gelöschten Eintrag an seine alte Stelle zurück („Rückgängig“). */
export function restoreSaved(list: readonly SavedSign[], entry: SavedSign, index: number): SavedSign[] {
  if (list.some((item) => item.id === entry.id)) return [...list];
  const at = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), entry, ...list.slice(at)];
}

/* --- Sicherungsdatei ---------------------------------------------------------------------- */

/** Die Sicherungsdatei: alle Einträge ohne Kennung, die vergibt der Browser beim Einlesen neu. */
export function exportSaved(list: readonly SavedSign[]): string {
  return `${JSON.stringify(
    {
      format: MY_SIGNS_FILE_FORMAT,
      v: 1,
      signs: list.map(({ name, spec, savedAt }) => ({ name, spec, savedAt })),
    },
    null,
    2,
  )}\n`;
}

export interface ImportResult {
  list: SavedSign[];
  added: number;
  /** Schon vorhanden (gleiche Beschreibung). */
  duplicates: number;
  /** Nicht lesbar: kein Zeichen oder eine Beschreibung, die der Baukasten nicht kennt. */
  invalid: number;
}

export class ImportFileError extends Error {}

/**
 * Liest eine Sicherungsdatei ein. Neue Einträge kommen hinten dazu, in der Reihenfolge der Datei.
 * `valid` prüft eine Beschreibung (im Baukasten: `decodeSign` wirft nicht).
 */
export function importSaved(
  list: readonly SavedSign[],
  text: string,
  options: { valid: (spec: string) => boolean; newId: () => string; now: string },
): ImportResult {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new ImportFileError('Die Datei ist keine Sicherung von „Meine Zeichen“.');
  }
  if (!isRecord(data) || data.format !== MY_SIGNS_FILE_FORMAT || !Array.isArray(data.signs)) {
    throw new ImportFileError('Die Datei ist keine Sicherung von „Meine Zeichen“.');
  }
  const known = new Set(list.map((item) => item.spec));
  const added: SavedSign[] = [];
  let duplicates = 0;
  let invalid = 0;
  for (const item of data.signs) {
    if (!isRecord(item) || typeof item.spec !== 'string' || item.spec === '' || !options.valid(item.spec)) {
      invalid += 1;
      continue;
    }
    if (known.has(item.spec)) {
      duplicates += 1;
      continue;
    }
    known.add(item.spec);
    added.push({
      id: options.newId(),
      name: cleanName(typeof item.name === 'string' ? item.name : ''),
      spec: item.spec,
      savedAt: typeof item.savedAt === 'string' ? item.savedAt : options.now,
    });
  }
  return { list: [...list, ...added], added: added.length, duplicates, invalid };
}

/** Ein Satz zum Ergebnis des Einlesens. */
export function importLine(result: Pick<ImportResult, 'added' | 'duplicates' | 'invalid'>): string {
  const parts = [result.added === 1 ? '1 Zeichen geladen' : `${result.added} Zeichen geladen`];
  if (result.duplicates > 0) parts.push(`${result.duplicates} schon vorhanden`);
  if (result.invalid > 0) parts.push(`${result.invalid} nicht lesbar`);
  return `${parts.join(', ')}.`;
}

/* --- Dateinamen --------------------------------------------------------------------------- */

const UMLAUTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', Ä: 'ae', Ö: 'oe', Ü: 'ue' };

/** Dateiname aus dem Namen: Kleinbuchstaben, Umlaute ausgeschrieben, sonst Bindestriche. */
export function fileBaseOf(name: string): string {
  const base = name
    .replace(/[äöüßÄÖÜ]/g, (char) => UMLAUTS[char] ?? char)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return base === '' ? 'zeichen' : base;
}

/** Eindeutige Dateinamen für die ZIP-Datei: gleiche Namen bekommen -2, -3 … */
export function uniqueFileBases(names: readonly string[]): string[] {
  const used = new Set<string>();
  return names.map((name) => {
    const base = fileBaseOf(name);
    let candidate = base;
    for (let count = 2; used.has(candidate); count += 1) candidate = `${base}-${count}`;
    used.add(candidate);
    return candidate;
  });
}
