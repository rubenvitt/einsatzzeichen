import type { BodyVariantId, Primitive, SymbolKind } from '@einsatzzeichen/schema';
import { boundsOfMm, shiftY, type BoundsMm } from '../bounds.js';
import { derivedVariantProfile } from '../derive/body-variant-profiles.js';
import { circleInnerTopLeftBaselineFromBodyTopMm, placeCircleUnderHead } from '../derive/circle.js';

/**
 * Abstand zwischen der Unterkante der Kopfzone und dem Körperanker.
 * An drei Konstellationen der Referenz belegt: C.1.1 (8 → 9), C.1.2 (5 → 6), D.3.7 (4 → 5).
 */
export const HEAD_GAP_MM = 1;

/**
 * Abstand zwischen der Unterkante der Körperhülle und der Oberkante der Fußzone.
 *
 * **Der Wert ist nicht an der Fußzone vermessen.** Bis zur Entscheidung vom 21. September 2026
 * rechnete `compose()` die Fußzone mit `HEAD_GAP_MM` — eine Konstante, zwei Bedeutungen, und
 * nirgends niedergeschrieben (Befund aus LFH-562, siehe
 * `docs/decisions/2026-09-20-zonenmodell-als-daten.md` §2 Punkt 2). Das fiel nicht auf, weil
 * beide Zahlen 1 sind.
 *
 * Diese Konstante ändert daran nichts am Bild: sie trägt denselben Wert. Sie trennt nur die
 * beiden Bedeutungen, damit eine künftige Messung an der Kopfzone nicht stillschweigend jede
 * Fußzeile verschiebt. Die 1 mm bleiben bis zu einer eigenen Messung eine **übernommene Zahl**;
 * das Zonenmodell führt sie mit genau dieser Herkunftsaussage. `zones.test.ts` hält die
 * Gleichheit der beiden Werte fest — nicht als Zusicherung, dass sie gleich bleiben müssen,
 * sondern damit ein Auseinanderlaufen eine bewusste Änderung ist und keine stille.
 */
export const FOOT_GAP_MM = 1;

/** Kleinster Abstand der Kopfzone zum oberen Rand der Grundfläche. */
export const HEAD_TOP_MARGIN_MM = 1;

export type LayoutProfileId = 'rect-body' | 'rotated-square-body' | 'circle-body';

