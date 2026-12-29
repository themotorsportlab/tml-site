import {admin} from '../lib/admin.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await admin(req, deps(context)); }
  catch (err) { console.error('admin failed:', err?.message); return Response.json({error: 'Något gick fel. Försök igen.'}, {status: 500}); }
};
export const config = {path: ['/api/admin', '/api/admin/*']};
