import type { APIRoute } from 'astro';
import { apiCatalog, jsonResponse } from '../../../lib/api-catalog';
import { loadSnapshot } from '../../../lib/snapshot';

/** Der ganze Katalog als eine Datei: `/api/v1/catalog.json` (ESZ-176). */
export const GET: APIRoute = ({ site }) => jsonResponse(apiCatalog(loadSnapshot(), String(site ?? '')));
