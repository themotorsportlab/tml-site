import {checkCode} from '../lib/core.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await checkCode(req, deps(context)); }
  catch (err) { console.error('code failed:', err?.message); return Response.json({error: 'unavailable'}, {status: 500}); }
};
export const config = {path: '/api/code'};