export interface LayoutProfile {
  /**
   * Das **Platzierungsverhalten**, nicht das ganze Profil: zwei Körperformen können dasselbe
   * `place` haben und trotzdem verschiedene Zonenmaße führen. Seit dem Teilslice E.2 ist das der
   * Fall — vier Rechteckkörper unterscheiden sich allein in
   * `centerBaselineFromBodyBottomMm`.
   */
  id: LayoutProfileId;
  /** Oberster Punkt der Körper-Mittellinie ohne Kopfzone. */
  defaultAnchorMm: number;
  /**
   * Grundlinie des mittigen Beschriftungslaufs, gerechnet **von der Körperunterkante nach oben**.
   *
   * Bis zum Teilslice E.2 stand hier für jede Körperform dieselbe 8 — gemessen an `formation`
   * (Unterkante 26,0004, Grundlinie 18,0001) und an `building`. Die Zeile für das Landfahrzeug
   * ist beim Eintragen der Rezepte nachgezählt worden: der Quellblock E.2.1 bis E.2.21 führt
   * **20** Landfahrzeuge (alle außer E.2.15), und 19 davon setzen ihre mittige Grundlinie auf
   * 18,0 mm; allein E.2.20 steht auf 17,5002 mm und ist damit der Ausreißer der letzten Zeile
   * dieses Kommentars. Drei der fünf Körperformen aus
   * Anhang E.2 treffen sie nicht, und der Fehler ist groß genug, um das Bild zu ändern (alle
   * Zahlen selbst vermessen, 18. August 2026):
   *
   * | Körperform | Unterkante | Grundlinie | Abstand | Belegdateien |
   * |---|---|---|---|---|
   * | Landfahrzeug und die übrigen | 26,0004 | 18,0001 | **8,0** | 19 der 20 E.2-Landfahrzeuge |
   * | angehobener Wasserrumpf | 22,9898 | 16,0002 | **6,9896** | E.2.28 bis E.2.31 |
   * | Wechselladerrumpf | 24,5004 | 17,0000 | **7,5004** | E.2.15 (n = 1) |
   * | Hochkantrechteck | 29,9999 | 17,0000 | **12,9999** | E.2.26 (n = 1) |
   *
   * **Die zweite Lesart des Wasserrumpfs gehört daneben, weil sie gemessen ist und nicht
   * ausgeschlossen werden kann.** Die elf I.3-Dateien tragen denselben Rumpf 1,0002 mm tiefer
   * (Unterkante 23,9899) und ihre mittige Grundlinie auf **derselben** absoluten Höhe 15,9999 —
   * also mit Abstand 7,9900, dem Normwert. Der E.2-Lauf ist der Anhebung des Rumpfes also
   * **nicht gefolgt**. Man kann das als „6,9896 ist die Eigenschaft dieser Körperform" lesen oder
   * als „die Grundlinie steht absolut auf 16,0 und die Anhebung ist ein Exportartefakt". Für die
   * fünf E.2-Zeichen erzeugen beide Lesarten dasselbe Bild; der Katalog folgt der ersten, weil
   * sie den bestehenden Mechanismus fortschreibt statt einen zweiten daneben zu stellen.
   *
   * Ausdrücklich **nicht** hier abgebildet: E.2.20 (Abstand 8,5005) und E.2.23. E.2.20 steht auf
   * demselben Landfahrzeugkörper wie die 19 anderen Landfahrzeuge und ist dort der einzige
   * Ausreißer; E.2.23 ist **kein** Landfahrzeug, sondern ein Anhänger, und weicht innerhalb seiner
   * eigenen Körperform ab. In beiden Fällen weicht die Quelle von sich selbst ab, und der Katalog
   * folgt der Mehrheit — dieselbe Einordnung wie bei E.1.18/E.1.20/E.1.21.
   */
  centerBaselineFromBodyBottomMm: number;
  /** Erlaubt einen je Zeichen vermessenen Abstand anstelle des Profilwerts. */
  allowsCenterBaselineOverride?: true;
  /** Geschlossene Liste der an diesem Profil einzeln vermessenen abweichenden Grundlinien. */
  measuredCenterBaselineOverridesMm?: readonly number[];
  /** Erlaubt einen ausdrücklich vermessenen, von der linken Körperkante gerechneten Mittelpunkt. */
  allowsCenterAnchorOverride?: true;
  /**
   * Geschlossene Liste der an diesem Profil vermessenen relativen x-Anker des mittigen Laufs.
   * Bis LFH-786 ein Einzelwert, weil nur der Anhänger (I.2.5) einen führte; C.2.25 setzt am
   * Landfahrzeug in Haupt- und Alternativdarstellung zwei verschiedene. Anker und Grundlinie sind
   * wie am Anhänger nicht paarweise gebunden.
   */
  measuredCenterAnchorsFromBodyLeftMm?: readonly number[];
  /**
   * @deprecated Seit LFH-786 `measuredCenterAnchorsFromBodyLeftMm`. Bleibt für bestehende Leser
   * am Anhänger gesetzt (8,24); `validateSpec` liest nur die Liste.
   */
  measuredCenterAnchorFromBodyLeftMm?: number;
  /** Erlaubt eine je Lauf deklarierte horizontale Center-Ausgabebox. */
  allowsCenterBoxMarginOverride?: true;
  /**
   * Absolute vermessene Körperhülle für vollständige je-Spec-Textmetriken. Fehlt sie, prüft
   * die Validierung gegen die Hülle des Körperprimitivs (`bodyBoundsMm`, seit 2. Oktober 2026).
   */
  measuredBodyBoundsMm?: Readonly<BoundsMm>;
  /** Grundlinie der unteren linken/rechten Läufe, gerechnet von der Körperunterkante nach oben. */
  bottomLabelBaselineFromBodyBottomMm: number;
  /**
   * Grundlinie des Laufs oben links, gerechnet **von der Körperoberkante nach unten**. Fehlt sie,
   * ist die Zone an dieser Körperform nicht vermessen; `derive/label-zones.ts` überträgt dann die
   * nächstliegende vermessene Lage und markiert sie als abgeleitet.
   *
   * Gemessen ist bisher genau eine Zahl: **5,0 mm** an den neun beschrifteten Zeichen aus
   * F.1.1 bis F.1.11 (Körperoberkante 6,0, Grundlinie 11,0 — eigene Vermessung, 18. August 2026).
   * Sie steht deshalb an einem eigenen Profil für `formation` und nicht am geteilten
   * `rectBodyProfile`: der Landfahrzeugrumpf trägt denselben Lauf auf Grundlinie 12,5 mm bei
   * Oberkante 5,75 (F.2.1 bis F.2.5), also 6,75 mm — die Zahl gehört dorthin, sobald der
   * Teilslice F-c sie einträgt, und nicht als stille Miterbschaft dieser.
   */
  topLeftBaselineFromBodyTopMm?: number;
  /** `topLeft` hier nur mit vollständigem Metriksatz vermessen; ohne ihn gilt N.1.6, abgeleitet. */
  requiresTopLeftMetrics?: true;
  /** Grundlinie eines linksbündigen Laufs oberhalb des Körpers, gegen dessen Oberkante. */
  aboveLeftBaselineFromBodyTopMm?: number;
  /** Waagerechter Anker des oberhalb liegenden Laufs relativ zur linken Körperhüllenkante. */
  aboveLeftAnchorFromBodyLeftMm?: number;
  /** Zwei gemeinsam vermessene obere Läufe mit ihren Grundlinien und ihrer Versalhöhe. */
  topLeftLines?: {
    readonly baselinesFromBodyTopMm: readonly [number, number];
    readonly capHeightMm: number;
  };
  /** Schwarze Oberflächenläufe unterhalb des Körpers, relativ zu dessen Hülle vermessen. */
  surfaceLabels?: {
    readonly baselineFromBodyBottomMm: number;
    readonly leftAnchorFromBodyLeftMm?: number;
    readonly rightAnchorFromBodyRightMm?: number;
  };
  /**
   * Körperhülle, innerhalb der ein vollständiger je-Spec-Metriksatz für `bottomRight` belegt ist.
   * Fehlt der Wert, prüft `validateSpec()` den Metriksatz gegen die Körperhülle.
   */
  bottomRightMetricsBounds?: {
    readonly widthMm: number;
    readonly heightMm: number;
  };
  /**
   * Grundlinie des unten mittigen Laufs, gerechnet von der Körperunterkante nach oben. Gemessen
   * sind 2,0 mm an F.1.18/F.1.20 für die Formation und davon unabhängig 6,0 mm an G.3.5 für
   * `circle-12/foot-band`; andere Körperprofile führen keinen Wert.
   */
  bottomCenterBaselineFromBodyBottomMm?: number;
  /** Tinte des unten mittigen Laufs; ohne Angabe gilt weiter die Körperfarben-Ableitung. */
  bottomCenterInk?: 'body' | 'black';
  /**
   * Öffnet die obere Körperkontur, wenn weder Kopfzone noch Beschriftung belegt sind. Das Profil
   * beschreibt damit die acht unbeschrifteten Logistikformationen, ohne Kapitel-IDs zu kennen;
   * beschriftete oder kopftragende Nutzer desselben Körpers behalten die geschlossene Kontur.
   */
  openTopWhenHeadlessAndUnlabelled?: boolean;
  /** Vermessene Zone rechts unterhalb des Körpers. Fehlt sie, gilt die abgeleitete Lage. */
  belowRight?: {
    readonly baselineFromBodyBottomMm: number;
    readonly anchorFromBodyRightMm: number;
    readonly ink: 'organization' | 'black';
  };
  /**
   * Abstand der Fahrwerkszonen-Oberkante unter der Unterkante des Grundzeichens. Fehlt der Wert,
   * hängt die Zone direkt an dieser Unterkante (Regelfall, 25 E.2-Zeichen und 5.1.1.x).
   */
  chassisTopBelowBaseBottomMm?: number;
  /**
   * Setzt den Körper relativ zur Kopfzone. `headBottomMm === null` bedeutet: keine Kopfzone,
   * der Körper behält seine Standardgeometrie.
   */
  place(body: Primitive, headBottomMm: number | null): Primitive;
}

