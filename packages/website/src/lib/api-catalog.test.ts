import { decodeSignParam } from '@einsatzzeichen/core';
import { describe, expect, it } from 'vitest';

import { API_VERSION, apiCatalog, apiSignDetail, apiSignEntry, jsonResponse } from './api-catalog.js';
import { buildSnapshot } from './snapshot-build.js';

const ORIGIN = 'https://einsatzzeichen.example/';
const snapshot = buildSnapshot(new Date('2026-12-31T00:00:00Z'));

describe('Katalog als JSON (ESZ-176)', () => {
  const catalog = apiCatalog(snapshot, ORIGIN);

  it('enthält jedes Katalogzeichen genau einmal', () => {
    expect(catalog.apiVersion).toBe(API_VERSION);
    expect(catalog.count).toBe(snapshot.symbols.length);
    expect(new Set(catalog.signs.map((sign) => sign.slug)).size).toBe(catalog.count);
  });

  it('verlinkt ohne doppelten Schrägstrich auf SVG, PNG, Seite, Baukasten und JSON', () => {
    const [first] = catalog.signs;
    expect(first).toBeDefined();
    if (first === undefined) return;
    for (const link of Object.values(first.links)) {
      expect(link.startsWith('https://einsatzzeichen.example/')).toBe(true);
      expect(link.slice('https://'.length)).not.toContain('//');
    }
    expect(first.links.json).toBe(`https://einsatzzeichen.example/api/v1/signs/${first.slug}.json`);
  });

  it('gibt eine Beschreibung mit, die render.svg und der Baukasten wieder lesen', () => {
    for (const entry of catalog.signs) {
      expect(decodeSignParam(entry.signParam)).toEqual(entry.sign);
    }
  });

  it('legt beim Einzelzeichen die fertige Zeichnung dazu', () => {
    const symbol = snapshot.symbols[0];
    expect(symbol).toBeDefined();
    if (symbol === undefined) return;
    const detail = apiSignDetail(symbol, ORIGIN);
    expect(detail).toMatchObject(apiSignEntry(symbol, ORIGIN));
    expect(detail.drawing).toBe(symbol.drawing);
  });

  it('antwortet als JSON', async () => {
    const response = jsonResponse({ a: 1 });
    expect(response.headers.get('content-type')).toContain('application/json');
    expect(await response.json()).toEqual({ a: 1 });
  });
});
