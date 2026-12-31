import { SIGN_FORMAT_VERSION, encodeSignParam, fromExact } from '@einsatzzeichen/core';
import type { Drawing } from '@einsatzzeichen/schema';
import type { CatalogSnapshot, SymbolKind, SymbolSummary } from './snapshot.js';

/**
 * Die statische Web-API (ESZ-176): der Katalog als JSON-Dateien unter `/api/v1/`. Reine Dateien
 * aus dem Build, ohne Funktion dahinter, also ohne Tageskontingent und ohne Betrieb.
 *
 * Englische Feldnamen und Routen, wie bei allem Technischen; die Inhalte (Titel, Kapitel,
 * Fundstelle) bleiben deutsch wie die Vorlage. Die Versionsstufe `v1` im Pfad erlaubt später eine
 * zweite Fassung, ohne bestehende Anbindungen zu brechen.
 */
export const API_VERSION = 'v1';

export interface ApiSignEntry {
  /** Kürzel, auch im Pfad von SVG, PNG und Zeichenseite. */
  readonly slug: string;
  /** Kennung im Katalog, z. B. `base.formation`. */
  readonly id: string;
  readonly title: string;
  /** Woher das Zeichen kommt (`catalog-entry`, `composition-recipe`, `derived-place`, `typical`, `freestanding`). */
  readonly origin: SymbolKind;
  readonly chapter: string;
  /** Fundstelle in der Vorlage, z. B. `bbk-babz-2025:1.1`, wenn es eine gibt. */
  readonly sourceId?: string;
  readonly synonyms: readonly string[];
  /** Die Beschreibung des Zeichens, wie der Baukasten und `draw()` sie nehmen. */
  readonly sign: unknown;
  /** Dieselbe Beschreibung kodiert, für `render.svg?sign=` und den Baukasten-Link. */
  readonly signParam: string;
  readonly review: { readonly technical: string; readonly domain: string };
  readonly links: {
    readonly svg: string;
    readonly png: string;
    readonly page: string;
    readonly builder: string;
    readonly json: string;
  };
}

export interface ApiSignDetail extends ApiSignEntry {
  /** Die fertige Zeichnung (Grundformen in mm), wie `renderSvg` sie nimmt. */
  readonly drawing: Drawing;
}

export interface ApiCatalog {
  readonly apiVersion: typeof API_VERSION;
  /** Version des Beschreibungsformats (`SIGN_FORMAT_VERSION` aus `core`). */
  readonly signFormatVersion: number;
  readonly baseline: string;
  readonly generatedAt: string;
  readonly count: number;
  readonly signs: readonly ApiSignEntry[];
}

/** Ein Katalogzeichen als API-Eintrag; `origin` ist die Adresse der Website, ohne Schrägstrich am Ende. */
export function apiSignEntry(symbol: SymbolSummary, origin: string): ApiSignEntry {
  const sign = fromExact(symbol.spec);
  const signParam = encodeSignParam(sign);
  const base = origin.replace(/\/+$/u, '');
  return {
    slug: symbol.slug,
    id: symbol.id,
    title: symbol.title,
    origin: symbol.kind,
    chapter: symbol.chapter,
    ...(symbol.sourceId === undefined ? {} : { sourceId: symbol.sourceId }),
    synonyms: symbol.synonyms,
    sign,
    signParam,
    review: { technical: symbol.review.technical.status, domain: symbol.review.domain.status },
    links: {
      svg: `${base}/zeichen/${symbol.slug}.svg`,
      png: `${base}/zeichen/${symbol.slug}.png`,
      page: `${base}/zeichen/${symbol.slug}/`,
      builder: `${base}/builder/?spec=${encodeURIComponent(signParam)}`,
      json: `${base}/api/${API_VERSION}/signs/${symbol.slug}.json`,
    },
  };
}

export function apiSignDetail(symbol: SymbolSummary, origin: string): ApiSignDetail {
  return { ...apiSignEntry(symbol, origin), drawing: symbol.drawing };
}

export function apiCatalog(snapshot: CatalogSnapshot, origin: string): ApiCatalog {
  const signs = snapshot.symbols.map((symbol) => apiSignEntry(symbol, origin));
  return {
    apiVersion: API_VERSION,
    signFormatVersion: SIGN_FORMAT_VERSION,
    baseline: snapshot.baseline,
    generatedAt: snapshot.generatedAt,
    count: signs.length,
    signs,
  };
}

/**
 * JSON-Antwort einer statischen Route. Die Website baut statisch, Kopfzeilen einer Route gehen
 * deshalb nicht mit aus; CORS für `/api/*` setzt `public/_headers` auf Cloudflare Pages.
 */
export function jsonResponse(value: unknown): Response {
  return new Response(`${JSON.stringify(value)}\n`, {
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}
