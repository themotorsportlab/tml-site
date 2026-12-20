import {media} from '../lib/admin.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await media(req, deps(context)); }
  catch (err) { console.error('media failed:', err?.message); return new Response('Error', {status: 500}); }
};
export const config = {path: '/media/*'};
