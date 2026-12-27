import {booking} from '../lib/booking.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  try { return await booking(req, deps(context)); }
  catch (err) { console.error('booking failed:', err?.message); return Response.json({error: 'The booking could not be saved.'}, {status: 500}); }
};
export const config = {path: '/api/booking'};
