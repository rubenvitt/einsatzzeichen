import type { APIRoute, GetStaticPaths } from 'astro';
import { apiSignDetail, jsonResponse } from '../../../../lib/api-catalog';
import { loadSnapshot } from '../../../../lib/snapshot';

/** Ein Katalogzeichen mit Zeichnung: `/api/v1/signs/<slug>.json` (ESZ-176). */
export const getStaticPaths: GetStaticPaths = () =>
  loadSnapshot().symbols.map((symbol) => ({ params: { slug: symbol.slug } }));

export const GET: APIRoute = ({ params, site }) => {
  const symbol = loadSnapshot().symbols.find((entry) => entry.slug === params.slug);
  if (symbol === undefined) {
    throw new Error(`Kein Zeichen mit dem Kürzel „${String(params.slug)}" im Katalog-Snapshot.`);
  }
  return jsonResponse(apiSignDetail(symbol, String(site ?? '')));
};
