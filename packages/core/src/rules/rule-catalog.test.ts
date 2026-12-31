import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { FREESTANDING_RULE_IDS } from '../freestanding-rules.js';
import { VALIDATION_RULE_IDS } from '../validation-rules.js';
import {
  COMPOSITION_RULE_CATALOG,
  FREESTANDING_RULE_CATALOG,
  RULE_CATALOG,
  RULE_DIMENSIONS,
  RULE_DIMENSION_GAPS,
  ruleCatalogEntry,
} from './rule-catalog.js';

const here = dirname(fileURLToPath(import.meta.url));

function source(relativePath: string): string {
  return readFileSync(join(here, relativePath), 'utf8');
}

describe('RULE_CATALOG gegen VALIDATION_RULE_IDS', () => {
  /**
   * Beide Richtungen einzeln und benannt, wie `validation-rules.test.ts` es tut: eine gemeinsame
   * Zusicherung sagte im Fehlerfall nur „die Listen sind verschieden" und nicht, in welche
   * Richtung. Das ist der Grund, warum der Katalog überhaupt neben der Liste stehen darf — er ist
   * eine dritte, gegengeprüfte Sicht und keine Wiederholung.
   */
  const listed = new Set(VALIDATION_RULE_IDS);
  const cataloged = new Set(RULE_CATALOG.map((rule) => rule.id));

  it('führt keine Kennung, die VALIDATION_RULE_IDS nicht kennt', () => {
    expect([...cataloged].filter((id) => !listed.has(id)).sort()).toEqual([]);
  });

  it('lässt keine Kennung aus VALIDATION_RULE_IDS aus', () => {
    expect([...listed].filter((id) => !cataloged.has(id)).sort()).toEqual([]);
  });

  it('ist alphabetisch sortiert und frei von Dubletten', () => {
    expect(RULE_CATALOG.map((rule) => rule.id)).toEqual([...cataloged].sort());
    expect(RULE_CATALOG).toHaveLength(cataloged.size);
  });
});