/**
 * Setzt eine Kopfzone bekannter Höhe absolut. Sie wird so tief wie möglich gehängt,
 * damit der Körper auf seinem Standardanker bleiben kann — passt sie dort nicht,
 * rutscht sie an den oberen Rand und der Körper weicht aus.
 *
 * Belegt an: Rechteck + Reihe (6, 3) → 2/5; Rechteck + Stapel (6, 7) → 1/8;
 * gedrehtes Quadrat + Reihe (1, 3) → 1/4.
 */
export function placeHead(
  profile: LayoutProfile,
  headHeightMm: number,
): { topMm: number; bottomMm: number } {
  const topMm = Math.max(
    HEAD_TOP_MARGIN_MM,
    profile.defaultAnchorMm - HEAD_GAP_MM - headHeightMm,
  );
  return { topMm, bottomMm: topMm + headHeightMm };
}

/**
 * Verschiebt den Körper, ohne seine Größe zu ändern — und nur so weit wie nötig.
 * C.1.2 (Reihe) bleibt deshalb bei 6 mm wie 1.1, C.1.1 (Stapel) rückt auf 9 mm.
 */
function rectBody(centerBaselineFromBodyBottomMm: number): LayoutProfile {
  return {
    id: 'rect-body',
    defaultAnchorMm: 6,
    centerBaselineFromBodyBottomMm,
    bottomLabelBaselineFromBodyBottomMm: 2,
    place(body, headBottomMm) {
      if (headBottomMm === null) return body;
      const target = Math.max(this.defaultAnchorMm, headBottomMm + HEAD_GAP_MM);
      return shiftY(body, target - boundsOfMm(body).minY);
    },
  };
}

/** Der Normfall: mittige Grundlinie 8 mm über der Körperunterkante. */
const rectBodyProfile: LayoutProfile = rectBody(8);

/**
 * Der Anhänger ist 27 × 20,25 mm groß und führt in I.2.5/I.2.6 zwei einzeln vermessene
 * Mittellabel-Grundlinien und zwei vermessene Anker. Die übrigen Anhänger behalten ohne
 * Override den Normwert 8 mm und die Körpermitte.
 *
 * **12,74 — I.2.6 „Strömungsrettung“ (ESZ-145).** Die Referenztinte reicht von x 4,8902 bis
 * 28,686, Mitte 16,7881, also 0,71 mm links der Körpermitte 17,5. Anders als bei „Tauchen“ ist
 * hier die eigene Asymmetrie gegengerechnet: Die Tinte von Einsatzzeichen Sans steht bei
 * 2,191447 mm Versalhöhe 0,0518 mm rechts des Ankers (5,2492 … 29,8544 um 17,5). Anker
 * 16,7363, ab der Körperkante 12,74; Tintenmitte damit 16,7918, 0,004 rechts der Referenz.
 *
 * Die Tinte beginnt so bei x 4,489 und hält nur 0,24 mm Luft zur Innenkante der Kontur (4,25),
 * nicht die 0,5 mm der Regel aus ESZ-144. Der Lauf ist in Einsatzzeichen Sans 24,61 mm breit,
 * 0,81 mm breiter als die Referenz (23,80 mm, 0,64 mm Luft). Beides zugleich hielte nur ein
 * kleinerer Grad (2,144 mm, unter `MIN_SCALED_RUN_CAP_HEIGHT_MM`) oder ein Anker 0,26 mm rechts
 * der Referenzmitte; dort steigt der Strichanteil im `reference-diff` auf 25,0 % statt 22,7 %.
 * Der Katalog folgt der Referenzlage, wie bei I.2.5, dessen Tinte (ab 4,698) ebenfalls unter
 * 0,5 mm Luft hält.
 */
const trailerProfile: LayoutProfile = {
  ...rectBody(8),
  allowsCenterBaselineOverride: true,
  measuredCenterBaselineOverridesMm: [14.5, 14.327] as const,
  allowsCenterAnchorOverride: true,
  // I.2.5 „Tauchen“: Tintenmitte der Referenz (5,088 + 19,392) / 2 = 12,24, minus Körperkante 4.
  // I.2.6 „Strömungsrettung“: 12,74, Herleitung oben (ESZ-145).
  measuredCenterAnchorsFromBodyLeftMm: [8.24, 12.74] as const,
  measuredCenterAnchorFromBodyLeftMm: 8.24,
  measuredBodyBoundsMm: { minX: 4, minY: 5.75, maxX: 31, maxY: 26 },
};

/**
 * Anhänger mit Fußband (LFH-786): die Zone oben links, vermessen an C.2.30 „120“.
 *
 * Körperhülle wie am Anhänger (x 4…31, y 5,75…26,0, an C.2.30 abgelesen). Grundlinie y 12,4999,
 * also **6,75** unter der Körperoberkante 5,75 — dieselbe Zahl wie am Landfahrzeug (F.2.1 bis
 * F.2.5), hier aber unmittelbar gemessen. Den Anker übernimmt `compose()` unverändert
 * (`TOP_LEFT_LABEL_ANCHOR_FROM_BODY_LEFT_MM`, 1,5 ab der linken Körperkante): die linke
 * Tintenkante der „1“ liegt bei x 5,7623; abzüglich der linken Seitenlage der „1“ von
 * Einsatzzeichen Sans (44/1000 em, 0,184 mm im Grad der unteren Zonen; ESZ-144) ergibt das
 * 5,5783, also 1,578 ab der Körperkante 4. Ebenso am ziffernführenden Lauf „10“ aus F.1 (1,578):
 * die „1“ steht 0,08 mm links der Referenz, der Katalog folgt der Mehrheit auf 1,5.
 * Die Versalhöhe der Ziffern misst 2,75 statt 2,92 (auch das wie in F.2.16 „40“); sie gehört,
 * wo gewollt, als `topLeftMetrics` ins Rezept und nicht ins Profil.
 *
 * Ein eigener Zweig und keine Grundlinie am Anhänger selbst: der normale Anhänger setzt seine
 * oberen Läufe in I.2.1 bis I.2.3 auf 6,25 (über `topLeftMetrics`), die 6,75 gehören nicht als
 * stille Miterbschaft dorthin. Die Verträge des mittigen Laufs erbt die Fassung unverändert vom
 * Anhänger, wie vor diesem Zweig über `profileFor()`; sie sind an ihr nicht eigens vermessen.
 */
