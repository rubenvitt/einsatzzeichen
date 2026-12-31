import { releaseBlockers, sortedDomainReviewOpenByArea } from '@einsatzzeichen/conformance';
import { areaOf, sectionOf } from './snapshot-sections.js';
import type { CoverageSummary } from './snapshot.js';

/**
 * Zwei Sichten auf `releaseBlockers()`: die flache Liste der offenen Punkte und dieselben Punkte
 * nach Bereich gezählt. Beide Male geht es um dieselbe Auswahlentscheidung — was ein offener Punkt
 * der Freigabe ist und was nicht —, und die steht deshalb in einer Datei.
 */

/**
 * Die offenen Punkte aus `releaseBlockers()`, je Schlüssel eine Zeile. Nicht darin: die
 * Gate-Verstöße aus `checkCoverage().violations` — die sind Fehler des Katalogs und nicht offene
 * Punkte der Freigabe; ihre Detailtexte nennen zudem Referenzdateien.
 *
 * Die Detailtexte stehen auf „Stand der Prüfung“ als „{Anzahl} × {Text}“, deshalb als kurze
 * Nennform in den Wörtern der Zeichenseiten (ESZ-177): Eintrag, Quelle, Zeichenprofil, fachlich
 * noch nicht geprüft, mit Abweichung.
 */
export function blockerRows(): CoverageSummary['blockers'] {
  const blockers = releaseBlockers();
  const groups: Array<[kind: string, keys: readonly string[], detail: string]> = [
    ['manifest-review-offen', blockers.domainReviewOpen, 'Eintrag fachlich noch nicht geprüft'],
    ['manifest-abweichung', blockers.domainReviewDeviations, 'Eintrag fachlich mit Abweichung'],
    ['quellen-review-offen', blockers.sourceDomainReviewOpen, 'Quelle fachlich noch nicht geprüft'],
    ['quellen-abweichung', blockers.sourceDomainReviewDeviations, 'Quelle fachlich mit Abweichung'],
    ['profil-review-offen', blockers.profileDomainReviewOpen, 'Zeichenprofil fachlich noch nicht geprüft'],
    ['profil-abweichung', blockers.profileDomainReviewDeviations, 'Zeichenprofil fachlich mit Abweichung'],
    ['ohne-testnachweis', blockers.withoutTestEvidence, 'Vorgeschriebener Testnachweis fehlt'],
    ['umfang-ohne-eintrag', blockers.uncoveredScope, 'Kapitel gehört zum Umfang, hat aber keinen Eintrag'],
  ];
  return groups.flatMap(([kind, keys, detail]) => keys.map((key) => ({ kind, key, detail })));
}

export function openDomainReviewsByArea(): CoverageSummary['openDomainReviewsByArea'] {
  const blockers = releaseBlockers();
  return sortedDomainReviewOpenByArea(blockers.domainReviewOpenByArea).map(([area, count]) => ({
    area,
    count,
    keys: blockers.domainReviewOpen.filter((key) => areaOf(sectionOf(key)) === area),
  }));
}
