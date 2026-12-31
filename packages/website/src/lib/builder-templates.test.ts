import { CATALOG_GROUP_IDS, SIGN_CATALOG } from '@einsatzzeichen/core/catalog';
import { describe, expect, it } from 'vitest';
import { buildSnapshot } from './snapshot-build.js';
import { QUICK_TEMPLATE_IDS, TEMPLATE_GROUP_ORDER, templateLabel } from './builder-templates.js';

const snapshot = buildSnapshot(new Date('2026-12-31T00:00:00Z'));
const byId = new Map(snapshot.symbols.map((symbol) => [symbol.id, symbol]));

describe('Vorlagen im Baukasten (ESZ-171)', () => {
  it('ordnet jede Fachrichtung des Katalogs genau einmal ein', () => {
    expect([...TEMPLATE_GROUP_ORDER].sort()).toEqual([...CATALOG_GROUP_IDS].sort());
    expect(snapshot.templates.groups.map((group) => group.id)).toEqual([...TEMPLATE_GROUP_ORDER]);
  });

  it('führt jeden Katalogeintrag als Vorlage mit einem Zeichen im Snapshot', () => {
    const all = snapshot.templates.groups.flatMap((group) => group.templates);
    expect(all).toHaveLength(Object.keys(SIGN_CATALOG).length);
    for (const template of all) expect(byId.has(template.symbolId), template.name).toBe(true);
  });

  it('löst ein Beispiel der DV 102 auf sein Hauptzeichen auf, ein typisches auf sich selbst', () => {
    const rescue = snapshot.templates.groups.find((group) => group.id === 'rettungsdienst')!;
    expect(rescue.templates.find((template) => template.label === 'RTW')?.symbolId).toBe('recipe.F.2.3');
    const leadership = snapshot.templates.groups.find((group) => group.id === 'fuehrung')!;
    expect(leadership.templates.find((template) => template.label === 'ELW 1')?.symbolId).toBe('fuehrung.elw-1');
  });

  it('bringt die Schnellwahl in fester Reihenfolge mit', () => {
    expect(snapshot.templates.quick.map((template) => template.name)).toEqual(
      QUICK_TEMPLATE_IDS.map((id) => SIGN_CATALOG[id]!.name),
    );
  });

  it('beschriftet mit dem Kürzel, sonst mit dem Namen', () => {
    expect(templateLabel(SIGN_CATALOG['rettungsdienst.rettungswagen']!)).toBe('RTW');
    expect(templateLabel(SIGN_CATALOG['feuerwehr.loeschgruppe']!)).toBe('Löschgruppe');
  });
});
