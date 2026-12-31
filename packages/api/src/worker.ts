/**
 * Einstieg für Cloudflare (`main` in wrangler.jsonc): der Worker aus `index.ts` mit der
 * Zeichenschrift aus `core`, damit `render.svg` sie ins Bild einbetten kann. Die Schriften kommen
 * als Data-Module (Regel in wrangler.jsonc); Tests laden sie stattdessen von der Platte.
 */
import bold from '@einsatzzeichen/core/fonts/text-bold.woff2';
import mediumItalic from '@einsatzzeichen/core/fonts/text-medium-italic.woff2';
import medium from '@einsatzzeichen/core/fonts/text-medium.woff2';
import regular from '@einsatzzeichen/core/fonts/text-regular.woff2';

import { createWorker } from './index.js';

export default createWorker({ '400': regular, '500': medium, '700': bold, '500-italic': mediumItalic });
