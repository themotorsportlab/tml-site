import {hit} from '../lib/stats.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await hit(req, deps(context)); }
  catch (err) { console.error('hit failed:', err?.message); return new Response(null, {status: 202}); }
};
export const config = {path: '/api/hit'};
