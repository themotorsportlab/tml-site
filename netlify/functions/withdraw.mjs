import {withdraw} from '../lib/withdraw.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await withdraw(req, deps(context)); }
  catch (err) { console.error('withdraw failed:', err?.message); return Response.json({error: 'Your notice could not be sent. Please write to daniel@themotorsportlab.com.'}, {status: 500}); }
};
export const config = {path: '/api/withdraw'};
