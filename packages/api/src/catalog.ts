/**
 * Der Katalog für den MCP-Server (ESZ-176): dieselbe Datei, die die Website offen ausliefert
 * (`/api/v1/catalog.json`). Der Worker bringt keine eigene Kopie mit, damit MCP und Website nie
 * zwei Stände zeigen. Er holt die Datei einmal je Instanz und hält sie eine Stunde im Speicher.
 */

export interface CatalogSign {
  readonly slug: string;
  readonly id: string;
  readonly title: string;
  readonly origin: string;
  readonly chapter: string;
  readonly sourceId?: string;
  readonly synonyms: readonly string[];
  readonly sign: unknown;
  readonly signParam: string;
  readonly links: { readonly svg: string; readonly png: string; readonly page: string; readonly builder: string };
}

/** Ein Zeichen mit seinen Suchtexten, einmal je geladenem Katalog normalisiert statt bei jeder Suche. */
export interface IndexedSign extends CatalogSign {
  readonly search: {
    readonly title: string;
    readonly titleWords: readonly string[];
    readonly synonyms: string;
    readonly rest: string;
  };
}

interface Loaded {
  readonly at: number;
  readonly signs: Promise<readonly IndexedSign[]>;
}

const TTL_MS = 60 * 60 * 1000;
const WORD_SPLIT = /[^\p{L}\p{N}]+/u;
let loaded: Loaded | null = null;

export function catalogUrl(origin: string): string {
  // Schrägstriche am Ende ohne regulären Ausdruck abschneiden: /\/+$/ ist bei vielen „/“ quadratisch (CodeQL).
  let end = origin.length;
  while (end > 0 && origin.charCodeAt(end - 1) === 47) end -= 1;
  return `${origin.slice(0, end)}/api/v1/catalog.json`;
}

function indexed(sign: CatalogSign): IndexedSign {
  const title = normalize(sign.title);
  return {
    ...sign,
    search: {
      title,
      titleWords: title.split(WORD_SPLIT),
      synonyms: normalize(sign.synonyms.join(' ')),
      rest: normalize(`${sign.chapter} ${sign.id} ${sign.slug}`),
    },
  };
}

async function fetchCatalog(origin: string): Promise<readonly IndexedSign[]> {
  const response = await fetch(catalogUrl(origin), { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Der Katalog ist gerade nicht erreichbar (HTTP ${String(response.status)}).`);
  const body = (await response.json()) as { signs?: unknown };
  if (!Array.isArray(body.signs)) throw new Error('Der Katalog hat ein unerwartetes Format.');
  return (body.signs as CatalogSign[]).map(indexed);
}

export function loadCatalog(origin: string, now: number = Date.now()): Promise<readonly IndexedSign[]> {
  if (loaded === null || now - loaded.at > TTL_MS) {
    const signs = fetchCatalog(origin);
    loaded = { at: now, signs };
    // Ein Fehlschlag soll nicht eine Stunde lang hängen bleiben.
    signs.catch(() => {
      if (loaded?.signs === signs) loaded = null;
    });
  }
  return loaded.signs;
}

/** Nur für Tests: vergisst den geladenen Katalog. */
export function forgetCatalog(): void {
  loaded = null;
}

/** Kleinschreibung ohne Akzente, ß als ss: „Großschadenslage“ findet auch „grossschaden“. */
export function normalize(text: string): string {
  return text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/ß/gu, 'ss');
}

/**
 * Sucht nach Name, Alltagsname, Kapitel und Kennung. Jedes Wort der Suche muss irgendwo
 * vorkommen; Treffer im Namen wiegen mehr als in Alltagsnamen, die mehr als im Kapitel.
 */
export function searchCatalog(signs: readonly IndexedSign[], query: string, limit: number): IndexedSign[] {
  const terms = normalize(query).split(WORD_SPLIT).filter((term) => term !== '');
  if (terms.length === 0) return [];
  const scored: { sign: IndexedSign; score: number }[] = [];
  for (const sign of signs) {
    const { title, titleWords, synonyms, rest } = sign.search;
    let score = 0;
    let all = true;
    for (const term of terms) {
      if (titleWords.some((word) => word.startsWith(term))) score += 4;
      else if (title.includes(term)) score += 3;
      else if (synonyms.includes(term)) score += 2;
      else if (rest.includes(term)) score += 1;
      else {
        all = false;
        break;
      }
    }
    if (all) scored.push({ sign, score });
  }
  scored.sort((a, b) => b.score - a.score || a.sign.title.length - b.sign.title.length || a.sign.slug.localeCompare(b.sign.slug));
  return scored.slice(0, limit).map((entry) => entry.sign);
}
