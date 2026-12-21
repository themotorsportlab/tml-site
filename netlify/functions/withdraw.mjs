import {withdraw} from '../lib/core.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await withdraw(req, deps(context)); }
  catch (err) { console.error('withdraw failed:', err?.message); return Response.json({error: 'Something went wrong. Please email us instead.'}, {status: 500}); }
};
export const config = {path: '/api/withdraw'};
