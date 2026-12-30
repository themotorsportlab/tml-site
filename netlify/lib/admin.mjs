// /api/admin/*: sign-in, the enquiry inbox and the visitor statistics. Every action except sign-in requires the signed, HttpOnly session cookie.
import {issue, clear, verify, checkPassword, locked, failed, reset, password} from './auth.mjs';
import {testMail} from './mailer.mjs';
import {listEnquiries, deleteEnquiry} from './enquiry.mjs';
import {stats, OWN} from './visits.mjs';
import * as pk from './passkey.mjs';
import {json} from './deps.mjs';

const body = async (req, max = 2000) => { try { return JSON.parse((await req.text()).slice(0, max)) || {}; } catch { return {}; } };
async function subscribers(store) {
  const {blobs} = await store.list({prefix: 'sub-'});
  return (await Promise.all(blobs.map(b => store.get(b.key, {type: 'json'})))).filter(s => s?.email && s.status === 'active').map(s => s.email).sort();
}

export async function admin(req, {env, stores, ip, transport}) {
  try { password(env); } catch { return json(503, {error: 'Adminsidan är inte aktiverad. Lägg in ADMIN_PASSWORD i Netlify.'}); }
  const url = new URL(req.url), action = url.pathname.replace(/^\/api\/admin\/?/, '');
  // One-time email link: opened from the mail app, so it is a GET without an Origin header.
  if (action === 'link' && req.method === 'GET') {
    const ok = await pk.useLink(stores.admin, url.searchParams.get('t'));
    return new Response(null, {status: 303, headers: {Location: '/admin' + (ok ? '' : '?link=expired'), 'Cache-Control': 'no-store', ...(ok ? {'Set-Cookie': issue(env)} : {})}});
  }
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== url.origin) return json(403, {error: 'Nekad'});
  const LOCKED = {error: 'För många försök. Vänta 15 minuter.'};

  if (action === 'login') {
    if (await locked(stores.admin, ip)) return json(429, LOCKED);
    if (!checkPassword((await body(req)).password, env)) { await failed(stores.admin, ip); return json(401, {error: 'Fel lösenord'}); }
    await reset(stores.admin, ip);
    return json(200, {ok: true}, {'Set-Cookie': issue(env)});
  }
  if (action === 'pk-options') return await locked(stores.admin, ip) ? json(429, LOCKED) : json(200, await pk.loginOptions(stores.admin, url));
  if (action === 'pk-login') {
    if (await locked(stores.admin, ip)) return json(429, LOCKED);
    const r = await pk.login(stores.admin, url, await body(req, 20000));
    if (r.error) { await failed(stores.admin, ip); return json(401, r); }
    return json(200, {ok: true}, {'Set-Cookie': issue(env)});
  }
  if (action === 'send-link') {
    if (await locked(stores.admin, ip, Date.now(), 'link', 3)) return json(429, {error: 'En länk är redan skickad. Titta i mejlen eller vänta 15 minuter.'});
    await failed(stores.admin, ip, Date.now(), 'link');
    const r = await pk.sendLink(stores.admin, url, env, transport);
    return json(r.error ? 400 : 200, r);
  }
  if (action === 'logout') return json(200, {ok: true}, {'Set-Cookie': clear()});
  if (!verify(req, env)) return json(401, {error: 'Logga in'});

  if (action === 'inbox') return json(200, {ok: true, enquiries: await listEnquiries(stores.enquiries), subscribers: await subscribers(stores.subs)}, {'Set-Cookie': OWN});
  if (action === 'stats') return json(200, {ok: true, ...await stats(stores.visits, (await body(req)).period)}, {'Set-Cookie': OWN});
  if (action === 'enquiry-delete') return await deleteEnquiry(stores.enquiries, (await body(req)).key) ? json(200, {ok: true}) : json(400, {error: 'Okänd förfrågan'});
  if (action === 'testmail') { const r = await testMail(env, transport); return json(r.ok ? 200 : 400, r); }
  return json(404, {error: 'Okänd åtgärd'});
}
