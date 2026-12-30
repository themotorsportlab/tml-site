import {visit} from '../lib/visits.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await visit(req, deps(context)); }
  catch (err) { console.error('visit failed:', err?.message); return new Response(null, {status: 204}); }
};
export const config = {path: '/api/visit'};
