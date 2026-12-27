// /api/admin/* : login, logout, session check, save content, upload image.
import {randomBytes} from 'node:crypto';
import {issue, clear, verify, checkPassword, locked, failed, reset, password} from './auth.mjs';
import {load, save} from './content.mjs';
import {testMail, bookingMails} from './mailer.mjs';
import {summary} from './stats.mjs';
import {subscribers, sendNews} from './news.mjs';
import {listEnquiries, deleteEnquiry} from './enquiry.mjs';
import {listBookings, setStatus, loadConfig, cleanConfig, prune} from './booking.mjs';
import * as pk from './passkey.mjs';

const json = (status, data, headers = {}) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers}});
const MAX_IMAGE = 3 * 1024 * 1024;
const TYPES = [['image/jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff], ['image/png', b => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47], ['image/webp', b => b.slice(0, 4).toString() === 'RIFF' && b.slice(8, 12).toString() === 'WEBP']];

export async function admin(req, {env, stores, ip, transport: deps_transport}) {
  try { password(env); } catch { return json(503, {error: 'Adminpanelen är inte aktiverad: lägg in ADMIN_PASSWORD i Netlify.'}); }
  const action = new URL(req.url).pathname.replace(/^\/api\/admin\/?/, '');
  const url = new URL(req.url);
  // One-time email link: opened from the mail app, so it is a GET without an Origin header.
  if (action === 'link' && req.method === 'GET') {
    const ok = await pk.useLink(stores.admin, url.searchParams.get('t'));
    return new Response(null, {status: 303, headers: {Location: '/admin.html' + (ok ? '' : '?link=expired'), 'Cache-Control': 'no-store', ...(ok ? {'Set-Cookie': issue(env)} : {})}});
  }
  if (req.method !== 'POST') return json(405, {});
  // same-site only (the cookie is SameSite=Strict too)
  if (req.headers.get('origin') !== new URL(req.url).origin) return json(403, {error: 'Nekad'});

  if (action === 'login') {
    if (await locked(stores.admin, ip)) return json(429, {error: 'För många försök. Vänta 15 minuter.'});
    let body = {};
    try { body = JSON.parse((await req.text()).slice(0, 2000)); } catch {}
    if (!checkPassword(body.password, env)) { await failed(stores.admin, ip); return json(401, {error: 'Fel lösenord'}); }
    await reset(stores.admin, ip);
    return json(200, {ok: true}, {'Set-Cookie': issue(env)});
  }
  if (action === 'pk-options') {
    if (await locked(stores.admin, ip)) return json(429, {error: 'För många försök. Vänta 15 minuter.'});
    return json(200, await pk.loginOptions(stores.admin, url));
  }
  if (action === 'pk-login') {
    if (await locked(stores.admin, ip)) return json(429, {error: 'För många försök. Vänta 15 minuter.'});
    let body = {}; try { body = JSON.parse((await req.text()).slice(0, 20000)); } catch {}
    const r = await pk.login(stores.admin, url, body);
    if (r.error) { await failed(stores.admin, ip); return json(401, r); }
    return json(200, {ok: true}, {'Set-Cookie': issue(env)});
  }
  if (action === 'send-link') {
    if (await locked(stores.admin, ip, Date.now(), 'link', 3)) return json(429, {error: 'Länk redan skickad. Kolla mejlen eller vänta 15 minuter.'});
    await failed(stores.admin, ip, Date.now(), 'link');
    const r = await pk.sendLink(stores.admin, url, env, deps_transport);
    return json(r.error ? 400 : 200, r);
  }
  if (action === 'logout') return json(200, {ok: true}, {'Set-Cookie': clear()});
  if (!verify(req, env)) return json(401, {error: 'Logga in'});

  if (action === 'me') {
    const content = await load(stores.content);
    const uses = {};
    for (const c of content.codes || []) uses[c.code] = (await stores.payments.get('code-uses-' + c.code, {type: 'json'}))?.n || 0;
    return json(200, {ok: true, content, uses});
  }
  if (action === 'save') {
    const raw = await req.text();
    if (raw.length > 400000) return json(413, {error: 'För mycket innehåll'});
    let body;
    try { body = JSON.parse(raw); } catch { return json(400, {error: 'Ogiltig data'}); }
    try { return json(200, {ok: true, content: await save(stores.content, body)}); }
    catch (err) { return json(err.status || 400, {error: err.message}); }
  }
  if (action === 'stats') {
    let body = {};
    try { body = JSON.parse((await req.text()).slice(0, 200)); } catch {}
    const content = await load(stores.content);
    return json(200, await summary({stores, days: body.days || 30, rates: content.rates}));
  }
  if (action === 'testmail') {
    const r = await testMail(env, deps_transport);
    return json(r.ok ? 200 : 400, r.ok ? r : {error: r.error});
  }
  if (action === 'pk-list') return json(200, {keys: (await pk.listKeys(stores.admin)).map(k => ({id: k.id, name: k.name, at: k.at, used: k.used}))});
  if (action === 'pk-reg-options') return json(200, await pk.registerOptions(stores.admin, url));
  if (action === 'pk-register' || action === 'pk-delete') {
    let body = {}; try { body = JSON.parse((await req.text()).slice(0, 20000)); } catch {}
    const r = action === 'pk-register' ? await pk.register(stores.admin, url, body) : await pk.removeKey(stores.admin, String(body.id || ''));
    return json(r.error ? 400 : 200, r);
  }
  if (action === 'enquiries') return json(200, {ok: true, list: await listEnquiries(stores.enquiries)});
  if (action === 'enquiry-delete') {
    let body = {}; try { body = JSON.parse((await req.text()).slice(0, 500)); } catch {}
    return await deleteEnquiry(stores.enquiries, body.key) ? json(200, {ok: true}) : json(400, {error: 'Okänd förfrågan'});
  }
  if (action === 'bookings') {
    await prune(stores.bookings);
    return json(200, {ok: true, list: await listBookings(stores.bookings), config: await loadConfig(stores.bookings)});
  }
  if (action === 'booking-config' || action === 'booking-status') {
    let body = {}; try { body = JSON.parse((await req.text()).slice(0, 10000)); } catch {}
    try {
      if (action === 'booking-config') { const config = cleanConfig(body); await stores.bookings.setJSON('config', config); return json(200, {ok: true, config}); }
      const x = await setStatus(stores.bookings, body.ref, body.status);
      if (!x) return json(400, {error: 'Bokningen finns inte eller är redan avbokad.'});
      return json(200, {ok: true, mailed: await bookingMails(x, x.status, {env, transport: deps_transport, origin: url.origin})});
    } catch (err) { return json(400, {error: err.message}); }
  }
  if (action === 'subs') {
    const {active, pending} = await subscribers(stores);
    return json(200, {ok: true, active: active.map(s => ({email: s.email, at: s.confirmedAt || s.at})), pending});
  }
  if (action === 'news') {
    let body = {};
    try { body = JSON.parse((await req.text()).slice(0, 25000)); } catch {}
    const r = await sendNews({stores, env, transport: deps_transport, origin: new URL(req.url).origin, ...body, offset: Number.isInteger(body.offset) && body.offset >= 0 ? body.offset : 0, test: body.test === true});
    return json(r.error ? 400 : 200, r);
  }
  if (action === 'upload') {
    const buf = Buffer.from(await req.arrayBuffer());
    if (!buf.length || buf.length > MAX_IMAGE) return json(413, {error: 'Bilden är för stor (max 3 MB)'});
    const type = TYPES.find(([, test]) => test(buf))?.[0];
    if (!type) return json(415, {error: 'Använd en JPG-, PNG- eller WebP-bild'});
    const id = randomBytes(12).toString('hex');
    await stores.media.set(id, new Blob([buf], {type}), {metadata: {type}});
    return json(200, {ok: true, path: '/media/' + id});
  }
  return json(404, {error: 'Okänd åtgärd'});
}

export async function media(req, {stores}) {
  const id = new URL(req.url).pathname.split('/').pop();
  if (!/^[a-f0-9]{24}$/.test(id)) return new Response('Not found', {status: 404});
  const r = await stores.media.getWithMetadata(id, {type: 'arrayBuffer'});
  if (!r) return new Response('Not found', {status: 404});
  return new Response(r.data, {headers: {'Content-Type': r.metadata?.type || 'application/octet-stream', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff'}});
}
