import {status} from '../lib/core.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await status(req, deps(context)); }
  catch (err) { console.error('status failed:', err?.type || err?.message); return Response.json({error: 'unavailable'}, {status: 500}); }
};
export const config = {path: '/api/status'};
