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

interface Loaded {
  readonly at: number;
  readonly signs: Promise<readonly CatalogSign[]>;
}

const TTL_MS = 60 * 60 * 1000;
let loaded: Loaded | null = null;

export function catalogUrl(origin: string): string {
  return `${origin.replace(/\/+$/u, '')}/api/v1/catalog.json`;
}

async function fetchCatalog(origin: string): Promise<readonly CatalogSign[]> {
  const response = await fetch(catalogUrl(origin), { headers: { accept: 'application/json' } });
  if (!response.ok) throw new Error(`Der Katalog ist gerade nicht erreichbar (HTTP ${String(response.status)}).`);
  const body = (await response.json()) as { signs?: unknown };
  if (!Array.isArray(body.signs)) throw new Error('Der Katalog hat ein unerwartetes Format.');
  return body.signs as CatalogSign[];
}

export function loadCatalog(origin: string, now: number = Date.now()): Promise<readonly CatalogSign[]> {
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

const WORD_SPLIT = /[^\p{L}\p{N}]+/u;

/**
 * Sucht nach Name, Alltagsname, Kapitel und Kennung. Jedes Wort der Suche muss irgendwo
 * vorkommen; Treffer im Namen wiegen mehr als in Alltagsnamen, die mehr als im Kapitel.
 */
export function searchCatalog(signs: readonly CatalogSign[], query: string, limit: number): CatalogSign[] {
  const terms = normalize(query).split(WORD_SPLIT).filter((term) => term !== '');
  if (terms.length === 0) return [];
  const scored: { sign: CatalogSign; score: number }[] = [];
  for (const sign of signs) {
    const title = normalize(sign.title);
    const titleWords = title.split(WORD_SPLIT);
    const synonyms = normalize(sign.synonyms.join(' '));
    const rest = normalize(`${sign.chapter} ${sign.id} ${sign.slug}`);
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
