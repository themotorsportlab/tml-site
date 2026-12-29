import {unsubscribe} from '../lib/unsubscribe.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await unsubscribe(req, deps(context)); }
  catch (err) { console.error('subscribe failed:', err?.message); return Response.json({error: 'The request could not be completed.'}, {status: 500}); }
};
export const config = {path: '/api/subscribe'};
