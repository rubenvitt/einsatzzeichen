import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import react from '@astrojs/react';

const PACKAGE_IDS = ['schema', 'core', 'conformance', 'react', 'web-component', 'maplibre', 'qgis'];

const pkg = (name) => fileURLToPath(new URL(`../${name}/src/index.ts`, import.meta.url));
const pkgSrc = (name) => fileURLToPath(new URL(`../${name}/src/`, import.meta.url));

/**
 * Aliase in Listenform statt als Objekt: Vite/Rollup vergleicht Objektschlüssel als Präfix, damit
 * würde `@einsatzzeichen/conformance/src/recipes.js` zu `../conformance/src/index.ts/src/recipes.js`
 * verstümmelt (belegt im Setup-Spike, Spec §5.3). Die erste Regel bedient Subpfade auf die
 * Paketquellen, die zweite den Paketindex — exakt, nicht als Präfix.
 */
/** Die Subpfade von `core` (ESZ-149), wie `publishConfig.exports` sie führt; exakt wie der Paketindex. */
const CORE_SUBPATHS = {
  exact: 'exact.ts',
  sketch: 'sketch/index.ts',
  blocks: 'blocks/index.ts',
  gates: 'gates.ts',
  catalog: 'catalog/index.ts',
};

const workspaceAliases = [
  ...Object.entries(CORE_SUBPATHS).map(([subpath, file]) => ({
    find: new RegExp(`^@einsatzzeichen/core/${subpath}$`),
    replacement: `${pkgSrc('core')}${file}`,
  })),
  ...PACKAGE_IDS.map((name) => ({
    find: new RegExp(`^@einsatzzeichen/${name}/src/(.*)$`),
    replacement: `${pkgSrc(name)}$1`,
  })),
  ...PACKAGE_IDS.map((name) => ({
    find: new RegExp(`^@einsatzzeichen/${name}$`),
    replacement: pkg(name),
  })),
];

export default defineConfig({
  site: 'https://einsatzzeichen.rubeen.dev', // echter Host: Canonical, Sitemap und OG (LFH-501)
  // Die Dokumentation ist unter `/docs/…` gezogen; die Wurzel gehört der Landingpage. Alte
  // Pfade bleiben als Weiterleitung erreichbar, damit gemerkte Links nicht ins Leere führen.
  redirects: {
    ...Object.fromEntries(
      [
        'anleitungen',
        'anleitungen/herunterladen',
        'anleitungen/qgis',
        'anleitungen/dokument-und-druck',
        'anleitungen/eigenes-zeichen',
        'anleitungen/software',
        ...PACKAGE_IDS.map((name) => `pakete/${name}`),
        'pakete/cli',
      ].map((path) => [`/${path}`, `/docs/${path}`]),
    ),
    '/grundlage': '/docs/grundlage',
    '/maplibre-lab': '/docs/maplibre-lab',
    '/coverage': '/docs/coverage',
    '/quickstart': '/docs/quickstart',
    '/explorer': '/docs/explorer',
    '/belege': '/docs/belege',
    // Zusammengelegt (ESZ-177): Anleitung und Werkzeug stehen jetzt auf einer Seite, die frühere
    // Seite „Sources & Diffs“ ist im Prüfstand aufgegangen.
    '/anleitungen/zeichen-finden': '/docs/explorer',
    '/docs/anleitungen/zeichen-finden': '/docs/explorer',
    '/anleitungen/karte': '/docs/maplibre-lab',
    '/docs/anleitungen/karte': '/docs/maplibre-lab',
    '/sources-und-diffs': '/docs/coverage',
    '/docs/sources-und-diffs': '/docs/coverage',
    // Bis 1.5 hieß das Prüfpaket `catalog` (LFH-571); gemerkte Links auf die alte Paketseite.
    '/pakete/catalog': '/docs/pakete/conformance',
    '/docs/pakete/catalog': '/docs/pakete/conformance',
  },
  integrations: [
    starlight({
      title: 'Einsatzzeichen',
      defaultLocale: 'root',
      locales: { root: { label: 'Deutsch', lang: 'de' } },
      // Die Zeichenschrift kommt aus core (LFH-832), wie bei jedem anderen Verbraucher auch.
      customCss: ['@einsatzzeichen/core/fonts/text.css', './src/styles/theme.css'],
      // Seitenaufrufe ohne Cookies (Liwan); für die übrigen Seiten in BaseLayout.
      head: [
        {
          tag: 'script',
          attrs: {
            type: 'module',
            src: 'https://puls.rubeen.dev/script.js',
            'data-entity': 'einsatzzeichen',
          },
        },
      ],
      // Eigener Seitenfuß: Starlights Vorgabefuß plus der KI-Hinweis aus Spec §3. Der frühere
      // Hero-Override ist mit der eigenständigen Landingpage (`src/pages/index.astro`) entfallen.
      components: {
        Footer: './src/components/Footer.astro',
        // Ein Kopf für die ganze Website (ESZ-179).
        Header: './src/components/starlight/Header.astro',
        MobileMenuFooter: './src/components/starlight/MobileMenuFooter.astro',
      },
      sidebar: [
        { label: 'Überblick', link: '/docs/' },
        {
          label: 'Zeichen nutzen',
          items: [
            { label: 'Übersicht', link: '/docs/anleitungen/' },
            { label: 'Zeichen finden', link: '/docs/explorer/' },
            { label: 'Alle Zeichen', link: '/zeichen/' },
            { label: 'Herunterladen', link: '/docs/anleitungen/herunterladen/' },
            { label: 'In Dokumente setzen und drucken', link: '/docs/anleitungen/dokument-und-druck/' },
            { label: 'Auf eine Karte legen', link: '/docs/maplibre-lab/' },
            { label: 'In QGIS verwenden', link: '/docs/anleitungen/qgis/' },
            { label: 'Selbst zusammensetzen', link: '/docs/anleitungen/eigenes-zeichen/' },
            { label: 'Wie verlässlich sind die Zeichen?', link: '/docs/grundlage/' },
          ],
        },
        {
          label: 'Zeichen lernen',
          items: [{ label: 'So ist ein Zeichen aufgebaut', link: '/docs/lernen/aufbau/' }],
        },
        {
          label: 'Entwickeln',
          items: [
            { label: 'Quickstart', link: '/docs/quickstart/' },
            { label: 'In eigene Software einbauen', link: '/docs/anleitungen/software/' },
            { label: 'Web-API', link: '/docs/anleitungen/web-api/' },
            { label: 'Prüfstand im Detail', link: '/docs/coverage/' },
            { label: 'Belege', link: '/docs/belege/' },
            { label: 'Pakete', items: [{ autogenerate: { directory: 'docs/pakete' } }] },
          ],
        },
      ],
    }),
    react(),
  ],
  vite: {
    resolve: {
      alias: workspaceAliases,
    },
  },
});