describe('RULE_CATALOG: Vollständigkeit je Eintrag', () => {
  it('trägt zu jeder Regel eine Einordnung, eine Dimension und die Prüfphase', () => {
    for (const rule of RULE_CATALOG) {
      expect(['systematik', 'engine'], rule.id).toContain(rule.kind);
      expect(RULE_DIMENSIONS, rule.id).toContain(rule.dimension);
      expect(rule.phase, rule.id).toBe('spec');
    }
  });

  it('trägt entweder eine nichtleere Begründung mit Herkunft oder ausdrücklich keine', () => {
    for (const rule of [...RULE_CATALOG, ...COMPOSITION_RULE_CATALOG]) {
      if (rule.reason === null) {
        expect(rule.reasonSource, rule.id).toBeNull();
        continue;
      }
      expect(rule.reason.trim(), rule.id).not.toBe('');
      expect(rule.reason, rule.id).not.toMatch(/TODO|TBD/);
      expect(['core', 'website'], rule.id).toContain(rule.reasonSource);
    }
  });

  /**
   * Festgenagelt wie das `it.todo`-Muster in `validation-rules.test.ts`: `reason: null` heißt
   * „Begründung nicht belegt". Die Liste ist derzeit leer — der Bestand dokumentiert jede Regel
   * irgendwo —, und genau deshalb steht sie hier: wächst sie, fällt das auf, statt still zu
   * bleiben.
   */
  it('nagelt die Regeln ohne belegte Begründung fest', () => {
    const withoutReason = RULE_CATALOG.filter((rule) => rule.reason === null).map((r) => r.id);
    expect(withoutReason.sort()).toEqual([]);
  });

  /**
   * Der Befund, aus dem die offene Frage der Entscheidungsnotiz folgt: für diese Regeln steht die
   * Begründung **nur** in der Leserinnenerklärung (`rules/rule-explanations.ts`, bis LFH-579 in
   * der Website, daher der Wert `'website'`); die Prüfstelle wiederholt lediglich den
   * Prüfausdruck in Worten. Die Sätze sind von Hand gezogen; seit LFH-579 hält
   * `rule-explanations.test.ts` sie per Fingerabdruck in Deckung. Die Menge ist festgenagelt,
   * damit sie nicht unbemerkt wächst.
   */
  it('nagelt die Begründungen fest, die nur die Erklärung belegt', () => {
    const fromWebsite = RULE_CATALOG.filter((rule) => rule.reasonSource === 'website')
      .map((rule) => rule.id);
    expect(fromWebsite.sort()).toEqual([
      'above-left-metrics-complete',
      'above-left-metrics-within-viewbox',
      'bottom-right-metrics-complete',
      'bottom-right-metrics-within-body',
      'center-baseline-positive',
      'center-baseline-requires-center-label',
      'center-box-margin-non-negative',
      'center-box-margin-requires-center-label',
      'center-box-margin-within-body',
      'center-label-within-body',
      'function-role-head-mismatch',
      'function-role-label-metrics-required',
      'function-role-organization-mismatch',
      'technical-fill-token-invalid',
      'top-left-anchor-within-body',
      'top-left-cap-height-positive',
      'top-left-lines-exactly-two',
    ]);
    expect(fromWebsite).toHaveLength(17);
    // 37 seit ESZ-157 (`state-value-unknown`), 39 seit ESZ-174 (zwei Regeln an der Stärke).
    expect(RULE_CATALOG.filter((rule) => rule.reasonSource === 'core')).toHaveLength(39);
  });

  /**
   * Ein Quellenbezug ohne Fundstelle wäre eine Behauptung. Deshalb: entweder `null`, oder eine
   * `SourceReference` mit nichtleerem Abschnitt. `status: 'derived'` durchweg — `'verbatim'`
   * behauptet einen Geometrie-Fingerprint, den eine Regel nicht hat.
   */
  it('führt einen Quellenbezug nur mit Abschnitt und als abgeleitet', () => {
    for (const rule of [...RULE_CATALOG, ...COMPOSITION_RULE_CATALOG]) {
      if (rule.source === null) continue;
      expect(rule.source.section?.trim(), rule.id).not.toBe('');
      expect(rule.source.section, rule.id).toBeDefined();
      expect(rule.source.status, rule.id).toBe('derived');
      expect(rule.source.source, rule.id).toBe('babz-svg-2025');
    }
  });

  it('nagelt die Regeln mit belegtem Quellenbezug fest', () => {
    const withSource = RULE_CATALOG.filter((rule) => rule.source !== null).map((r) => r.id);
    expect(withSource.sort()).toEqual([
      'body-mark-rendition-not-measured',
      'chassis-foot-conflict',
      'circle-top-left-anchor-within-viewbox',
      'inset-hull-requires-center-label-only',
      'personnel-foot-conflict',
      'personnel-requires-formation',
      'raised-gable-requires-stationary-kind',
      'state-carrier-not-allowed',
      'state-group-limit-exceeded',
      'state-hint-limit-exceeded',
      'state-tactics-not-allowed',
      'state-value-not-attachable',
      'top-left-anchor-within-body',
      'top-left-baseline-within-body',
      'vehicle-category-requires-chassis-body',
      'vehicle-category-requires-vehicle',
    ]);
  });
});

describe('RULE_CATALOG gegen den Quelltext von validate.ts', () => {
  /**
   * `validate.ts` löst 57 Mal aus, führt aber nur 54 Kennungen: drei Regeln haben zwei
   * Auslösestellen. Im Katalog bleiben sie **ein** Eintrag — sonst bräche die Dublettenprüfung —
   * und tragen die Zahl ihrer Stellen im Feld `sites`. Dieser Test zählt die Stellen im
   * Quelltext dagegen, damit eine künftige dritte Stelle nicht still dazukommt.
   */
  const pushedIds = [...source('../validate.ts').matchAll(/rule: '([a-z0-9-]+)'/g)]
    .map((match) => match[1] as string);

  it('zählt die Auslösestellen je Kennung gegen das Feld sites', () => {
    const perId = new Map<string, number>();
    for (const id of pushedIds) perId.set(id, (perId.get(id) ?? 0) + 1);
    const declared = Object.fromEntries(RULE_CATALOG.map((rule) => [rule.id, rule.sites]));
    expect(Object.fromEntries([...perId].sort())).toEqual(
      Object.fromEntries(Object.entries(declared).sort()),
    );
  });

  it('bleibt bei 59 Auslösestellen für 56 Kennungen', () => {
    // Bis zum 2. Oktober 2026 waren es 82 Stellen für 79 Kennungen; die Messsperren sind mit dem
    // Ableiten entfallen (docs/decisions/2026-10-02-ableiten-statt-messsperre.md). Seit ESZ-157
    // eine mehr: `state-value-unknown`; seit 8.0 eine weniger: `technical-head-mark-not-measured`
    // (ESZ-165). Seit ESZ-174 zwei mehr an der Stärke.
    expect(pushedIds).toHaveLength(59);
    expect(new Set(pushedIds).size).toBe(56);
    expect(RULE_CATALOG.filter((rule) => rule.sites > 1).map((rule) => rule.id)).toEqual([
      'function-role-requires-measured-kind',
      'function-role-requires-measured-layout',
      'label-not-blank',
    ]);
  });
});

