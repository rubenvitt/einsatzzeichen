import { describe, expect, it } from 'vitest';
import { renderSvg } from '@einsatzzeichen/core';
import {
  decodeSpecParam,
  encodeSpecParam,
  parseSpec,
  serializeSpec,
} from '@einsatzzeichen/core/exact';
import type { SymbolSpec } from '@einsatzzeichen/schema';
import { RECIPES, composeFromCatalog } from './recipes.js';

/**
 * Rundreise der kanonischen Serialisierung (LFH-577) über den ganzen Rezeptbestand. Hier und nicht
 * in `core`, weil die Rezepte im Prüfpaket liegen. Maßstab ist das gerenderte SVG, nicht die
 * Objektgleichheit: `decode(encode(x))` muss **byte-gleich** zeichnen wie `x`.
 */

const recipeEntries: [string, { title: string; spec: SymbolSpec }][] = Object.entries(RECIPES);

function svg(spec: SymbolSpec, title: string): string {
  return renderSvg(composeFromCatalog(spec, title), { size: 64 });
}

/** Baut jedes Objekt mit umgekehrter Schlüsselreihenfolge nach; Listen bleiben, wie sie sind. */
function reverseKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseKeys);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.keys(value)
      .reverse()
      .map((key) => [key, reverseKeys((value as Record<string, unknown>)[key])]),
  );
}

/** So schrieb der Baukasten seine Links bis LFH-577 (`encodeSpec` in `builder-state.ts`). */
function legacyBuilderParam(spec: SymbolSpec): string {
  const bytes = new TextEncoder().encode(JSON.stringify(spec));
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

describe('kanonische Serialisierung über den Rezeptbestand', () => {
  it('deckt alle 305 Rezepte ab, jedes mit eigener Serialisierung', () => {
    // 242 bis LFH-786, dazu die 37 Anhang-C-Fixtures; ihre Fassungskennungen (`bodyMarkRenditions`)
    // laufen durch dieselbe Rundreise. LFH-787 ergänzt C.1.4, ESZ-117 die acht aus Kapitel 5.1,
    // ESZ-143 C.1.13 und C.1.14.
    // ESZ-132 ergänzt C.1.10 (Dekontaminationsgruppe Gerät).
    // ESZ-18 ergänzt C.1.5, C.1.6, C.1.9, C.1.11, C.1.12 und C.1.15.
    // ESZ-18 ergänzt außerdem C.2.1 bis C.2.3, C.2.19, C.2.21 und C.2.22 (je mit Alternative).
    expect(recipeEntries).toHaveLength(305);
    expect(new Set(recipeEntries.map(([, recipe]) => serializeSpec(recipe.spec))).size).toBe(305);
  });

  it.each(recipeEntries)('%s: JSON-Rundreise liest dieselbe Spec und zeichnet byte-gleich', (_id, recipe) => {
    const text = serializeSpec(recipe.spec);
    const decoded = parseSpec(text);
    expect(decoded).toEqual(recipe.spec);
    expect(serializeSpec(decoded)).toBe(text);
    expect(svg(decoded, recipe.title)).toBe(svg(recipe.spec, recipe.title));
  });

  it.each(recipeEntries)('%s: URL-Rundreise zeichnet byte-gleich, auch aus alten Baukasten-Links', (_id, recipe) => {
    const expected = svg(recipe.spec, recipe.title);
    expect(svg(decodeSpecParam(encodeSpecParam(recipe.spec)), recipe.title)).toBe(expected);
    expect(svg(decodeSpecParam(legacyBuilderParam(recipe.spec)), recipe.title)).toBe(expected);
  });

  it.each(recipeEntries)('%s: die Schlüsselreihenfolge ändert die Serialisierung nicht', (_id, recipe) => {
    expect(serializeSpec(reverseKeys(recipe.spec) as SymbolSpec)).toBe(serializeSpec(recipe.spec));
  });
});

describe('Reihenfolge der Körpermarken', () => {
  /*
   * Befund aus LFH-577, Schritt 0: `compose` zeichnete die Körpermarken in Listenreihenfolge und
   * beschrieb sie so im `<desc>`. Seit ESZ-103 (Entscheidung des Eigentümers vom 29.09.2026,
   * `docs/decisions/2026-09-29-lfh-561-zugaengliche-api.md` §5 Punkt 3) ordnet `compose` sie nach
   * dem Bausteinregister: die Reihenfolge ist bedeutungslos, `specKey` stimmt auch für das Bild.
   * Die kanonische Form behält die Liste, wie der Autor sie schrieb; sortieren müsste sie nicht
   * mehr, um gleich zu zeichnen.
   */
  const multiMark = recipeEntries.filter(([, recipe]) => (recipe.spec.bodyMarks?.length ?? 0) >= 2);

  it('betrifft 29 Rezepte mit mindestens zwei Körpermarken', () => {
    // 28 bis LFH-786; dazu C.2.31 (Löschdrohne: Brandbekämpfung und Drohnenwinkel).
    expect(multiMark.map(([id]) => id)).toHaveLength(29);
  });

  it.each(multiMark)('%s: umgekehrte Reihenfolge zeichnet byte-gleich und bleibt in der Serialisierung stehen', (_id, recipe) => {
    const reversed: SymbolSpec = { ...recipe.spec, bodyMarks: [...recipe.spec.bodyMarks!].reverse() };
    expect(svg(reversed, recipe.title)).toBe(svg(recipe.spec, recipe.title));
    expect(parseSpec(serializeSpec(reversed)).bodyMarks).toEqual(reversed.bodyMarks);
  });
});