const footBandTrailerProfile: LayoutProfile = {
  ...trailerProfile,
  topLeftBaselineFromBodyTopMm: 6.75,
  // Die unteren Ecken lagen bis zum 2. Oktober 2026 auf geerbten 2 mm, also im schwarzen Band
  // (y 23…26). Übertragen von G.1.2 (`formation/foot-band`, Grundlinie 5 mm über der
  // Unterkante); als abgeleitet notiert in `noteFootBandCornerLabels()` (derive/label-zones.ts).
  bottomLabelBaselineFromBodyBottomMm: 5,
};

/**
 * Die taktische Formation trägt zusätzlich die vermessene Zone oben links (Anhang F). Ein eigenes
 * Profilobjekt und keine Ergänzung an `rectBodyProfile`: das teilen sich zehn Körperformen, und
 * für neun davon ist diese Grundlinie unvermessen.
 */
const formationProfile: LayoutProfile = {
  ...rectBody(8),
  // I.1.17/I.1.18: der mittige Lauf steht auf y=10,0 mm bei der 1…31 × 6…26-mm-Hülle.
  // Damit ist die Grundlinie als körperrelativer Abstand vermessen; die konkrete Zahl bleibt
  // wie bei den Landfahrzeugen im Rezept und wird nicht zum neuen Profilstandard.
  allowsCenterBaselineOverride: true,
  allowsCenterBoxMarginOverride: true,
  /**
   * **Ein vermessener Anker des mittigen Laufs (ESZ-18, C.1.5).** „FZ-“ steht links in der
   * Formation: Tintenkanten x 2,6137…11,6804 (Mitte 7,147), Grundlinie y 18,0 (8 mm über der
   * Unterkante), Versalhöhe 4,8694 wie der Normlauf. Der Anker 7,0 (6 mm ab der linken
   * Körperkante) ist aus dem Rasterabgleich gewählt (0,38 % Fläche; 5,95 und 6,05 gleich gut),
   * die Tintenmitte liegt wegen der Laufweite der Katalogschrift nicht genau auf ihm.
   */
  allowsCenterAnchorOverride: true,
  measuredCenterAnchorsFromBodyLeftMm: [6] as const,
  measuredBodyBoundsMm: { minX: 1, minY: 6, maxX: 31, maxY: 26 },
  topLeftBaselineFromBodyTopMm: 5,
  bottomCenterBaselineFromBodyBottomMm: 2,
};

const formationFootBandProfile: LayoutProfile = {
  ...formationProfile,
  allowsCenterBaselineOverride: undefined,
  allowsCenterBoxMarginOverride: undefined,
  measuredBodyBoundsMm: undefined,
  // G.1.2: DLRG-Grundlinie 21 mm bei Körperunterkante 26 mm.
  bottomLabelBaselineFromBodyBottomMm: 5,
  openTopWhenHeadlessAndUnlabelled: true,
};

/**
 * F.2-Landfahrzeuge mit normaler oder gebänderter Hülle: obere Grundlinie 6,75 mm unter der
 * Körperoberkante. Das Kapitel-1-Grundzeichen selbst trägt keinen Lauf; der Wert wird nur
 * erreicht, wenn ein SymbolSpec die Zone ausdrücklich belegt.
 *
 * Gemessen ist die 6,75 an F.2.1 bis F.2.5 (Grundlinie 12,5 bei Oberkante 5,75), und diese
 * Zeichen tragen alle die Fassung `plain-wheel-pair`. An der normalen und der gebänderten Hülle
 * ist der Wert übertragen, nicht abgelesen: der Rumpf ist derselbe (x = 1…31, y = 5,75…26).
 */
const vehicleLandProfile: LayoutProfile = {
  ...rectBody(8),
  allowsCenterBaselineOverride: true,
  /**
   * **Zwei vermessene Anker des mittigen Laufs (LFH-786, C.2.25).** Beide „P“ stehen nicht auf
   * der Körpermitte 16, sondern rechts davon. Kalibriert an C.1.8, wo dasselbe „P“ in derselben
   * Referenzschrift auf dem bekannten Anker 16 (Körpermitte der Formation) steht: dort liegt der
   * Stamm bei x 14,6032 und die Tintenmitte 0,1803 mm rechts des Ankers (das „P“ ist mit dem
   * Bauch rechts asymmetrisch).
   *
   * - **21,3** — C.2.25 Hauptdarstellung, „P“ unter der kleinen Zange: Versalhöhe 2,9192
   *   (C.1.8: 4,8694, Maßstab 0,5995), Grundlinie y 23,0 = 3,0 über der Unterkante 26,0, Stamm bei
   *   x 21,4615, Tinte bis 23,3527. Anker = 21,4615 + (16 − 14,6032) × 0,5995 = 22,2989, also
   *   21,2989 ab der Körperkante 1, auf 0,01 wie am Anhänger. Verworfen: die reine Tintenmitte wie
   *   bei I.2.5 (22,4071, also 21,41) — sie übersähe die Asymmetrie des Einzelbuchstabens, die bei
   *   „Tauchen“ fast herausfällt, hier aber 0,108 mm ausmacht.
   * - **15,5** — C.2.25#alternative, „P“ im Normgrad 4,8694 auf Grundlinie y 24,0 (2,0 über der
   *   Unterkante): deckungsgleich mit dem C.1.8-„P“, um (+0,5002 | −1,9998) verschoben, Stamm bei
   *   x 15,1034. Anker also 16,5002, ab der Körperkante 15,5.
   *
   * Die Grundlinien 3 und 2 laufen über `allowsCenterBaselineOverride`; eine geschlossene
   * Grundlinienliste führt das Landfahrzeug nicht (N.1.3 setzt 6,5).
   */
  allowsCenterAnchorOverride: true,
  measuredCenterAnchorsFromBodyLeftMm: [21.3, 15.5] as const,
  measuredBodyBoundsMm: { minX: 1, minY: 5.75, maxX: 31, maxY: 26 },
  topLeftBaselineFromBodyTopMm: 6.75,
  topLeftLines: { baselinesFromBodyTopMm: [6.75, 10.75], capHeightMm: 2.919225 },
};

