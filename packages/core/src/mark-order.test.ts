import type { BodyMarkId, SymbolSpec } from '@einsatzzeichen/schema';
import { describe, expect, it } from 'vitest';
import { drawSymbol } from './default-ports.js';
import { inRegisterOrder, withRegisterMarkOrder } from './mark-order.js';
import { renderSvg } from './render/svg.js';
import { specKey } from './spec-key.js';

describe('Reihenfolge der Körpermarken und Fähigkeiten (ESZ-103)', () => {
  it('ordnet nach dem Bausteinregister: Fähigkeiten vor technischen Marken', () => {
    expect(inRegisterOrder<BodyMarkId>(['medical-service', 'care'])).toEqual(['care', 'medical-service']);
    expect(
      inRegisterOrder<BodyMarkId>(['formation-water-rescue-compact', 'formation-solid-cap-3mm']),
    ).toEqual(['formation-solid-cap-3mm', 'formation-water-rescue-compact']);
    expect(inRegisterOrder(['foam-agent', 'service-water'] as const)).toEqual(['service-water', 'foam-agent']);
  });

  it('stellt unbekannte Kennungen stabil hinter die bekannten und lässt Dubletten stehen', () => {
    const ids = ['zz-unbekannt', 'medical-service', 'aa-unbekannt', 'care', 'care'] as unknown as BodyMarkId[];
    expect(inRegisterOrder(ids)).toEqual(['care', 'care', 'medical-service', 'zz-unbekannt', 'aa-unbekannt']);
  });

  it('gibt eine schon geordnete Spec unverändert zurück', () => {
    const spec: SymbolSpec = { kind: 'formation', bodyMarks: ['care', 'medical-service'] };
    expect(withRegisterMarkOrder(spec)).toBe(spec);
    const plain: SymbolSpec = { kind: 'formation' };
    expect(withRegisterMarkOrder(plain)).toBe(plain);
  });

  it('zeichnet zwei Specs mit gleichem specKey byte-gleich, `<desc>` eingeschlossen', () => {
    const a: SymbolSpec = { kind: 'formation', organization: 'hilfsorganisation', strength: 'zug', bodyMarks: ['medical-service', 'care'] };
    const b: SymbolSpec = { ...a, bodyMarks: ['care', 'medical-service'] };
    expect(specKey(a)).toBe(specKey(b));
    expect(renderSvg(drawSymbol(a, { title: 'x' }), { size: 64 })).toBe(renderSvg(drawSymbol(b, { title: 'x' }), { size: 64 }));
  });
});