describe('COMPOSITION_RULE_CATALOG gegen den Quelltext von compose.ts', () => {
  /**
   * Gegen den Quelltext, nicht gegen sich selbst — aber anders als bei `validate.ts`: in
   * `assertTextRunsFit()` stehen die Kennungen **nicht** als Literale, sondern als
   * Template-Literale `${rulePrefix}-too-wide`. Ein Scan auf `rule: '…'` fände dort null.
   *
   * `rule-explanations.test.ts` in der Website löst die Kennungen stattdessen über
   * `composeFromCatalog` aus. Dieser Weg steht `core` nicht offen: er führte über
   * `@einsatzzeichen/conformance`, und die Importgrenze `conformance → core` verbietet die Gegenrichtung.
   *
   * Also derselbe Gedanke wie in `validation-rules.test.ts` — Quelltextscan aus einer Testdatei,
   * die `node:fs` benutzen darf —, nur auf die beiden Bestandteile angewendet: die drei Präfixe
   * aus der Parameterdeklaration und die Endungen aus den Template-Literalen. Ihr Kreuzprodukt
   * muss dieser Katalog sein. Wird ein Präfix oder eine Endung in `compose.ts` umbenannt, fällt
   * das hier auf.
   */
  const composeSource = source('../compose.ts');

  const prefixDeclaration = /rulePrefix: ((?:'[a-z-]+' \| )*'[a-z-]+'),/.exec(composeSource);
  const prefixes = [...(prefixDeclaration?.[1] ?? '').matchAll(/'([a-z-]+)'/g)]
    .map((match) => match[1] as string);
  const suffixes = [
    ...new Set(
      [...composeSource.matchAll(/rule: `\$\{rulePrefix\}(-[a-z-]+)`/g)]
        .map((match) => match[1] as string),
    ),
  ];

  it('liest vier Präfixe und zwei Endungen aus compose.ts', () => {
    // `personnel` seit ESZ-174: die Stärke als Zahlenreihe unter dem Körper.
    expect(prefixes).toEqual(['designation', 'personnel', 'label', 'function-role-run']);
    expect(suffixes.sort()).toEqual(['-too-wide', '-unknown-glyph']);
  });

  it('führt genau das Kreuzprodukt aus Präfix und Endung', () => {
    const expected = prefixes.flatMap((prefix) => suffixes.map((suffix) => `${prefix}${suffix}`));
    expect(COMPOSITION_RULE_CATALOG.map((rule) => rule.id).sort()).toEqual(expected.sort());
  });

  it('markiert alle sechs als eigene Klasse und überschneidet sich nicht mit der Prüfphase', () => {
    const specIds = new Set(RULE_CATALOG.map((rule) => rule.id));
    for (const rule of COMPOSITION_RULE_CATALOG) {
      expect(rule.phase, rule.id).toBe('composition');
      expect(rule.reason, rule.id).not.toBeNull();
      expect(RULE_DIMENSIONS, rule.id).toContain(rule.dimension);
      expect(specIds.has(rule.id), rule.id).toBe(false);
    }
  });

  /**
   * Die Kennungen des Messgates aus `text-metrics.ts` sind ausdrücklich **keine** dritte Klasse
   * dieses Katalogs: `assertTextRunsFit` übersetzt drei davon in die sechs oben, die übrigen
   * erreichen nie ein `ValidationIssue.rule`.
   */
  it('nimmt die Kennungen des Messgates nicht auf', () => {
    const ids = new Set([
      ...RULE_CATALOG.map((rule) => rule.id),
      ...COMPOSITION_RULE_CATALOG.map((rule) => rule.id),
    ]);
    for (const id of [
      'text-too-wide',
      'text-outside-box',
      'unknown-glyph',
      'text-too-tall',
      'unmeasured-baseline',
      'unsupported-font-style',
    ]) {
      expect(ids.has(id), id).toBe(false);
    }
  });
});

