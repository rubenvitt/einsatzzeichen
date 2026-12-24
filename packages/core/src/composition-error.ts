/**
 * Ein Regelverstoß mit stabiler Kennung und der Fehler, der ihn trägt. Eigene Datei ohne
 * Abhängigkeiten, damit auch die Geometrie (`geometry/parametric.ts`, ESZ-109) ihn werfen kann:
 * über `validate.ts` liefe der Import im Kreis zurück in die Piktogramme der Zustände, die beim
 * Laden schon `anchoredMovementDrawing` aufrufen. `validate.ts` reicht beides unverändert weiter.
 */
export interface ValidationIssue {
  /** Stabile Regel-ID. Wird später in der Dokumentation verlinkt. */
  rule: string;
  message: string;
}

export class CompositionError extends Error {
  constructor(readonly issues: ValidationIssue[]) {
    super(
      `Unzulässige Kombination:\n${issues.map((i) => `  [${i.rule}] ${i.message}`).join('\n')}`,
    );
    this.name = 'CompositionError';
  }
}
