import {enquiry} from '../lib/enquiry.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await enquiry(req, deps(context)); }
  catch (err) { console.error('enquiry failed:', err?.message); return Response.json({error: 'Your enquiry could not be sent.'}, {status: 500}); }
};
export const config = {path: '/api/enquiry'};
