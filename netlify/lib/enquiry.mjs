// Project enquiries from /contact.html: stored first, then emailed, so nothing is lost if the mail server is down.
import {FORM_SERVICES, BUDGETS} from '../../site/data.mjs';
import {locked, failed} from './auth.mjs';
import {enquiryMails} from './mailer.mjs';

const json = (status, data) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const EMAIL = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[a-z]{2,}$/i;
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const KEY = /^enq-[0-9TZ:.-]{24}-E-[A-Z0-9-]{8,20}$/;

export async function enquiry(req, {env, stores, ip, transport, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== new URL(req.url).origin) return json(403, {});
  if (await locked(stores.admin, ip, now, 'enq', 6)) return json(429, {error: 'Too many enquiries from this connection.'});
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 12000)); } catch { return json(400, {error: 'The form could not be read.'}); }
  if (!b || typeof b !== 'object') return json(400, {error: 'The form could not be read.'});
  if (b.website) return json(200, {ok: true, ref: 'E-RECEIVED', mailed: false}); // honeypot: bots fill hidden fields
  const f = {
    name: line(b.name, 100), company: line(b.company, 120), email: line(b.email, 200), event: line(b.event, 160), location: line(b.location, 160), date: line(b.date, 80),
    services: Array.isArray(b.services) ? FORM_SERVICES.filter(s => b.services.includes(s)) : [],
    budget: BUDGETS.includes(b.budget) ? b.budget : BUDGETS[0],
    description: String(b.description ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 4000),
  };
  if (!f.services.length) return json(400, {error: 'Choose at least one service.'});
  if (!f.name) return json(400, {error: 'Enter your name.'});
  if (!EMAIL.test(f.email)) return json(400, {error: 'Enter a valid email address.'});
  if (f.description.length < 10) return json(400, {error: 'Describe your project in a sentence or two.'});
  await failed(stores.admin, ip, now, 'enq');
  const at = new Date(now).toISOString();
  const ref = 'E-' + at.slice(2, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0');
  await stores.enquiries.setJSON(`enq-${at}-${ref}`, {...f, ref, at});
  return json(200, {ok: true, ref, mailed: await enquiryMails(f, ref, env, transport)});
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
