// Statutory withdrawal form for purchases made in the former online shop (lag 2005:59, 2 kap. 10 a §).
import {randomBytes} from 'node:crypto';
import {locked, failed} from './auth.mjs';
import {withdrawMails} from './mailer.mjs';
import {json} from './deps.mjs';

const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i;
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
export async function withdraw(req, {env, stores, ip, transport, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== new URL(req.url).origin) return json(403, {});
  if (await locked(stores.admin, ip, now, 'wd', 6)) return json(429, {error: 'Too many requests. Please write to daniel@themotorsportlab.com.'});
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 4000)); } catch { b = null; }
  if (!b || typeof b !== 'object') return json(400, {error: 'The form could not be read.'});
  const f = {name: clean(b.name, 100), email: clean(b.email, 200), order: clean(b.order, 30).toUpperCase(), date: clean(b.date, 10), what: clean(b.what, 200), msg: String(b.msg ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 1000)};
  if (!f.name) return json(400, {error: 'Please enter your name.'});
  if (!EMAIL.test(f.email)) return json(400, {error: 'Please enter a valid email address.'});
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) f.date = '';
  await failed(stores.admin, ip, now, 'wd');
  const at = new Date(now).toISOString(), ref = 'W-' + at.slice(0, 10).replace(/-/g, '') + '-' + randomBytes(3).toString('hex').toUpperCase();
  await stores.payments.setJSON('withdraw-' + at + '-' + ref, {...f, ref, at});
  return json(200, {ok: true, ref, at, mailed: await withdrawMails(f, ref, at, env, transport)});
}
