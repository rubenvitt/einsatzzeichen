/**
 * Die drei Wege der Website. Kopf der eigenständigen Seiten (`BaseLayout.astro`) und Kopf der
 * Dokumentation (`components/starlight/Header.astro`) lesen dieselbe Liste, damit beide gleich
 * aussehen (ESZ-179).
 */
export const NAV = [
  { id: 'builder', label: 'Baukasten', href: '/builder/' },
  { id: 'zeichen', label: 'Zeichen', href: '/zeichen/' },
  { id: 'docs', label: 'Dokumentation', href: '/docs/' },
] as const;

export type NavId = (typeof NAV)[number]['id'];

/** Welcher Weg gehört zu diesem Pfad? `undefined` für Seiten ohne eigenen Eintrag. */
export function activeNav(pathname: string): NavId | undefined {
  return NAV.find((entry) => pathname.startsWith(entry.href))?.id;
}