const footBandVehicleLandProfile: LayoutProfile = {
  ...vehicleLandProfile,
  // Wie am Anhänger mit Fußband: unten links/rechts über dem Band, übertragen von G.1.2.
  bottomLabelBaselineFromBodyBottomMm: 5,
  allowsCenterBaselineOverride: undefined,
  allowsCenterAnchorOverride: undefined,
  measuredCenterAnchorsFromBodyLeftMm: undefined,
  topLeftLines: undefined,
};

/**
 * F.2-Landfahrzeuge: Grundlinie 12,5 mm und die zweizeilige F.2.8-Zone.
 *
 * **Benannte Ausnahme (LFH-597): zwei obere Lagen an derselben Fassung.** Der einzeilige Lauf
 * steht 6,75 mm unter der Körperoberkante, die erste von zwei Zeilen 5,79 mm. Beide Zahlen sind
 * an dieser Fassung gemessen, keine ist geerbt: die 6,75 an den sechs einzeiligen Läufen aus
 * F.2.1 bis F.2.5 (`KTW`, `N-KTW_B`, `2`, `RTW`, `NEF`, `NAW`), die 5,79 an F.2.8. Die Referenz
 * führt also zwei Lagen; der zweizeilige Satz rückt 0,96 mm nach oben und setzt kleiner
 * (Versalhöhe 2,43 statt 2,92). Die Grundlinie steht deshalb hier ausdrücklich, obwohl sie dem
 * Landfahrzeugprofil gleicht.
 */
const plainWheelVehicleLandProfile: LayoutProfile = {
  ...vehicleLandProfile,
  allowsCenterBaselineOverride: undefined,
  allowsCenterAnchorOverride: undefined,
  measuredCenterAnchorsFromBodyLeftMm: undefined,
  // F.2.1–F.2.5: einzeiliger Lauf auf Grundlinie 12,5 mm.
  topLeftBaselineFromBodyTopMm: 6.75,
  // F.2.8: Grundlinien 11,54/15,07 mm; gemeinsame Versalhöhe 2,43 mm.
  topLeftLines: { baselinesFromBodyTopMm: [5.79, 9.32], capHeightMm: 2.43 },
};

const invertedHullVehicleLandProfile: LayoutProfile = {
  ...vehicleLandProfile,
  allowsCenterBaselineOverride: undefined,
  allowsCenterAnchorOverride: undefined,
  measuredCenterAnchorsFromBodyLeftMm: undefined,
  measuredBodyBoundsMm: undefined,
  // N.1.1: Die Unterkante des umgekehrten Rumpfs liegt an den Ecken bei 25,75 mm, die Kette aber
  // wie im Regelfall mit Mittellinie 26,0…30,5 mm (Außenkante 25,75, Innenkante 26,25). Die Zone
  // beginnt deshalb 0,25 mm unter der Körperunterkante.
  chassisTopBelowBaseBottomMm: 0.25,
};

/** Das Kapitel-1-Luftfahrzeug belegt keine Beschriftungszone. */
const vehicleAirProfile: LayoutProfile = {
  ...rectBody(8),
};

/** F.2.6/F.2.7: dieselbe absolute ITH-Grundlinie y=6 am auf y=6 angehobenen Rumpf. */
const raisedVehicleAirProfile: LayoutProfile = {
  ...rectBody(8),
  measuredBodyBoundsMm: { minX: 1.01, minY: 6.0001, maxX: 30.9894, maxY: 20.9898 },
  aboveLeftBaselineFromBodyTopMm: 0,
  aboveLeftAnchorFromBodyLeftMm: -0.01,
  surfaceLabels: {
    baselineFromBodyBottomMm: 8.01,
    rightAnchorFromBodyRightMm: 0.01,
  },
  // Der reale Katalogpfad spannt 1,0100…30,9894 × 6,0001…20,9898 mm auf.
  bottomRightMetricsBounds: { widthMm: 29.9794, heightMm: 14.9897 },
};

const fixedWingVehicleAirProfile: LayoutProfile = {
  ...rectBody(8),
  measuredBodyBoundsMm: { minX: 1.01, minY: 6.0001, maxX: 30.9894, maxY: 20.9898 },
  topLeftBaselineFromBodyTopMm: 7,
  requiresTopLeftMetrics: true,
  aboveLeftBaselineFromBodyTopMm: -1,
  aboveLeftAnchorFromBodyLeftMm: -0.01,
};

const raisedVehicleWaterProfile: LayoutProfile = {
  ...rectBody(6.9896),
  belowRight: {
    baselineFromBodyBottomMm: 4.01,
    anchorFromBodyRightMm: 0.5618,
    ink: 'organization',
  },
};

/** I.3.5 bis I.3.7: 7,9900 mm über der separat gemessenen Rumpfunterkante. */
const insetVehicleWaterProfile: LayoutProfile = rectBody(7.99);

/**
 * Verkleinert das gedrehte Quadrat von oben und hält die Unterkante.
 * Belegt an D.3.7: halbe Diagonale 15 → 13 mm, Mittelpunkt 16 → 18 mm, Unterkante bleibt 31 mm.
 */
const rotatedSquareProfile: LayoutProfile = {
  id: 'rotated-square-body',
  defaultAnchorMm: 1,
  // Unvermessen: kein Zeichen des Bestands beschriftet ein gedrehtes Quadrat mittig. Der Normwert
  // steht hier, damit die Zahl nicht fehlt — er ist keine Messung an dieser Körperform.
  centerBaselineFromBodyBottomMm: 8,
  bottomLabelBaselineFromBodyBottomMm: 2,
  place(body, headBottomMm) {
    if (headBottomMm === null) return body;
    if (body.type !== 'rect' || body.transform?.rotate === undefined) {
      throw new Error('Profil "rotated-square-body" erwartet ein gedrehtes rect als Körper.');
    }
    const bounds = boundsOfMm(body);
    const bottom = bounds.maxY;
    const apex = Math.max(this.defaultAnchorMm, headBottomMm + HEAD_GAP_MM);
    const halfDiagonal = (bottom - apex) / 2;
    const centerY = apex + halfDiagonal;
    const side = halfDiagonal * Math.SQRT2;
    const centerX = (bounds.minX + bounds.maxX) / 2;

    return {
      ...body,
      x: centerX - side / 2,
      y: centerY - side / 2,
      width: side,
      height: side,
      transform: { rotate: { ...body.transform.rotate, cx: centerX, cy: centerY } },
    };
  },
};

