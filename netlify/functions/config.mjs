import {config as read} from '../lib/core.mjs';
export default async () => {
  try { return read(process.env); }
  catch (err) { console.error('config:', err?.message); return Response.json({mode: 'off'}, {status: 200}); }
};
export const config = {path: '/api/config'};
