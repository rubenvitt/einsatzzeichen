import { base64 } from './crypto.js';

/**
 * Die Zeichenschrift im SVG selbst (ESZ-176). Ein Bild in `<img src>` lädt keine Schrift der
 * Seite nach; ohne eingebettete Schrift setzt der Browser eine Ersatzschrift, und Kürzel wie „B“
 * oder „THW“ stehen nicht mehr dort, wo die Geometrie sie vorsieht. Eingebettet wird nur, was das
 * Zeichen nutzt (meist ein Schnitt, rund 45 KB). Lizenz: SIL OFL 1.1, Einbetten ist erlaubt.
 */

export type FontCut = '400' | '500' | '700' | '500-italic';
export type FontFiles = Partial<Record<FontCut, ArrayBuffer | Uint8Array>>;

const FAMILY = 'Einsatzzeichen Sans';
const encoded = new Map<FontCut, string>();

function cutsIn(svg: string): FontCut[] {
  const cuts = new Set<FontCut>();
  for (const [tag] of svg.matchAll(/<text\b[^>]*>/gu)) {
    if (!tag.includes(`font-family="${FAMILY}"`)) continue;
    const weight = /font-weight="(\d+)"/u.exec(tag)?.[1] ?? '400';
    const italic = tag.includes('font-style="italic"');
    cuts.add(italic ? '500-italic' : weight === '700' ? '700' : weight === '500' ? '500' : '400');
  }
  return [...cuts].sort();
}

function fontFace(cut: FontCut, data: ArrayBuffer | Uint8Array): string {
  let source = encoded.get(cut);
  if (source === undefined) {
    source = base64(data instanceof Uint8Array ? data : new Uint8Array(data));
    encoded.set(cut, source);
  }
  const [weight, style = 'normal'] = cut.split('-');
  return `@font-face{font-family:'${FAMILY}';src:url(data:font/woff2;base64,${source}) format('woff2');font-weight:${String(weight)};font-style:${style}}`;
}

/** Setzt die genutzten Schnitte als `@font-face` an den Anfang des SVG; ohne Text bleibt es, wie es ist. */
export function embedFonts(svg: string, fonts: FontFiles): string {
  const faces = cutsIn(svg)
    .map((cut) => {
      const data = fonts[cut];
      return data === undefined ? '' : fontFace(cut, data);
    })
    .join('');
  if (faces === '') return svg;
  const end = svg.indexOf('>') + 1;
  return `${svg.slice(0, end)}<style>${faces}</style>${svg.slice(end)}`;
}