/** I.5.1: die kompakte, zentrierte 26-mm-Personraute (Hülle 3…29 mm). */
const compactPersonDiamondProfile: LayoutProfile = {
  ...rotatedSquareProfile,
  measuredBodyBoundsMm: { minX: 3, minY: 3, maxX: 29, maxY: 29 },
};

/**
 * I.5.2/I.5.3: dieselbe Raute, nur 2 mm abgesenkt (Hülle 3/5 bis 29/31 mm).
 * Die oberhalb liegende Beschriftungszone bleibt als bestehender Metrikvertrag je Rezept
 * überschreibbar; ihre Defaultwerte ergeben Anker (1|3,5) mm.
 */
const loweredCompactPersonDiamondProfile: LayoutProfile = {
  ...rotatedSquareProfile,
  measuredBodyBoundsMm: { minX: 3, minY: 5, maxX: 29, maxY: 31 },
  aboveLeftAnchorFromBodyLeftMm: -2,
  aboveLeftBaselineFromBodyTopMm: -1.5,
};

/**
 * Kreiskörper mit Kopfzone ist in der Referenz nicht belegt — und das ist seit dem 18. August 2026
 * ein **gemessenes Negativ** und kein offener Platzhalter. Über alle 661 Referenzdateien gezählt,
 * mit einem eigenen Pfadparser und ohne Abtastung:
 *
 * - 109 Dateien tragen eine Marke von 3 mm Mittelliniendurchmesser mit Mittelpunkt oberhalb
 *   y = 8 mm, also im Kopfzonenraster — 80 zeichnen sie als Pfad, 43 als `<circle>`-Element,
 *   und 14 Dateien führen **beide** Formen, was die Vereinigung auf 109 bringt (80 + 43 − 14).
 *   Wer nur nach `<path>` sucht, sieht 80 und übersieht 29 — dieselbe Falle, die die E-c-Notiz
 *   für die Kopfmarken von E.1.33 bis E.1.35 benennt (Nachzählung vom 18. August 2026);
 * - 36 Dateien tragen einen echten Kreiskörper (geschlossener Subpfad nur aus Kubiken,
 *   quadratische Hülle mit 22 bis 31 mm Kantenlänge, kreisförmig auf 0,05 mm);
 * - **die Schnittmenge ist leer.**
 *
 * Der Unterschied zwischen „nicht belegt" und „gemessen leer" ist der Grund, warum diese Zahlen
 * hier stehen: das erste lädt zum Nachschauen ein, das zweite hält fest, dass nachgeschaut wurde.
 * Ein gedrehtes Quadrat hat dieselbe quadratische Hülle wie ein Kreis; die Kreisförmigkeit ist
 * deshalb geprüft und nicht aus der Hülle geschlossen — ohne diese Prüfung erschienen die acht
 * `D.3.x`-Zeichen mit Rautenkörper fälschlich als Schnittmenge.
 *
 * Der Radienzensus derselben Zählung gehört daneben, weil er eine zweite Frage offen zeigt:
 * 32 Kreise mit r 12,25 mm und sechs mit r 11,75 mm (Ringpaare zur Mittellinie r 12,0), dazu
 * je einer mit r 13,75 und 14,24 (Ringpaar zur Mittellinie r 14,0 — `1.6_Funktionsstelle.svg`,
 * das `post` deckt). Ein aus `post` zusammengesetztes Zeichen läge damit gegen jede Referenzdatei
 * mit Kreiskörper 2 mm zu groß. Die Regel zwischen 12 und 14 ist nicht vermessen; sie ist ein
 * eigenes Ticket.
 */
const circleBodyProfile: LayoutProfile = {
  id: 'circle-body',
  defaultAnchorMm: 2,
  // Unvermessen und seit dem 2. Oktober 2026 auch unbenutzt: `compose()` setzt den mittigen Lauf
  // am Kreis ohne vermessenen Override mit der Versalmitte auf die Kreismitte
  // (`circleCenterBaselineFromBodyBottomMm`, D.2.3 bis D.2.5). Die Zahl steht, damit das Feld
  // nicht fehlt.
  centerBaselineFromBodyBottomMm: 8,
  bottomLabelBaselineFromBodyBottomMm: 2,
  // Übertragen von G.3.5 (2. Oktober 2026, `derive/circle.ts`): unten mittig 6 mm über der
  // Unterkante in der Körpertinte, rechts unterhalb 1 mm unter und 3 mm rechts der Hülle schwarz
  // auf der Oberfläche. Vermessen sind beide nur am gebänderten Kreis.
  bottomCenterBaselineFromBodyBottomMm: 6,
  belowRight: {
    baselineFromBodyBottomMm: 1,
    anchorFromBodyRightMm: 3,
    ink: 'black',
  },
  // Das gemessene Negativ oben bleibt bestehen; seit dem 2. Oktober 2026 wird die Lage abgeleitet
  // statt abgelehnt: verschieben wie C.1.1, sonst von oben verkleinern wie D.3.7.
  place(body, headBottomMm) {
    if (headBottomMm === null) return body;
    return placeCircleUnderHead(body, headBottomMm, HEAD_GAP_MM);
  },
};

/**
 * Die Funktionsstelle selbst (1.6): Den Lauf oben links setzt sie innen auf die Kreissehne, weil
 * links oben außerhalb des 14-mm-Kreises kein Platz bleibt (`circleCornerRuns`). Die Grundlinie
 * steht hier, damit die Zone als belegt gilt; Anker und Box rechnet `compose()` am Kreis.
 */