describe('FREESTANDING_RULE_CATALOG gegen FREESTANDING_RULE_IDS und validate-freestanding.ts', () => {
  /**
   * Dasselbe Gate wie für `RULE_CATALOG`, auf der Prüfstelle der freistehenden Zeichen
   * (LFH-577): die Prüfregeln des Katalogs und die Liste mengengleich, Auslösestellen je Kennung
   * gegen `sites`. Die Kompositionsregeln über den Verlauf (ESZ-109) prüft der nächste Block.
   */
  const listed = new Set(FREESTANDING_RULE_IDS);
  const specRules = FREESTANDING_RULE_CATALOG.filter((rule) => rule.phase === 'spec');
  const cataloged = new Set(specRules.map((rule) => rule.id));
  const pushedIds = [...source('../validate-freestanding.ts').matchAll(/rule: '([a-z0-9-]+)'/g)]
    .map((match) => match[1] as string);

  it('ist alphabetisch und frei von Dubletten', () => {
    const ids = FREESTANDING_RULE_CATALOG.map((rule) => rule.id);
    expect(ids).toEqual([...new Set(ids)].sort());
  });

  it('führt in der Prüfphase genau FREESTANDING_RULE_IDS', () => {
    expect([...cataloged].filter((id) => !listed.has(id)).sort()).toEqual([]);
    expect([...listed].filter((id) => !cataloged.has(id)).sort()).toEqual([]);
  });

  it('zählt die Auslösestellen je Kennung gegen das Feld sites', () => {
    const perId = new Map<string, number>();
    for (const id of pushedIds) perId.set(id, (perId.get(id) ?? 0) + 1);
    expect(Object.fromEntries([...perId].sort())).toEqual(
      Object.fromEntries(specRules.map((rule) => [rule.id, rule.sites]).sort()),
    );
    // Die Stärkenregel greift in beide Richtungen: fehlt an 2.20, steht an einer anderen Linie.
    expect(specRules.filter((rule) => rule.sites > 1).map((rule) => rule.id)).toEqual([
      'line-strength-mismatch',
    ]);
  });

  it('prüft die Beschreibung, mit Quelle aus der Referenz und Begründung im Kern', () => {
    const others = new Set([...RULE_CATALOG, ...COMPOSITION_RULE_CATALOG].map((rule) => rule.id));
    // Der doppelte Wetterwert und ein Zustand außerhalb von `STATE_IDS` (ESZ-157) sind
    // Datenhygiene; die Referenz sagt darüber nichts.
    expect(specRules.filter((rule) => rule.source === null).map((rule) => rule.id)).toEqual([
      'state-unknown',
      'weather-value-duplicate',
    ]);
    for (const rule of FREESTANDING_RULE_CATALOG) {
      expect(rule.reasonSource, rule.id).toBe('core');
      expect(RULE_DIMENSIONS, rule.id).toContain(rule.dimension);
      expect(others.has(rule.id), rule.id).toBe(false);
      expect(ruleCatalogEntry(rule.id), rule.id).toBe(rule);
      if (rule.source === null) continue;
      expect(rule.source.source, rule.id).toBe('babz-svg-2025');
      expect(rule.source.status, rule.id).toBe('derived');
      expect(rule.source.section?.trim(), rule.id).not.toBe('');
    }
  });

  it('ordnet die Regeln den Dimensionen der freistehenden Zeichen zu', () => {
    expect(FREESTANDING_RULE_CATALOG.map((rule) => [rule.id, rule.kind, rule.dimension, rule.phase])).toEqual([
      ['animal-state-variant-not-available', 'systematik', 'animal', 'spec'],
      ['line-path-outside-canvas', 'engine', 'lines-and-boundaries', 'composition'],
      ['line-path-point-repeated', 'engine', 'lines-and-boundaries', 'composition'],
      ['line-path-too-short', 'engine', 'lines-and-boundaries', 'composition'],
      ['line-strength-mismatch', 'systematik', 'lines-and-boundaries', 'spec'],
      ['line-variant-not-available', 'systematik', 'lines-and-boundaries', 'spec'],
      ['movement-path-bend-too-sharp', 'engine', 'movement', 'composition'],
      ['movement-path-outside-canvas', 'engine', 'movement', 'composition'],
      ['movement-path-point-repeated', 'engine', 'movement', 'composition'],
      ['movement-path-too-short', 'engine', 'movement', 'composition'],
      ['pictogram-not-canonical', 'systematik', 'pictogram', 'spec'],
      ['pictogram-variant-not-available', 'systematik', 'pictogram', 'spec'],
      ['state-not-canonical', 'systematik', 'state', 'spec'],
      ['state-unknown', 'engine', 'state', 'spec'],
      ['state-variant-not-available', 'systematik', 'state', 'spec'],
      ['weather-intensity-without-precipitation', 'systematik', 'weather', 'spec'],
      ['weather-value-duplicate', 'engine', 'weather', 'spec'],
      ['weather-values-exceed-limit', 'systematik', 'weather', 'spec'],
    ]);
  });
});

