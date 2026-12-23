import type { Drawing, DrawingArea } from '@einsatzzeichen/schema';

/**
 * Die Grundfläche einer Zeichnung (ESZ-106): `drawing.baseArea`, sonst die ganze ViewBox. Eine
 * Grundfläche, die über die ViewBox hinausreicht oder leer ist, ist ein Fehler im Aufbau der
 * Zeichnung und wird nicht still beschnitten.
 */
export function baseAreaOf(drawing: Drawing): DrawingArea {
  const { width, height } = drawing.viewBox;
  const area = drawing.baseArea ?? { minX: 0, minY: 0, maxX: width, maxY: height };
  const valid =
    [area.minX, area.minY, area.maxX, area.maxY].every(Number.isFinite) &&
    area.minX >= 0 &&
    area.minY >= 0 &&
    area.maxX <= width &&
    area.maxY <= height &&
    area.minX < area.maxX &&
    area.minY < area.maxY;
  if (!valid) {
    throw new RangeError(
      `Die Grundfläche ${area.minX}/${area.minY}/${area.maxX}/${area.maxY} liegt nicht in der ` +
        `Zeichenfläche ${width} × ${height}.`,
    );
  }
  return area;
}

/**
 * Der Punkt, der auf einer Karte auf dem Ort sitzt: die Mitte der Grundfläche, in
 * ViewBox-Einheiten (mm). Ohne `baseArea` die Mitte der ViewBox. Ein Hinweis „?“ links neben der
 * Person etwa ergibt auf 36 × 32 mm den Punkt (20, 16), nicht (18, 16).
 */
export function anchorOf(drawing: Drawing): { readonly x: number; readonly y: number } {
  const area = baseAreaOf(drawing);
  return { x: (area.minX + area.maxX) / 2, y: (area.minY + area.maxY) / 2 };
}

/**
 * `baseArea` für eine Zeichnung: weggelassen, wenn die Grundfläche die ganze Fläche ist, damit
 * alle übrigen Zeichnungen unverändert bleiben.
 */
export function baseAreaField(
  viewBox: Drawing['viewBox'],
  area: DrawingArea,
): { readonly baseArea?: DrawingArea } {
  const whole =
    area.minX === 0 && area.minY === 0 && area.maxX === viewBox.width && area.maxY === viewBox.height;
  return whole
    ? {}
    : { baseArea: Object.freeze({ minX: area.minX, minY: area.minY, maxX: area.maxX, maxY: area.maxY }) };
}