const postProfile: LayoutProfile = {
  ...circleBodyProfile,
  topLeftBaselineFromBodyTopMm: circleInnerTopLeftBaselineFromBodyTopMm(14),
  // G.3.5 setzt „Bw“ auf (31|29); an der Hülle 2…30 bliebe x 33 außerhalb der Fläche. Der Anker
  // bleibt absolut auf 31.
  belowRight: {
    baselineFromBodyBottomMm: 1,
    anchorFromBodyRightMm: 1,
    ink: 'black',
  },
};

/**
 * Die Kreislabels aus F.3 sind keine Ableitung des 14-mm-`post`-Profils. Ihre Grundlinien sind
 * unmittelbar an F.3.3/F.3.4 beziehungsweise F.3.5 gemessen und liegen teilweise außerhalb der
 * Kreisfläche. Ihre Tinte folgt wie bei allen Körperlabels privat aus `bodyLabelInk()`; da
 * `validateSpec()` beide Kreisfassungen an die weiße HiOrg-Fläche bindet, ergibt das schwarz.
 */
const circle12Profile: LayoutProfile = {
  ...circleBodyProfile,
  topLeftBaselineFromBodyTopMm: 1.000254,
  // D.2.3/D.2.4: „M“ und „L“ auf Grundlinie 19 bei Kreisunterkante 28, Versalhöhe 7,30.
  allowsCenterBaselineOverride: true,
  measuredCenterBaselineOverridesMm: [9] as const,
  measuredBodyBoundsMm: { minX: 4, minY: 4, maxX: 28, maxY: 28 },
};

const raisedGableCircle12Profile: LayoutProfile = {
  ...circleBodyProfile,
  topLeftBaselineFromBodyTopMm: -0.999746,
  // D.2.5: „LtS“ auf Grundlinie 22 bei Kreisunterkante 30, Versalhöhe 7,30.
  allowsCenterBaselineOverride: true,
  measuredCenterBaselineOverridesMm: [8] as const,
  measuredBodyBoundsMm: { minX: 4, minY: 6, maxX: 28, maxY: 30 },
};

const raisedCircleOneMmProfile: LayoutProfile = {
  ...circleBodyProfile,
  // Übertragen von F.3.3 (2. Oktober 2026): derselbe Lauf außerhalb oben links, gegen die um
  // 1 mm angehobene Hülle gerechnet.
  topLeftBaselineFromBodyTopMm: 1.000254,
  surfaceLabels: {
    baselineFromBodyBottomMm: 4,
    leftAnchorFromBodyLeftMm: -3,
    rightAnchorFromBodyRightMm: 3,
  },
  // Rechts unterhalb liegt hier der Streifen der Oberflächenläufe (N.2.3); die von G.3.5
  // übertragene Zone stieße auf sie und entfällt.
  belowRight: undefined,
  // Der Kreis weicht einer Kopfzone nicht nach unten aus: darunter stehen die Oberflächenläufe.
  place(body, headBottomMm) {
    if (headBottomMm === null) return body;
    return placeCircleUnderHead(body, headBottomMm, HEAD_GAP_MM, boundsOfMm(body).maxY);
  },
};

const footBandCircle12Profile: LayoutProfile = {
  ...circleBodyProfile,
  // Übertragen von F.3.3 (2. Oktober 2026): dieselbe Hülle wie der 12-mm-Kreis.
  topLeftBaselineFromBodyTopMm: 1.000254,
  // G.3.5: Diesel auf y=22, Bw rechts außen auf (31|29), Körperhülle 4…28 mm.
  bottomCenterBaselineFromBodyBottomMm: 6,
  // G.3.5: Der in Pfade umgewandelte Diesel-Lauf ist in der Referenz schwarz, nicht weiss.
  bottomCenterInk: 'black',
  belowRight: {
    baselineFromBodyBottomMm: 1,
    anchorFromBodyRightMm: 3,
    ink: 'black',
  },
};
/**
 * Die drei abgeleiteten Fassungen der Funktionsstelle (`CIRCLE_VARIANT_PAIRS`, 2. Oktober 2026).
 * Körper und Zonen sind von den 12-mm-Fassungen übertragen; siehe `POST_VARIANT_BODIES`.
 */
const postRaisedGableProfile: LayoutProfile = {
  ...raisedGableCircle12Profile,
  allowsCenterBaselineOverride: undefined,
  measuredCenterBaselineOverridesMm: undefined,
  measuredBodyBoundsMm: undefined,
};

const postRaisedCircleOneMmProfile: LayoutProfile = {
  ...raisedCircleOneMmProfile,
  topLeftBaselineFromBodyTopMm: circleInnerTopLeftBaselineFromBodyTopMm(13),
  // N.2.3 setzt die Läufe absolut auf x 1 und 31, Grundlinie 31; gegen die Hülle 3…29 × 1…27.
  surfaceLabels: {
    baselineFromBodyBottomMm: 4,
    leftAnchorFromBodyLeftMm: -2,
    rightAnchorFromBodyRightMm: 2,
  },
};

const postFootBandProfile: LayoutProfile = {
  ...footBandCircle12Profile,
  topLeftBaselineFromBodyTopMm: circleInnerTopLeftBaselineFromBodyTopMm(14),
  // G.3.5 setzt „Bw“ auf (31|29) bei Hülle 4…28; an der Hülle 2…30 bliebe x 33 außerhalb der
  // Fläche. Der Anker bleibt absolut auf 31, die Grundlinie 1 mm unter dem Körper.
  belowRight: {
    baselineFromBodyBottomMm: 1,
    anchorFromBodyRightMm: 1,
    ink: 'black',
  },
};

