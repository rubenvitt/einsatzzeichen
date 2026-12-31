import { describe, expect, it } from 'vitest';
import { builderSteps, currentStep } from './builder-steps.js';

describe('Schritte des Baukastens (ESZ-170)', () => {
  it('führt ein Zeichen mit Körper von der Art bis „Fertig“', () => {
    expect(builderSteps({ body: true, form: true, states: true }).map((step) => step.label)).toEqual([
      'Art',
      'Organisation',
      'Aufgabe',
      'Größe und Form',
      'Zustand',
      'Beschriftung',
      'Fertig',
    ]);
  });

  it('lässt Schritte weg, die für die Art nichts anbieten', () => {
    expect(builderSteps({ body: true, form: false, states: false }).map((step) => step.id)).toEqual([
      'was',
      'wer',
      'aufgabe',
      'text',
      'fertig',
    ]);
  });

  it('führt freistehende Zeichen in drei Schritten', () => {
    expect(builderSteps({ body: false, form: true, states: true }).map((step) => step.id)).toEqual(['was', 'merkmale', 'fertig']);
  });

  it('bleibt an der Stelle, wenn der gewählte Schritt wegfällt', () => {
    const steps = builderSteps({ body: true, form: true, states: false });
    expect(currentStep(steps, 'text', 0)).toBe(4);
    // „Zustand“ stand an Stelle 4; dort steht jetzt „Beschriftung“.
    expect(currentStep(steps, 'zustand', 4)).toBe(4);
    expect(currentStep(builderSteps({ body: false, form: false, states: false }), 'text', 5)).toBe(2);
  });
});
