import {subscribe} from '../lib/news.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await subscribe(req, deps(context)); }
  catch (err) { console.error('subscribe failed:', err?.message); return Response.json({error: 'Something went wrong. Please try again.'}, {status: 500}); }
};
export const config = {path: '/api/subscribe'};
