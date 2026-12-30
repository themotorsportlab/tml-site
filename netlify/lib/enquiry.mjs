// Private enquiries: validated, stored, then emailed. `mailed` (to the company) and `confirmed` (to the sender) are true only when Exchange Online has accepted that message.
import {randomBytes} from 'node:crypto';
import {locked, failed} from './auth.mjs';
import {enquiryMails} from './mailer.mjs';
import {json} from './deps.mjs';

const EMAIL = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[a-z]{2,}$/i;
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const KEY = /^enq-[0-9TZ:.-]{24}-E-[A-Z0-9-]{8,20}$/;
const TYPES = ['looking', 'selling', 'partnership'];

export async function enquiry(req, {env, stores, ip, transport, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== new URL(req.url).origin || !req.headers.get('content-type')?.startsWith('application/json')) return json(403, {});
  const raw = await req.text();
  if (raw.length > 12000) return json(413, {error: 'The enquiry is too long.'});
  let b;
  try { b = JSON.parse(raw); } catch { b = null; }
  if (!b || typeof b !== 'object') return json(400, {error: 'The form could not be read.'});
  if (b.website) return json(200, {ok: true, ref: 'E-RECEIVED', mailed: false}); // hidden field, filled in by robots only
  if (await locked(stores.admin, ip, now, 'enq', 6)) return json(429, {error: 'Several enquiries have already been sent from this connection.'});
  const f = {
    type: TYPES.includes(b.type) ? b.type : '', name: line(b.name, 100), company: line(b.company, 120), email: line(b.email, 200), phone: line(b.phone, 40), vehicle: line(b.vehicle, 160), spec: line(b.spec, 160), price: line(b.price, 80), location: line(b.location, 160),
    contact: b.contact === 'phone' ? 'phone' : 'email',
    message: String(b.message ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 4000),
  };
  const bad = (field, error) => json(400, {field, error});
  if (!f.type) return json(400, {error: 'Please choose the nature of your enquiry.'});
  if (!f.name) return bad('name', 'Please enter your full name.');
  if (!EMAIL.test(f.email)) return bad('email', 'Please enter a valid email address.');
  if (f.contact === 'phone' && f.phone.replace(/\D/g, '').length < 5) return bad('phone', 'Please enter a telephone number, or choose email as your preferred method of contact.');
  if (f.type !== 'partnership' && !f.vehicle) return bad('vehicle', 'Please enter the make and model.');
  if (f.type !== 'partnership' && !f.spec) return bad('spec', 'Please enter a year or specification.');
  if (!f.location) return bad('location', 'Please enter a country or location.');
  if (f.type === 'partnership' && !f.message) return bad('message', 'Please add a few words about your enquiry.');
  await failed(stores.admin, ip, now, 'enq');
  const at = new Date(now).toISOString();
  const ref = 'E-' + at.slice(2, 10).replace(/-/g, '') + '-' + randomBytes(3).toString('hex').toUpperCase();
  await stores.enquiries.setJSON(`enq-${at}-${ref}`, {...f, ref, at});
  return json(200, {ok: true, ref, ...await enquiryMails(f, ref, env, transport, now)});
}

export async function listEnquiries(store) {
  const {blobs} = await store.list({prefix: 'enq-'});
  const keys = blobs.map(b => b.key).sort().reverse().slice(0, 100);
  return (await Promise.all(keys.map(async key => ({key, ...(await store.get(key, {type: 'json'}))})))).filter(e => e.ref);
}
export async function deleteEnquiry(store, key) {
  if (!KEY.test(String(key))) return false;
  await store.delete(key);
  return true;
}
