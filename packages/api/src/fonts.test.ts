import { readFileSync } from 'node:fs';

import { draw, encodeSignParam, renderSvg } from '@einsatzzeichen/core';
import type { Sign } from '@einsatzzeichen/schema';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { embedFonts, type FontFiles } from './fonts.js';
import { handle } from './index.js';
import { TEST_ORIGIN, softPasskey, testEnv } from './testing.js';

const font = (name: string) => new Uint8Array(readFileSync(new URL(`../../core/fonts/${name}.woff2`, import.meta.url)));
const FONTS: FontFiles = { '400': font('text-regular'), '500': font('text-medium'), '700': font('text-bold'), '500-italic': font('text-medium-italic') };
const WITH_TEXT: Sign = { kind: 'formation', organization: 'thw', head: 'gruppe', text: { center: 'B', bottomRight: 'THW' } } as Sign;
const WITHOUT_TEXT: Sign = { kind: 'formation', organization: 'feuerwehr', head: 'gruppe' } as Sign;

describe('Zeichenschrift im SVG (ESZ-176)', () => {
  it('bettet nur den genutzten Schnitt ein, als @font-face am Anfang', () => {
    const svg = embedFonts(renderSvg(draw(WITH_TEXT).drawing), FONTS);
    const faces = [...svg.matchAll(/@font-face\{[^}]*font-weight:(\d+);font-style:(\w+)\}/gu)].map((match) => `${match[1]}/${match[2]}`);
    expect(faces).toEqual(['500/normal']);
    expect(svg).toMatch(/^<svg[^>]*><style>@font-face\{font-family:'Einsatzzeichen Sans';src:url\(data:font\/woff2;base64,d09GMg/u);
  });

  it('lässt ein Zeichen ohne Text unverändert', () => {
    const plain = renderSvg(draw(WITHOUT_TEXT).drawing);
    expect(embedFonts(plain, FONTS)).toBe(plain);
  });
});

describe('render.svg mit Schrift', () => {
  let env: ReturnType<typeof testEnv>;
  let token: string;

  beforeEach(async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(Response.json({ success: true }))));
    env = testEnv();
    const headers = { origin: TEST_ORIGIN, 'content-type': 'application/json' };
    const base = 'https://api.example.test/v1/account';
    const options = (await (await handle(new Request(`${base}/register/options`, { method: 'POST', headers, body: '{"turnstile":"ok"}' }), env)).json()) as {
      options: { challenge: string; user: { id: string } };
      challengeToken: string;
    };
    const response = await (await softPasskey()).register(options.options);
    const created = await handle(new Request(`${base}/register`, { method: 'POST', headers, body: JSON.stringify({ challengeToken: options.challengeToken, response }) }), env);
    ({ token } = (await created.json()) as { token: string });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const url = (extra = '') => `https://api.example.test/v1/render.svg?sign=${encodeURIComponent(encodeSignParam(WITH_TEXT))}&key=${token}${extra}`;

  it('bettet die Schrift ein, außer mit font=none', async () => {
    const embedded = await (await handle(new Request(url()), env, new Date(), FONTS)).text();
    expect(embedded).toContain('@font-face');
    const without = await (await handle(new Request(url('&font=none')), env, new Date(), FONTS)).text();
    expect(without).not.toContain('@font-face');
    expect((await handle(new Request(url('&font=ja')), env, new Date(), FONTS)).status).toBe(400);
  });

  it('erlaubt im SVG Schriften aus data:, sonst nichts von außen', async () => {
    const response = await handle(new Request(url()), env, new Date(), FONTS);
    expect(response.headers.get('content-security-policy')).toBe("default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:");
  });
});