const PROFILES: Record<SymbolKind, LayoutProfile> = {
  formation: formationProfile,
  // Die drei Körperformen ohne Kapitel-1-Abschnitt. `rectBodyProfile` und kein eigenes Profil:
  // sein `place` greift **nur** mit Kopfzone, und keine der drei kann eine tragen — `validateSpec`
  // lehnt eine Stärkeangabe an allem außer `formation` und `person` ab (`strength-requires-unit`).
  // Kein Zeichen des Anhangs E.2 trägt überhaupt eine Kopfzone (selbst nachgesehen an allen 31).
  // Ohne Kopfzone gibt `place` den Körper unverändert zurück; `defaultAnchorMm` bleibt damit
  // unerreichbar und ist für diese drei keine Behauptung.
  trailer: trailerProfile,
  // 7,5004 gemessen an E.2.15 (Grundlinie 17,0000 bei Körperunterkante 24,5004) — n = 1. Das ist
  // ein **Wert** in einem stehenden Mechanismus und kein eigener Mechanismus; die Fallzahlregel
  // des Projekts trifft ihn nicht.
  'swap-loader-vehicle': rectBody(7.5),
  // 12,9999 gemessen an E.2.26 (Grundlinie 17,0000 bei Körperunterkante 29,9999) — n = 1.
  'upright-rectangle': rectBody(13),
  'vehicle-land': vehicleLandProfile,
  'vehicle-air': vehicleAirProfile,
  // 6,9896 gemessen an E.2.28 bis E.2.31 (Grundlinie 16,0002 bei Körperunterkante 22,9898).
  // Gilt hier für **beide** Zeichnungen der Art: der Rumpf aus Kapitel 1 trägt im gesamten
  // Bestand keinen mittigen Lauf, für ihn ist keine der beiden Zahlen gemessen.
  'vehicle-water': rectBody(6.9896),
  building: rectBodyProfile,
  container: rectBodyProfile,
  area: rectBodyProfile,
  measure: rectBodyProfile,
  hazard: rectBodyProfile,
  point: rectBodyProfile,
  event: rectBodyProfile,
  'spontaneous-helper': rectBodyProfile,
  person: rotatedSquareProfile,
  post: postProfile,
  'circle-12': circle12Profile,
  // F.3.15/F.3.16 tragen weder Kopf- noch Labelzone. Wie bei den übrigen eigenständigen
  // Rechteckkörpern bleibt `place()` ohne Kopfzone identisch; ein neues Profil wäre unbelegt.
  'reduced-house': rectBodyProfile,
  // Die acht Behälterformen aus Kapitel 5.1 (ESZ-117). Keine ihrer Dateien trägt einen Lauf,
  // eine Kopf- oder eine Labelzone; der Normfall des Rechteckkörpers ist für sie übertragen,
  // nicht gemessen. Wie bei der reduzierten Hauskontur wäre ein eigenes Profil unbelegt.
  'roll-off-loader': rectBodyProfile,
  'swap-container-carrier': rectBodyProfile,
  'roll-off-trailer': rectBodyProfile,
  'swap-container-trailer': rectBodyProfile,
  'roll-off-container': rectBodyProfile,
  'swap-container': rectBodyProfile,
  'swap-body': rectBodyProfile,
  'wheeled-container': rectBodyProfile,
  // Die Zweiräder 3.7/3.8 (ESZ-142) tragen in keiner Referenzdatei einen Lauf oder eine Kopfzone.
  // Wie am Ereignis, dem anderen offenen Körper, gilt der Normfall des Rechteckkörpers als
  // übertragen; die Beschriftungszonen leitet `derive/label-zones.ts` ab.
  'two-wheeler': rectBodyProfile,
  'motorized-two-wheeler': rectBodyProfile,
};

function variantProfile(kind: SymbolKind, variant: BodyVariantId | undefined): LayoutProfile | undefined {
  if (kind === 'person' && variant === 'compact-person-diamond-26mm') {
    return compactPersonDiamondProfile;
  }
  if (kind === 'person' && variant === 'compact-person-diamond-26mm-lowered-2mm') {
    return loweredCompactPersonDiamondProfile;
  }
  if (kind === 'formation' && variant === 'foot-band') return formationFootBandProfile;
  if (kind === 'vehicle-air' && variant === 'raised-hull') return raisedVehicleAirProfile;
  if (kind === 'vehicle-air' && variant === 'fixed-wing-hull') return fixedWingVehicleAirProfile;
  if (kind === 'vehicle-water' && variant === 'raised-hull') return raisedVehicleWaterProfile;
  if (kind === 'vehicle-land' && variant === 'plain-wheel-pair') {
    return plainWheelVehicleLandProfile;
  }
  if (kind === 'vehicle-land' && variant === 'foot-band') return footBandVehicleLandProfile;
  if (kind === 'trailer' && variant === 'foot-band') return footBandTrailerProfile;
  if (kind === 'vehicle-land' && variant === 'inverted-hull-track') {
    return invertedHullVehicleLandProfile;
  }
  if (kind === 'vehicle-water' && variant === 'inset-hull') return insetVehicleWaterProfile;
  if (kind === 'circle-12' && variant === 'raised-gable') return raisedGableCircle12Profile;
  if (kind === 'circle-12' && variant === 'raised-circle-1mm') return raisedCircleOneMmProfile;
  if (kind === 'circle-12' && variant === 'foot-band') return footBandCircle12Profile;
  if (kind === 'post' && variant === 'raised-gable') return postRaisedGableProfile;
  if (kind === 'post' && variant === 'raised-circle-1mm') return postRaisedCircleOneMmProfile;
  if (kind === 'post' && variant === 'foot-band') return postFootBandProfile;
  // Abgeleitete Paare (Entscheidung vom 2. Oktober 2026): Grundart ohne Einzelmessungen.
  return derivedVariantProfile(kind, variant, PROFILES[kind]);
}

/**
 * Das Layoutprofil einer Art und Variante. Eine Variante ohne eigenes Profil erhält das Profil
 * ihrer Grundart — das braucht `validateSpec`, das auch unbelegte Paare befragt, um sie mit Regel
 * abzulehnen. **Gezeichnet** wird ein solches Paar nie: `compose()` verlangt über
 * `hasVariantProfile()` ein eigenes Profil, sonst erbte die Variante still fremde Zonenwerte.
 */
export function profileFor(kind: SymbolKind, variant?: BodyVariantId): LayoutProfile {
  return variantProfile(kind, variant) ?? PROFILES[kind];
}

/** Ob diese Variante ein eigenes Profil führt (ohne Variante: immer). */
export function hasVariantProfile(kind: SymbolKind, variant?: BodyVariantId): boolean {
  return variant === undefined || variantProfile(kind, variant) !== undefined;
}
