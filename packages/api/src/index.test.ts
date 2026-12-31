import { encodeSignParam } from '@einsatzzeichen/core';
import type { Sign } from '@einsatzzeichen/schema';
import { describe, expect, it } from 'vitest';

import worker, { MAX_SIGN_PARAM_LENGTH, handle } from './index.js';

const BASE = 'https://api.example.test';
const SIGN: Sign = { kind: 'formation', organization: 'feuerwehr', head: 'gruppe' } as Sign;

function get(path: string, init?: RequestInit): Response {
  return handle(new Request(`${BASE}${path}`, init));
}

describe('render.svg', () => {
  it('zeichnet eine Beschreibung aus dem Baukasten als SVG', async () => {
    const response = get(`/v1/render.svg?sign=${encodeURIComponent(encodeSignParam(SIGN))}`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8');
    expect(response.headers.get('access-control-allow-origin')).toBe('*');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('x-einsatzzeichen-fidelity')).toBeTruthy();
    const body = await response.text();
    expect(body.startsWith('<svg')).toBe(true);
    expect(body).not.toContain('<script');
  });

  it('nimmt auch spec, den Namen aus dem Baukasten-Link, und den Pfad unter /api', () => {
    const param = encodeURIComponent(encodeSignParam(SIGN));
    expect(get(`/v1/render.svg?spec=${param}`).status).toBe(200);
    expect(get(`/api/v1/render.svg?sign=${param}`).status).toBe(200);
  });

  it('setzt size als Pixelbreite und lehnt Unsinn ab', async () => {
    const param = encodeURIComponent(encodeSignParam(SIGN));
    const sized = await get(`/v1/render.svg?sign=${param}&size=128`).text();
    expect(sized).toContain('width="128"');
    expect(get(`/v1/render.svg?sign=${param}&size=3`).status).toBe(400);
    expect(get(`/v1/render.svg?sign=${param}&size=abc`).status).toBe(400);
  });

  it('zeichnet in jedem Farbprofil und lehnt ein unbekanntes ab', () => {
    const param = encodeURIComponent(encodeSignParam(SIGN));
    for (const theme of ['reference', 'accessible-light', 'print-monochrome', 'dark']) {
      expect(get(`/v1/render.svg?sign=${param}&theme=${theme}`).status).toBe(200);
    }
    expect(get(`/v1/render.svg?sign=${param}&theme=neon`).status).toBe(400);
  });

  it('antwortet 400 ohne oder mit kaputter Beschreibung, 414 bei zu langer', async () => {
    const missing = get('/v1/render.svg');
    expect(missing.status).toBe(400);
    expect(await missing.text()).toContain('sign=');
    expect(get('/v1/render.svg?sign=%7B%7B%7B').status).toBe(400);
    expect(get(`/v1/render.svg?sign=${'a'.repeat(MAX_SIGN_PARAM_LENGTH + 1)}`).status).toBe(414);
  });

  it('schickt bei HEAD nur den Kopf', async () => {
    const response = get(`/v1/render.svg?sign=${encodeURIComponent(encodeSignParam(SIGN))}`, { method: 'HEAD' });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('');
  });
});

describe('übrige Adressen', () => {
  it('beschreibt sich unter / und /v1 als JSON', async () => {
    for (const path of ['/', '/v1']) {
      const response = get(path);
      expect(response.status).toBe(200);
      expect(((await response.json()) as { version: string }).version).toBe('v1');
    }
  });

  it('antwortet 404 auf Unbekanntes, 405 auf POST, 204 auf OPTIONS', () => {
    expect(get('/v2/render.svg').status).toBe(404);
    expect(get('/v1/render.svg', { method: 'POST' }).status).toBe(405);
    const preflight = get('/v1/render.svg', { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get('access-control-allow-methods')).toContain('GET');
  });

  it('reicht fetch des Workers an handle durch', () => {
    expect(worker.fetch(new Request(`${BASE}/v1`)).status).toBe(200);
  });
});
