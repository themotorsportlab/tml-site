// Newsletter: double opt-in signup, confirm/unsubscribe links, and batch sending from the admin.
import {createHash, randomBytes} from 'node:crypto';
import nodemailer from 'nodemailer';
import {locked, failed} from './auth.mjs';
import {mailConfig} from './mailer.mjs';

const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,}$/i;
const json = (status, data) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const keyOf = email => 'sub-' + createHash('sha256').update(email.toLowerCase()).digest('hex').slice(0, 32);
const transportFor = (cfg, t) => t || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}});
const redirect = (origin, q) => new Response(null, {status: 303, headers: {Location: origin + '/?news=' + q, 'Cache-Control': 'no-store'}});

export async function subscribe(req, {env, stores, ip, transport, now = Date.now()}) {
  const u = new URL(req.url), origin = u.origin;
  if (req.method === 'GET') {
    const k = u.searchParams.get('k') || '', t = u.searchParams.get('t') || '', act = u.searchParams.get('a');
    if (!/^sub-[a-f0-9]{32}$/.test(k) || !/^[a-f0-9]{32}$/.test(t)) return redirect(origin, 'invalid');
    const sub = await stores.subs.get(k, {type: 'json'});
    if (!sub || sub.token !== t) return redirect(origin, act === 'out' ? 'bye' : 'invalid');
    if (act === 'out') { await stores.subs.delete(k); return redirect(origin, 'bye'); }
    if (sub.status !== 'active') await stores.subs.setJSON(k, {...sub, status: 'active', confirmedAt: new Date(now).toISOString()});
    return redirect(origin, 'confirmed');
  }
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== origin) return json(403, {});
  if (await locked(stores.admin, ip, now, 'sub', 8)) return json(429, {error: 'Too many attempts. Try again later.'});
  let b = {};
  try { b = JSON.parse((await req.text()).slice(0, 1000)); } catch { return json(400, {error: 'Invalid form.'}); }
  if (b.website) return json(200, {ok: true}); // honeypot: bots fill hidden fields
  const email = String(b.email || '').trim().slice(0, 254);
  if (!EMAIL.test(email)) return json(400, {error: 'Please enter a valid email address.'});
  await failed(stores.admin, ip, now, 'sub');
  const k = keyOf(email), old = await stores.subs.get(k, {type: 'json'});
  if (old?.status === 'active') return json(200, {ok: true});
  const sub = {email, status: 'pending', token: old?.token || randomBytes(16).toString('hex'), at: new Date(now).toISOString()};
  await stores.subs.setJSON(k, sub);
  const cfg = mailConfig(env);
  if (!cfg) return json(200, {ok: true, mailed: false});
  const link = `${origin}/api/subscribe?k=${k}&t=${sub.token}`;
  try {
    await transportFor(cfg, transport).sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to: email, replyTo: cfg.replyTo, subject: 'Confirm your subscription – The Motorsport Lab',
      text: `Hi,\n\nPlease confirm that you want new films, studio offers and race-weekend deals from The Motorsport Lab by opening this link:\n\n${link}\n\nIf you didn’t sign up, just ignore this email and you won’t hear from us.\n\nThe Motorsport Lab\nhttps://themotorsportlab.com`});
    return json(200, {ok: true, mailed: true});
  } catch (err) { console.error('subscribe mail failed:', err?.message); return json(200, {ok: true, mailed: false}); }
}

export async function subscribers(stores) {
  const {blobs} = await stores.subs.list({prefix: 'sub-'});
  const all = (await Promise.all(blobs.map(async b => ({key: b.key, ...(await stores.subs.get(b.key, {type: 'json'}))})))).filter(s => s.email);
  return {active: all.filter(s => s.status === 'active').sort((a, b) => a.email.localeCompare(b.email)), pending: all.filter(s => s.status !== 'active').length};
}

const BATCH = 20;
// Sends one batch; the admin calls again with the returned offset until done.
export async function sendNews({stores, env, transport, origin, subject, text, offset = 0, test}) {
  subject = String(subject || '').trim().slice(0, 150); text = String(text || '').trim().slice(0, 20000);
  if (!subject || !text) return {error: 'Skriv både ämne och text.'};
  const cfg = mailConfig(env);
  if (!cfg) return {error: 'SMTP_USER eller SMTP_PASS saknas i Netlify.'};
  const t = transportFor(cfg, transport);
  const mail = (to, out) => t.sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to, replyTo: cfg.replyTo, subject,
    text: text + '\n\n—\nThe Motorsport Lab · https://themotorsportlab.com\n' + (out ? 'Unsubscribe: ' + out : 'Test – the real email has an unsubscribe link here.'),
    headers: out ? {'List-Unsubscribe': '<' + out + '>'} : {}});
  if (test) { await mail(cfg.notify); return {ok: true, test: true, to: cfg.notify}; }
  const {active} = await subscribers(stores);
  const batch = active.slice(offset, offset + BATCH);
  let sent = 0, failedTo = [];
  for (const s of batch) {
    try { await mail(s.email, `${origin}/api/subscribe?a=out&k=${s.key}&t=${s.token}`); sent++; }
    catch (err) { failedTo.push(s.email); console.error('news mail failed', err?.message); }
  }
  const next = offset + batch.length;
  return {ok: true, sent, failed: failedTo, next, total: active.length, done: next >= active.length};
}