describe('Kompositionsregeln der freistehenden Zeichen gegen den Quelltext von parametric.ts', () => {
  /**
   * Das Scan-Gate aus ESZ-109, nach dem Muster von `compose.ts` oben: Ein Verlauf, den die
   * Zeichnung nicht tragen kann, wirft in `geometry/parametric.ts` einen `CompositionError`. Was
   * Pfeile und Linien gleich trifft, steht dort als Template-Literal `${family}-path-…` mit den
   * Familien aus `type PathFamily`; was nur eine Familie trifft, als Literal. Das Kreuzprodukt
   * und die Literale müssen genau die Kompositionsregeln des Katalogs sein, und die Literale
   * zählen ihre Stellen gegen `sites`. Eine neue Auslösestelle, ein umbenanntes Präfix oder eine
   * vergessene Regel fällt hier auf.
   */
  const parametricSource = source('../geometry/parametric.ts');
  const compositionRules = FREESTANDING_RULE_CATALOG.filter((rule) => rule.phase === 'composition');

  const familyDeclaration = /type PathFamily = ((?:'[a-z]+' \| )*'[a-z]+');/.exec(parametricSource);
  const families = [...(familyDeclaration?.[1] ?? '').matchAll(/'([a-z]+)'/g)].map((match) => match[1] as string);
  const templateSuffixes = [...parametricSource.matchAll(/rule: `\$\{family\}(-[a-z-]+)`/g)]
    .map((match) => match[1] as string);
  const literalIds = [...parametricSource.matchAll(/rule: '([a-z0-9-]+)'/g)].map((match) => match[1] as string);

  it('liest zwei Familien, zwei gemeinsame Endungen und drei eigene Kennungen', () => {
    expect(families).toEqual(['movement', 'line']);
    expect(templateSuffixes.sort()).toEqual(['-path-outside-canvas', '-path-point-repeated']);
    expect([...new Set(literalIds)].sort()).toEqual([
      'line-path-too-short',
      'movement-path-bend-too-sharp',
      'movement-path-too-short',
    ]);
  });

  it('führt genau das Kreuzprodukt und die eigenen Kennungen als Kompositionsregeln', () => {
    const expected = [
      ...families.flatMap((family) => templateSuffixes.map((suffix) => `${family}${suffix}`)),
      ...new Set(literalIds),
    ];
    expect(compositionRules.map((rule) => rule.id)).toEqual(expected.sort());
    for (const rule of compositionRules) {
      expect(rule.kind, rule.id).toBe('engine');
      expect(rule.reason, rule.id).not.toBeNull();
      expect(rule.source, rule.id).toBeNull();
      expect(rule.dimension, rule.id).toBe(rule.id.startsWith('movement-') ? 'movement' : 'lines-and-boundaries');
      expect(FREESTANDING_RULE_IDS.includes(rule.id), rule.id).toBe(false);
    }
  });

  it('zählt die Auslösestellen je Kennung gegen das Feld sites', () => {
    // Eine Template-Stelle löst je Familie eine Kennung aus, also je Kennung eine Stelle.
    const perId = new Map<string, number>();
    for (const id of literalIds) perId.set(id, (perId.get(id) ?? 0) + 1);
    for (const family of families) for (const suffix of templateSuffixes) perId.set(`${family}${suffix}`, 1);
    expect(Object.fromEntries([...perId].sort())).toEqual(
      Object.fromEntries(compositionRules.map((rule) => [rule.id, rule.sites]).sort()),
    );
    // Strich und Lücke (`layoutDashes`) und die Marken (`markedLine`) zählen getrennt.
    expect(compositionRules.filter((rule) => rule.sites > 1).map((rule) => rule.id)).toEqual(['line-path-too-short']);
  });

  /**
   * Die gewöhnlichen Fehler, die `parametric.ts` weiter wirft, sind keine Eingabe einer
   * freistehenden Spec: weniger als zwei Stützpunkte und eine nicht endliche Zahl lehnt schon
   * `parseAnySpec` ab, `resolvePathPoints` ist der öffentliche Baustein ohne Familie, `pointAt`
   * ist eine innere Invariante, die Anbindung kann die Spec-Art nicht beschreiben, und Stärke und
   * zweite Darstellung prüft `validateFreestandingSpec` vorher mit Regel. Wächst die Zahl, ist eine
   * neue Auslösestelle ohne Regel entstanden.
   */
  it('lässt nur die benannten gewöhnlichen Fehler stehen', () => {
    expect([...parametricSource.matchAll(/throw new Error\(/g)]).toHaveLength(8);
  });
});

describe('Lücken je Dimension', () => {
  it('kennt jede Dimension der Union aus einem Eintrag oder aus der Lückenliste', () => {
    const inEntries = new Set([
      ...RULE_CATALOG.map((rule) => rule.dimension),
      ...COMPOSITION_RULE_CATALOG.map((rule) => rule.dimension),
      ...FREESTANDING_RULE_CATALOG.map((rule) => rule.dimension),
    ]);
    const inGaps = new Set(RULE_DIMENSION_GAPS.map((gap) => gap.dimension));
    const unaccounted = RULE_DIMENSIONS.filter((id) => !inEntries.has(id) && !inGaps.has(id));
    expect(unaccounted, 'weder Regel noch benannte Lücke').toEqual([]);
  });

  it('nennt jede Lücke mit Abdeckungsgrad, Abschnitt und Vermerk', () => {
    for (const gap of RULE_DIMENSION_GAPS) {
      expect(RULE_DIMENSIONS, gap.dimension).toContain(gap.dimension);
      expect(['none', 'partial'], gap.dimension).toContain(gap.coverage);
      expect(gap.chapter.trim(), gap.dimension).not.toBe('');
      expect(gap.note.trim().length, gap.dimension).toBeGreaterThan(40);
    }
    expect(RULE_DIMENSION_GAPS.map((gap) => gap.dimension))
      .toEqual([...new Set(RULE_DIMENSION_GAPS.map((gap) => gap.dimension))]);
  });

  /**
   * Festgenagelt, damit die Aussage „Lücken je Dimension benannt" zählbar bleibt und nicht
   * unbemerkt schrumpft, wenn jemand eine Dimension aus der Union nimmt.
   */
  it('zählt zwölf Lücken, davon drei ohne Abdeckung', () => {
    // Seit LFH-577 trägt `state` vier Regeln und ist nur noch teilweise offen. Mit der
    // freistehenden Spec-Art tragen auch Linien, Wetter und Tierzustand Regeln, seit ESZ-109 auch
    // die Pfeile (Kompositionsregeln über den Verlauf).
    // Seit dem 2. Oktober 2026 (Ableiten statt Messsperre) haben `organization` und
    // `administrative-level` keine eigene Regel mehr: die Sperren am 12-mm-Kreis, an der
    // reduzierten Hauskontur und an der Verwaltungsstufe sind entfallen. Auch `capabilities`
    // (bis dahin `capabilities-pictogram-overflows-body`, LFH-587) trägt keine Regel mehr, bleibt
    // aber `partial`: eingepasste Fähigkeiten sind Ableitungen, keine vermessenen Fassungen.
    // Seit dem Fachreview vom 5. Oktober 2026 (LFH-1064) trägt `administrative-level` wieder eine
    // Regel (`administrative-level-requires-carrier`) und ist nur noch teilweise offen.
    expect(RULE_DIMENSION_GAPS).toHaveLength(12);
    expect(RULE_DIMENSION_GAPS.filter((gap) => gap.coverage === 'none').map((g) => g.dimension))
      .toEqual(['organization', 'unit-grouping', 'tendency']);
    expect(RULE_DIMENSION_GAPS.filter((gap) => gap.coverage === 'partial').map((g) => g.dimension))
      .toEqual(['base-symbol', 'administrative-level', 'body-marks', 'capabilities', 'state', 'movement', 'lines-and-boundaries', 'weather', 'animal']);
  });

  /**
   * Eine Dimension darf in beiden Listen stehen: `state` trägt vier Regeln und ist trotzdem nur
   * für wenige Zustände an einem Träger belegt. Der Fall ist hier festgehalten, damit ihn
   * niemand als Widerspruch „aufräumt". Bis zum 2. Oktober 2026 stand hier
   * `administrative-level`; dessen einzige Regel ist mit der abgeleiteten Kopfzone entfallen.
   */
  it('erlaubt eine Dimension mit Regel und Lücke zugleich', () => {
    expect(RULE_CATALOG.some((rule) => rule.dimension === 'state')).toBe(true);
    expect(RULE_DIMENSION_GAPS.some((gap) => gap.dimension === 'state')).toBe(true);
  });
});

describe('Einordnung fachlich gegen technisch', () => {
  /**
   * Der Befund, auf den LFH-563 hinausläuft: der Motor lehnt heute fast alles ab, weil eine
   * Messung fehlt — nicht, weil die Systematik es verbietet. Festgenagelt, weil sich genau diese
   * Zahl mit dem Grammatik-Umbau verschieben soll und die Verschiebung sichtbar sein muss.
   *
   * Am 2. Oktober 2026 verschoben (Ableiten statt Messsperre): 12 fachliche gegen 67 technische
   * wurden 15 gegen 35. `circle-12-requires-organization` ist entfallen, neu sind
   * `above-left-label-head-conflict` und `below-body-zone-conflict`, von `engine` auf
   * `systematik` gewechselt sind `vehicle-category-requires-vehicle` und
   * `body-variant-requires-measured-kind` (artgebundene Formen).
   *
   * Am 9. Oktober 2026 auf 19 fachliche gestiegen: das Fachreview vom 5. Oktober 2026 (LFH-1064)
   * sperrt Fahrzeugkategorie am Luftfahrzeug, Verwaltungsstufe ohne Verwaltungsebene, zwei
   * Hinweise zugleich und den Giebel an nicht ortsfesten Trägern.
   *
   * Mit ESZ-174 auf 20: die Stärke als Zahlenreihe gehört an die Formation.
   */
  it('nagelt die zwanzig fachlichen Regeln fest', () => {
    expect(RULE_CATALOG.filter((rule) => rule.kind === 'systematik').map((r) => r.id)).toEqual([
      'above-left-label-head-conflict',
      'administrative-level-requires-carrier',
      'below-body-zone-conflict',
      'body-variant-foot-conflict',
      'body-variant-requires-measured-kind',
      'chassis-foot-conflict',
      'head-zone-conflict',
      'personnel-requires-formation',
      'plain-wheel-pair-chassis-conflict',
      'raised-gable-requires-stationary-kind',
      'state-carrier-not-allowed',
      'state-group-limit-exceeded',
      'state-hint-limit-exceeded',
      'state-tactics-not-allowed',
      'state-value-not-attachable',
      'strength-requires-unit',
      'surface-label-foot-conflict',
      'technical-fill-organization-conflict',
      'vehicle-category-requires-chassis-body',
      'vehicle-category-requires-vehicle',
    ]);
    // 36 technische seit ESZ-157 (`state-value-unknown`), 35 seit 8.0 (ESZ-165), 36 seit ESZ-174
    // (`personnel-foot-conflict`).
    expect(RULE_CATALOG.filter((rule) => rule.kind === 'engine')).toHaveLength(36);
  });
});

describe('ruleCatalogEntry', () => {
  it('findet über alle drei Kataloge', () => {
    expect(ruleCatalogEntry('strength-requires-unit')?.phase).toBe('spec');
    expect(ruleCatalogEntry('label-too-wide')?.phase).toBe('composition');
    expect(ruleCatalogEntry('weather-values-exceed-limit')?.dimension).toBe('weather');
  });

  it('gibt bei unbekannter Kennung undefined zurück', () => {
    expect(ruleCatalogEntry('gibt-es-nicht')).toBeUndefined();
  });
});
