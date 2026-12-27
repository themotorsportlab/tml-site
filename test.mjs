import test from 'node:test';
import assert from 'node:assert/strict';
import {lineItems, tax, mode, pay, webhook, status, withdraw} from './netlify/lib/core.mjs';
import {validate, save, load, DEFAULT} from './netlify/lib/content.mjs';
import {subscribe, sendNews, subscribers} from './netlify/lib/news.mjs';
import {filmPage, sitemap} from './netlify/lib/seo.mjs';
import {readFileSync} from 'node:fs';
import {enquiry} from './netlify/lib/enquiry.mjs';
import {DIVISIONS, STATUS} from './site/data.mjs';
import {existsSync, readdirSync} from 'node:fs';
import {BATCHES} from './netlify/lib/additions.mjs';
import {admin, media} from './netlify/lib/admin.mjs';
import {issue, verify} from './netlify/lib/auth.mjs';

const env = {STRIPE_MODE: 'test', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_PUBLISHABLE_KEY: 'pk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x', TAX_MODE: 'none', ADMIN_PASSWORD: 'correct horse battery'};
const site = 'https://shop.example.com';
const post = (path, body, headers = {}) => new Request(site + path, {method: 'POST', body: typeof body === 'string' || body instanceof Blob ? body : JSON.stringify(body), headers: {origin: site, 'content-type': 'application/json', ...headers}});
const nonce = '0f8fad5b-d9cb-469f-a165-70867728950e';
const memStore = () => { const m = new Map(); return {m,
  get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null,
  setJSON: async (k, v) => m.set(k, JSON.stringify(v)), set: async (k, v, o) => m.set(k, {v, o}), delete: async k => m.delete(k),
  getWithMetadata: async k => m.has(k) ? {data: await m.get(k).v.arrayBuffer(), metadata: m.get(k).o.metadata} : null};
};
const clone = x => JSON.parse(JSON.stringify(x));

test('default content is valid and every payable service has every currency', () => {
  const c = validate(DEFAULT);
  assert.ok(c.offers.filter(o => o.kind === 'pay').length >= 3);
  for (const o of c.offers.filter(o => o.kind !== 'quote')) for (const cur of c.currencies) assert.ok(o.prices[cur] > 0);
  assert.ok(c.films.filter(f => f.yt).length >= 10);
});

test('validation rejects unsafe or broken content', () => {
  const bad = [
    c => { c.offers[0].image = 'javascript:alert(1)'; },
    c => { c.offers[0].image = '/media/../../x'; },
    c => { c.films[0].yt = '"><script>'; },
    c => { c.offers[0].prices.SEK = 0; },
    c => { c.offers[0].prices.SEK = 10.555; },
    c => { c.offers[0].kind = 'free'; },
    c => { c.offers[1].id = c.offers[0].id; },
    c => { c.settings.email = 'nope'; },
    c => { c.settings.youtube = 'http://x'; },
    c => { c.films[0].title = ''; },
  ];
  for (const f of bad) { const c = clone(DEFAULT); f(c); assert.throws(() => validate(c)); }
});

test('line items use stored prices in the chosen currency', () => {
  const items = lineItems({'race-edits': 1, 'driver-pack': 2}, 'sek');
  const re = DEFAULT.offers.find(o => o.id === 'race-edits');
  assert.equal(items[0].price_data.currency, 'sek');
  assert.equal(items[0].price_data.unit_amount, re.prices.SEK * 100);
  assert.equal(items[0].price_data.product_data.name, 'Race edits');
  assert.equal(items[1].quantity, 2);
  // a price edited in the admin is what the customer pays
  const c = clone(DEFAULT); c.offers[0].prices.EUR = 175;
  assert.equal(lineItems({'race-edits': 1}, 'EUR', c)[0].price_data.unit_amount, 17500);
});

test('rejects quote items, unknown ids, injected amounts, bad quantities and currencies', () => {
  for (const bad of [{'race-edits': 1, cutdowns: 1}, {'social-media': 1}, {nope: 1}, {'race-edits': 1, amount: 2}, {'race-edits': 1.5}, {'race-edits': -1}, {'race-edits': 100}, {}, []]) assert.throws(() => lineItems(bad, 'EUR'));
  assert.throws(() => lineItems({'race-edits': 1}, 'JPY'));
});

test('key mode guard', () => {
  assert.equal(mode(env), 'test');
  assert.throws(() => mode({...env, STRIPE_SECRET_KEY: 'sk_live_x'}));
  assert.throws(() => mode({...env, STRIPE_MODE: 'live'}));
  assert.throws(() => tax({TAX_MODE: 'maybe'}));
});

function fakeStripe(session = {}) {
  const calls = [];
  return {calls, checkout: {sessions: {create: async (p, o) => { calls.push([p, o]); return {status: 'open', livemode: false, client_secret: 'cs_secret', ...session}; }}}};
}
const content = async () => DEFAULT;

test('pay creates an embedded session with an idempotency key and site return url', async () => {
  const stripe = fakeStripe();
  const res = await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'USD', consent: true}), {stripe, env, content});
  assert.equal(res.status, 200);
  const [params, opts] = stripe.calls[0];
  assert.equal(opts.idempotencyKey, 'tml-' + nonce);
  assert.equal(params.ui_mode, 'embedded_page');
  assert.deepEqual(params.managed_payments, {enabled: false});
  assert.equal('automatic_tax' in params, false); // never send enabled:false (Managed Payments rejects it)
  assert.ok(params.return_url.startsWith(site + '/shop.html?return=1&session_id={CHECKOUT_SESSION_ID}'));
});

test('pay refuses cross-site requests, quote carts and stale sessions', async () => {
  const stripe = fakeStripe();
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'EUR', consent: true}, {origin: 'https://evil.example'}), {stripe, env, content})).status, 403);
  assert.equal((await pay(post('/api/pay', {cart: {cutdowns: 1}, nonce, currency: 'EUR', consent: true}), {stripe, env, content})).status, 400);
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'EUR', consent: true}), {stripe: fakeStripe({status: 'expired'}), env, content})).status, 409);
  assert.equal(stripe.calls.length, 0);
});

test('only a verified paid webhook marks the order paid', async () => {
  const store = memStore();
  const evt = (over = {}) => ({type: 'checkout.session.completed', livemode: false, created: 1, data: {object: {id: 'cs_test_abc', payment_status: 'paid', metadata: {tml: nonce}, ...over}}});
  const stripe = e => ({webhooks: {constructEvent: (raw, sig) => { if (sig !== 'ok') throw Error('bad'); return e; }}});
  const hook = (sig, e) => webhook(new Request(site + '/api/webhook', {method: 'POST', body: '{}', headers: {'stripe-signature': sig}}), {stripe: stripe(e), store, env});
  const check = async () => (await (await status(new Request(site + '/api/status?session_id=cs_test_abc'), {store})).json()).paid;
  assert.equal((await hook('forged', evt())).status, 400);
  await hook('ok', evt({payment_status: 'unpaid'}));
  await hook('ok', {...evt(), livemode: true});
  assert.equal(await check(), false);
  await hook('ok', evt());
  assert.equal(await check(), true);
});

/* ---------- admin ---------- */
const stores = () => ({content: memStore(), media: memStore(), admin: memStore()});
const cookieOf = res => res.headers.get('set-cookie').split(';')[0];

test('admin: login, wrong password, throttling', async () => {
  const s = stores(), d = {env, stores: s, ip: '1.2.3.4'};
  assert.equal((await admin(post('/api/admin/me', {}), d)).status, 401);
  assert.equal((await admin(post('/api/admin/login', {password: 'wrong'}), d)).status, 401);
  const ok = await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), d);
  assert.equal(ok.status, 200);
  const c = ok.headers.get('set-cookie');
  assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Strict/);
  assert.equal((await admin(post('/api/admin/me', {}, {cookie: cookieOf(ok)}), d)).status, 200);
  for (let i = 0; i < 6; i++) await admin(post('/api/admin/login', {password: 'x' + i}), d);
  assert.equal((await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), d)).status, 429);
  // another IP is not locked out
  assert.equal((await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), {...d, ip: '5.6.7.8'})).status, 200);
});

test('admin: cookie is tied to the password, expires, and cannot be forged', () => {
  const ck = issue(env).split(';')[0];
  const req = c => new Request(site, {headers: {cookie: c}});
  assert.equal(verify(req(ck), env), true);
  assert.equal(verify(req(ck), {...env, ADMIN_PASSWORD: 'another password!'}), false);
  assert.equal(verify(req(ck), env, Date.now() + 13 * 3600e3), false);
  const [name, val] = ck.split('='); const [body] = val.split('.');
  const forged = Buffer.from(JSON.stringify({exp: Date.now() + 1e12})).toString('base64url');
  assert.equal(verify(req(name + '=' + forged + '.' + val.split('.')[1]), env), false);
  assert.equal(verify(req(name + '=' + body), env), false);
});

test('admin: refuses without password configured or from another site', async () => {
  const s = stores();
  assert.equal((await admin(post('/api/admin/login', {password: 'x'}), {env: {...env, ADMIN_PASSWORD: ''}, stores: s})).status, 503);
  assert.equal((await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}, {origin: 'https://evil.example'}), {env, stores: s})).status, 403);
});

test('admin: save validates, bumps revision, rejects stale saves; prices flow to checkout', async () => {
  const s = stores(), d = {env, stores: s, ip: 'a'};
  const ck = cookieOf(await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), d));
  const me = await (await admin(post('/api/admin/me', {}, {cookie: ck}), d)).json();
  const edit = clone(me.content); edit.offers[0].prices.SEK = 1990; edit.films[0].title = 'New title';
  const r = await admin(post('/api/admin/save', edit, {cookie: ck}), d);
  assert.equal(r.status, 200);
  const stored = await load(s.content);
  assert.equal(stored.rev, DEFAULT.rev + 1);
  assert.equal(lineItems({'race-edits': 1}, 'SEK', stored)[0].price_data.unit_amount, 199000);
  assert.equal((await admin(post('/api/admin/save', edit, {cookie: ck}), d)).status, 409); // stale rev
  const broken = clone(stored); broken.offers[0].prices.SEK = -5;
  const b = await admin(post('/api/admin/save', broken, {cookie: ck}), d);
  assert.equal(b.status, 400); assert.match((await b.json()).error, /SEK/);
  assert.equal((await admin(post('/api/admin/save', edit), d)).status, 401); // no cookie
});

test('admin: image upload accepts real images only and serves them back', async () => {
  const s = stores(), d = {env, stores: s, ip: 'a'};
  const ck = cookieOf(await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), d));
  const jpg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3])]);
  const up = await admin(post('/api/admin/upload', jpg, {cookie: ck, 'content-type': 'image/jpeg'}), d);
  const {path} = await up.json();
  assert.match(path, /^\/media\/[a-f0-9]{24}$/);
  const got = await media(new Request(site + path), d);
  assert.equal(got.headers.get('content-type'), 'image/jpeg');
  const html = new Blob(['<script>alert(1)</script>']);
  assert.equal((await admin(post('/api/admin/upload', html, {cookie: ck, 'content-type': 'image/jpeg'}), d)).status, 415);
  assert.equal((await media(new Request(site + '/media/../x'), d)).status, 404);
  // the uploaded path is accepted as an image in content
  const c = clone(DEFAULT); c.offers[0].image = path; assert.doesNotThrow(() => validate(c));
});

/* ---------- decimals, sales, campaign, codes ---------- */
import {priceFor, discountFor, codeValid, running} from './public/assets/pricing.mjs';
import {checkCode} from './netlify/lib/core.mjs';

test('decimal prices are accepted and charged exactly', () => {
  const c = clone(DEFAULT); c.offers[0].prices.EUR = 99.9; c.offers[0].prices.SEK = 1149.5;
  const v = validate(c);
  assert.equal(lineItems({'race-edits': 1}, 'EUR', v)[0].price_data.unit_amount, 9990);
  assert.equal(lineItems({'race-edits': 1}, 'SEK', v)[0].price_data.unit_amount, 114950);
  const bad = clone(DEFAULT); bad.offers[0].prices.EUR = 99.999; assert.throws(() => validate(bad), /decimaler/);
});

test('item sale and campaign: larger discount wins, dates respected', () => {
  const c = clone(DEFAULT);
  c.offers[0].sale = {percent: 20, until: '2026-12-31'};
  c.campaign = {active: true, name: 'Winter', percent: 10, from: '2026-12-01', until: '2027-01-15'};
  const v = validate(c);
  assert.equal(discountFor(v.offers[0], v, '2026-12-20'), 20);   // own sale beats campaign
  assert.equal(discountFor(v.offers[1], v, '2026-12-20'), 10);   // campaign applies to everything else
  assert.equal(discountFor(v.offers[0], v, '2027-01-02'), 10);   // sale ended, campaign still on
  assert.equal(discountFor(v.offers[1], v, '2027-02-01'), 0);    // all over
  assert.equal(discountFor(v.offers.find(o => o.kind === 'quote'), v, '2026-12-20'), 0);
  assert.deepEqual(priceFor(v.offers[0], 'EUR', v, '2026-12-20'), {was: 15000, now: 12000, pct: 20});
  const li = lineItems({'race-edits': 1}, 'EUR', v, '2026-12-20')[0].price_data;
  assert.equal(li.unit_amount, 12000); assert.match(li.product_data.name, /−20%/);
  assert.equal(running({from: '2026-12-21'}, '2026-12-20'), false);
  const bad = clone(DEFAULT); bad.offers[0].sale = {percent: 95}; assert.throws(() => validate(bad));
  const bad2 = clone(DEFAULT); bad2.campaign = {active: true, percent: 10, from: '2027-01-02', until: '2027-01-01'}; assert.throws(() => validate(bad2));
});

test('codes: validation, expiry, max uses, checkout coupon, use counting', async () => {
  const c = clone(DEFAULT);
  c.codes = [{code: 'tml10', percent: 10, active: true, maxUses: 2}, {code: 'OLD', percent: 50, active: true, until: '2020-01-01'}, {code: 'OFF', percent: 5, active: false}];
  const v = validate(c);
  assert.equal(v.codes[0].code, 'TML10');
  assert.ok(codeValid(v, ' tml10 ', 0)); assert.equal(codeValid(v, 'TML10', 2), null);
  assert.equal(codeValid(v, 'OLD', 0), null); assert.equal(codeValid(v, 'OFF', 0), null); assert.equal(codeValid(v, 'NOPE', 0), null);
  const dupe = clone(c); dupe.codes.push({code: 'TML10', percent: 5}); assert.throws(() => validate(dupe), /finns redan/);

  const store = memStore(), coupons = [];
  const stripe = {coupons: {create: async p => { if (coupons.some(x => x.id === p.id)) { const e = Error('exists'); e.code = 'resource_already_exists'; throw e; } coupons.push(p); }},
    checkout: {sessions: {create: async p => (stripe.last = p, {status: 'open', livemode: false, client_secret: 'cs'})}},
    webhooks: {constructEvent: (raw) => JSON.parse(raw)}};
  const d = {stripe, env, content: async () => v, store};
  const n2 = '1f8fad5b-d9cb-469f-a165-70867728950e', n3 = '2f8fad5b-d9cb-469f-a165-70867728950e';
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'EUR', consent: true, code: 'tml10'}), d)).status, 200);
  assert.deepEqual(stripe.last.discounts, [{coupon: 'tml_TML10_10'}]); assert.equal(stripe.last.metadata.code, 'TML10');
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce: n2, currency: 'EUR', consent: true, code: 'TML10'}), d)).status, 200);
  assert.equal(coupons.length, 1); // coupon reused
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce: n3, currency: 'EUR', consent: true, code: 'OLD'}), d)).status, 400);
  // two paid orders use up the code; a repeated webhook does not count twice
  const paid = id => webhook(new Request(site, {method: 'POST', body: JSON.stringify({type: 'checkout.session.completed', livemode: false, data: {object: {id, payment_status: 'paid', metadata: {tml: nonce, code: 'TML10'}}}}), headers: {'stripe-signature': 'x'}}), d);
  await paid('cs_test_1'); await paid('cs_test_1'); await paid('cs_test_2');
  assert.equal((await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce: n3, currency: 'EUR', consent: true, code: 'TML10'}), d)).status, 400);
  // the public code check, with throttling
  const s = stores(); s.payments = store;
  const cd = {content: async () => v, store, stores: s, ip: '9.9.9.9'};
  const c2 = clone(c); c2.codes[0].maxUses = null; const v2 = validate(c2);
  assert.equal((await checkCode(post('/api/code', {code: 'tml10'}), {...cd, content: async () => v2})).status, 200);
  for (let i = 0; i < 12; i++) await checkCode(post('/api/code', {code: 'GUESS' + i}), cd);
  assert.equal((await checkCode(post('/api/code', {code: 'tml10'}), {...cd, content: async () => v2})).status, 429);
});

test('status asks Stripe directly when no webhook has arrived, and counts codes once', async () => {
  const store = memStore();
  const sess = {id: 'cs_test_zz', livemode: false, payment_status: 'paid', metadata: {tml: nonce, code: 'TML10'}, currency: 'eur', amount_total: 100};
  const stripe = {checkout: {sessions: {retrieve: async id => { if (id !== sess.id) throw Error('nope'); return sess; }}}};
  const ask = id => status(new Request(site + '/api/status?session_id=' + id), {store, stripe, env});
  assert.equal((await (await ask('cs_test_zz')).json()).paid, true);
  assert.equal((await (await ask('cs_test_zz')).json()).paid, true);
  assert.equal((await store.get('code-uses-TML10', {type: 'json'})).n, 1);
  assert.equal((await (await ask('cs_test_other')).json()).paid, false);
  sess.id = 'cs_test_unpaid'; sess.payment_status = 'unpaid';
  assert.equal((await (await ask('cs_test_unpaid')).json()).paid, false);
  sess.id = 'cs_test_live'; sess.payment_status = 'paid'; sess.livemode = true;
  assert.equal((await (await ask('cs_test_live')).json()).paid, false); // test mode never trusts a live session
});

/* ---------- order confirmation mail ---------- */
import {confirmation, sendOrderMails, mailConfig} from './netlify/lib/mailer.mjs';

test('order confirmation: content, sent once, never with missing SMTP', async () => {
  const s = {id: 'cs_live_abcdefgh12345678', livemode: true, payment_status: 'paid', currency: 'sek', amount_total: 108000,
    customer_details: {email: 'driver@example.com', name: 'Alex <b>Racer</b>'}, metadata: {tml: nonce}};
  const items = [{description: 'Race edits (−20%)', quantity: 1, amount_total: 108000}];
  const m = confirmation(s, items, mailConfig({SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'x'}));
  assert.match(m.subject, /TML-12345678/);
  assert.match(m.text, /within 24 hours/); assert.match(m.text, /Race edits — SEK\s1,080(?!\.)/);
  assert.ok(!m.html.includes('<b>Racer'), 'customer name is escaped');
  const sent = [], transport = {sendMail: async x => sent.push(x)};
  const stripe = {checkout: {sessions: {retrieve: async () => s, listLineItems: async () => ({data: items})}}};
  const liveEnv = {STRIPE_MODE: 'live', STRIPE_SECRET_KEY: 'sk_live_x', STRIPE_PUBLISHABLE_KEY: 'pk_live_x', SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'pw'};
  const store = memStore();
  const ask = () => status(new Request(site + '/api/status?session_id=' + s.id), {store, stripe, env: liveEnv, transport});
  await ask(); await ask(); await ask();
  assert.equal(sent.length, 2); // customer + studio note, only once
  assert.equal(sent[0].to, 'driver@example.com'); assert.equal(sent[0].replyTo, 'info@themotorsportlab.com');
  assert.equal(sent[1].to, 'info@themotorsportlab.com');
  assert.equal(await sendOrderMails(s, {stripe, env: {}, transport}), false); // no SMTP configured → skipped
  const boom = {sendMail: async () => { throw Error('smtp down'); }};
  assert.equal(await sendOrderMails(s, {stripe, env: liveEnv, transport: boom}), false); // never throws
});

test('admin test mail reports success and wrong password clearly', async () => {
  const s = stores(), base = {...env, SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'pw'};
  const ck = cookieOf(await admin(post('/api/admin/login', {password: env.ADMIN_PASSWORD}), {env: base, stores: s, ip: 'a'}));
  const ok = await admin(post('/api/admin/testmail', {}, {cookie: ck}), {env: base, stores: s, ip: 'a', transport: {verify: async () => true, sendMail: async () => true}});
  assert.equal(ok.status, 200);
  const bad = await admin(post('/api/admin/testmail', {}, {cookie: ck}), {env: base, stores: s, ip: 'a', transport: {verify: async () => { const e = Error('Invalid login: 535 Authentication failed'); e.code = 'EAUTH'; throw e; }}});
  assert.equal(bad.status, 400); assert.match((await bad.json()).error, /Fel lösenord/);
  const none = await admin(post('/api/admin/testmail', {}, {cookie: ck}), {env: {...env}, stores: s, ip: 'a'});
  assert.match((await none.json()).error, /saknas/);
  assert.equal((await admin(post('/api/admin/testmail', {}), {env: base, stores: s, ip: 'a'})).status, 401);
});

/* ---------- statistics ---------- */
import {hit, summary, refHost} from './netlify/lib/stats.mjs';
const blobStore = () => { const m = new Map(); let v = 0; return {m,
  get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k).d) : m.get(k).d) : null,
  getWithMetadata: async (k, o) => m.has(k) ? {data: o?.type === 'json' ? JSON.parse(m.get(k).d) : m.get(k).d, etag: m.get(k).e} : null,
  set: async (k, d, o = {}) => { if (o.onlyIfNew && m.has(k)) return {modified: false}; if (o.onlyIfMatch && m.get(k)?.e !== o.onlyIfMatch) return {modified: false}; m.set(k, {d, e: 'e' + (++v)}); return {modified: true}; },
  setJSON: async function (k, d, o) { return this.set(k, JSON.stringify(d), o); },
  list: async ({prefix}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))}) };
};
const hitReq = (body, ua = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) Mobile', path = '/api/hit') => new Request(site + path, {method: 'POST', body: JSON.stringify(body), headers: {origin: site, 'user-agent': ua, 'content-type': 'application/json'}});

test('stats: visitors are counted once per day, no IP stored, bots and admin ignored', async () => {
  const stores = {stats: blobStore(), payments: blobStore()};
  const now = Date.parse('2026-12-21T12:00:00Z');
  await hit(hitReq({t: 'pv', p: '/', r: 'https://www.instagram.com/x'}), {stores, ip: '1.1.1.1', country: 'se', now});
  await hit(hitReq({t: 'pv', p: '/shop'}), {stores, ip: '1.1.1.1', country: 'se', now: now + 1000});
  await hit(hitReq({t: 'pv', p: '/shop', r: site + '/'}, 'Mozilla/5.0 (Windows NT 10.0)'), {stores, ip: '2.2.2.2', country: 'GB', now});
  await hit(hitReq({t: 'pv', p: '/'}, 'Googlebot/2.1'), {stores, ip: '3.3.3.3', now});
  await hit(hitReq({t: 'pv', p: '/admin.html'}), {stores, ip: '4.4.4.4', now});
  await hit(hitReq({t: 'ev', e: 'add_to_cart', d: 'race-edits'}), {stores, ip: '1.1.1.1', now});
  await hit(hitReq({t: 'ev', e: 'add_to_cart', d: 'race-edits'}), {stores, ip: '1.1.1.1', now});
  await hit(hitReq({t: 'ev', e: 'evil<script>'}), {stores, ip: '1.1.1.1', now});
  const raw = [...stores.stats.m.values()].map(x => x.d).join(' ');
  assert.ok(!raw.includes('1.1.1.1') && !raw.includes('2.2.2.2'), 'no IPs stored');
  await stores.payments.setJSON('cs_live_aaaaaaaa11111111', {paid: true, at: now, currency: 'sek', total: 108000, items: [{name: 'Race edits', qty: 1}], code: 'TML10'});
  const s = await summary({stores, days: 7, now: now + 60e3, rates: DEFAULT.rates});
  assert.equal(s.totals.visitors, 2); assert.equal(s.totals.pageviews, 3); assert.equal(s.totals.live, 2);
  assert.deepEqual(s.countries, {SE: 1, GB: 1}); assert.deepEqual(s.devices, {mobile: 1, desktop: 1});
  assert.equal(s.refs['instagram.com'], 1); assert.equal(s.refs['(direct)'], 1);
  assert.equal(s.funnel.shop, 2); assert.equal(s.funnel.cart, 1); // unique shop visitors (1.1.1.1 + 2.2.2.2) assert.equal(s.items['race-edits'], 2);
  assert.equal(s.totals.orders, 1); assert.equal(s.totals.revenueSEK, 1080); assert.equal(s.orders[0].code, 'TML10');
  assert.equal(s.days.length, 7); assert.equal(s.days.at(-1).orders, 1);
  assert.equal(refHost('https://themotorsportlab.com/x', 'themotorsportlab.com'), '');
  // another site can't post
  assert.equal((await hit(new Request(site + '/api/hit', {method: 'POST', body: '{}', headers: {origin: 'https://evil.example', 'user-agent': 'x'}}), {stores, ip: '9', now})).status, 403);
});

test('stats: parallel hits are not lost (etag retry)', async () => {
  const stores = {stats: blobStore(), payments: blobStore()};
  const now = Date.parse('2026-12-21T12:00:00Z');
  await Promise.all(Array.from({length: 20}, (_, i) => hit(hitReq({t: 'pv', p: '/'}), {stores, ip: 'ip' + i, now})));
  const s = await summary({stores, days: 1, now, rates: DEFAULT.rates});
  assert.equal(s.totals.pageviews, 20); assert.equal(s.totals.visitors, 20);
});

test('pay requires consent to the terms and an immediate start', async () => {
  const nonce = crypto.randomUUID();
  const stripe = fakeStripe();
  const r = await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'EUR'}), {stripe, env, content});
  assert.equal(r.status, 400); assert.equal((await r.json()).error, 'consent'); assert.equal(stripe.calls.length, 0);
  const ok = await pay(post('/api/pay', {cart: {'race-edits': 1}, nonce, currency: 'EUR', consent: true}), {stripe, env, content});
  assert.equal(ok.status, 200);
  const made = stripe.calls[0][0];
  assert.match(made.metadata.consent, /^terms\+start-now /);
  assert.match(made.custom_text.submit.message, /14-day right of withdrawal/);
  assert.ok(made.custom_text.submit.message.length <= 1200);
});

test('withdrawal function: validates, stores, confirms to the customer and notifies the studio, throttles', async () => {
  const s = {...stores(), payments: memStore()};
  const sent = [];
  const transport = {sendMail: async m => { sent.push(m); }};
  const env = {SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'x'};
  const d = {env, stores: s, ip: '1.2.3.4', transport};
  assert.equal((await withdraw(post('/api/withdraw', {name: 'A', email: 'a@b.se'}, {origin: 'https://evil.example'}), d)).status, 403);
  assert.equal((await withdraw(post('/api/withdraw', {name: '', email: 'a@b.se'}), d)).status, 400);
  assert.equal((await withdraw(post('/api/withdraw', {name: 'Anna', email: 'nope'}), d)).status, 400);
  const r = await withdraw(post('/api/withdraw', {name: 'Anna Berg', email: 'anna@example.com', order: 'tml-1a2b3c4d', what: 'Race edits', msg: 'Changed my mind'}), d);
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.match(j.ref, /^W-\d{8}-[A-Z0-9]+$/); assert.equal(j.mailed, true);
  const saved = [...s.payments.m.entries()].find(([k]) => k.startsWith('withdraw-'));
  assert.ok(saved); assert.equal(JSON.parse(saved[1]).order ?? saved[1].order, 'TML-1A2B3C4D');
  assert.equal(sent[0].to, 'anna@example.com'); assert.match(sent[0].subject, /withdrawal/);
  assert.match(sent[0].text, /TML-1A2B3C4D/);
  assert.equal(sent[1].to, 'info@themotorsportlab.com'); assert.match(sent[1].subject, /^Ånger mottagen/);
  for (let i = 0; i < 6; i++) await withdraw(post('/api/withdraw', {name: 'X', email: 'x@example.com'}), d);
  assert.equal((await withdraw(post('/api/withdraw', {name: 'X', email: 'x@example.com'}), d)).status, 429);
});

test('order confirmation links the terms and the withdrawal form', () => {
  const m = confirmation({id: 'cs_test_abcdefgh12345678', currency: 'eur', amount_total: 9990, customer_details: {name: 'Anna Berg'}}, [{description: 'Race edits', quantity: 1, amount_total: 9990}], {replyTo: 'info@themotorsportlab.com'});
  assert.match(m.text, /withdraw\.html/); assert.match(m.html, /refunds\.html/); assert.match(m.html, /terms\.html/);
});

const listStore = () => { const m = new Map(); return {m,
  get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null,
  setJSON: async (k, v) => m.set(k, JSON.stringify(v)), delete: async k => m.delete(k),
  list: async ({prefix}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };

test('content lists: partners, cases, quotes, events and FAQ validate and sort', () => {
  const c = clone(DEFAULT);
  assert.ok(validate(c).faq.length >= 5);
  c.partners = [{id: 'p1', name: 'Tyre Co', url: 'https://tyre.example', logo: '/media/abcdefabcdefabcdefabcdef', place: 'both', from: '2027-01-01', until: '2027-02-01'}];
  c.cases = [{id: 'c1', title: 'Race edit for X', yt: 'dQw4w9WgXcQ', before: '/assets/grid.webp', after: '/assets/day.webp'}];
  c.quotes = [{id: 'q1', quote: 'Great work', name: 'Anna'}];
  c.events = [{id: 'e2', date: '2027-06-10', series: 'STCC', track: 'Mantorp'}, {id: 'e1', date: '2027-05-01', end: '2027-05-02', series: 'Carrera Cup', track: 'Anderstorp'}];
  const v = validate(c);
  assert.equal(v.partners[0].place, 'both');
  assert.deepEqual(v.events.map(e => e.id), ['e1', 'e2']);
  assert.throws(() => validate({...c, partners: [{id: 'p1', name: 'X', url: 'javascript:alert(1)'}]}), /https/);
  assert.throws(() => validate({...c, partners: [{id: 'p1', name: 'X', logo: 'https://evil.example/x.png'}]}), /logga/);
  assert.throws(() => validate({...c, quotes: [{id: 'q1', quote: '', name: 'A'}]}), /citat/);
  assert.throws(() => validate({...c, events: [{id: 'e1', date: '2027-05-03', end: '2027-05-01', series: 'S', track: 'T'}]}), /slutdatum/);
  assert.throws(() => validate({...c, faq: [{id: 'f', q: 'Q'}]}), /svar/);
  assert.throws(() => validate({...c, events: [{id: 'e1', date: '2027-05-01', series: 'S', track: 'T', start: '2027-05-01 14:00'}]}), /starttid/);
  assert.equal(validate(DEFAULT).events[0].start, '2027-01-30T18:40Z');
});

test('saved content without the new lists gets the default FAQ', async () => {
  const st = memStore(); const old = clone(DEFAULT); delete old.faq; delete old.partners;
  await st.setJSON('site', old);
  const c = await load(st);
  assert.equal(c.faq.length, DEFAULT.faq.length + BATCHES[0].faq.length); assert.deepEqual(c.partners, []);
});

test('newsletter: double opt-in, confirm, unsubscribe, batch send with unsubscribe link', async () => {
  const s = {...stores(), subs: listStore()}, sent = [];
  const transport = {sendMail: async m => { sent.push(m); }};
  const env = {SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'x'};
  const d = {env, stores: s, ip: '9.9.9.9', transport};
  assert.equal((await subscribe(post('/api/subscribe', {email: 'bad'}), d)).status, 400);
  assert.equal((await subscribe(post('/api/subscribe', {email: 'a@b.se'}, {origin: 'https://evil.example'}), d)).status, 403);
  await subscribe(post('/api/subscribe', {email: 'bot@spam.example', website: 'x'}), d); // honeypot: nothing stored
  assert.equal(s.subs.m.size, 0);
  const r = await subscribe(post('/api/subscribe', {email: 'Fan@Example.com'}), d);
  assert.equal(r.status, 200); assert.equal((await r.json()).mailed, true);
  const link = sent[0].text.match(/https:\S+/)[0];
  assert.equal((await subscribers(s)).active.length, 0);
  const c = await subscribe(new Request(link), d);
  assert.equal(c.status, 303); assert.match(c.headers.get('location'), /news=confirmed/);
  assert.equal((await subscribers(s)).active.length, 1);
  const bad = await subscribe(new Request(link.replace(/t=[a-f0-9]+/, 't=' + '0'.repeat(32))), d);
  assert.match(bad.headers.get('location'), /invalid/);
  sent.length = 0;
  assert.equal((await sendNews({stores: s, env, transport, origin: site, subject: '', text: 'x'})).error, 'Skriv både ämne och text.');
  const out = await sendNews({stores: s, env, transport, origin: site, subject: 'New film', text: 'Watch it'});
  assert.equal(out.sent, 1); assert.equal(out.done, true);
  assert.equal(sent[0].to, 'Fan@Example.com');
  const unsub = sent[0].text.match(/Unsubscribe: (\S+)/)[1];
  assert.ok(sent[0].headers['List-Unsubscribe']);
  const u = await subscribe(new Request(unsub), d);
  assert.match(u.headers.get('location'), /news=bye/);
  assert.equal((await subscribers(s)).active.length, 0);
});

test('SEO: film pages render with video data, unknown films return null, sitemap lists films', () => {
  const shell = readFileSync('public/assets/film-shell.html', 'utf8');
  const c = clone(DEFAULT); c.films[0] = {...c.films[0], title: 'Pit <stop> & "strategy"', time: '5:01'};
  const f = c.films.find(x => x.yt);
  const html = filmPage(shell, c, f.id);
  assert.ok(html.includes('<link rel="canonical" href="https://themotorsportlab.com/film/' + f.id + '">'));
  assert.ok(!/\{\{[A-Z0-9]+\}\}/.test(html), 'all placeholders filled');
  assert.ok(html.includes('"@type":"VideoObject"'));
  if (f.title.includes('<')) assert.ok(html.includes('Pit &lt;stop&gt;') && !html.includes('<stop>'));
  assert.equal(filmPage(shell, c, 'nope'), null);
  assert.equal(filmPage(shell, c, c.films.find(x => !x.yt)?.id || 'none'), null);
  const sm = sitemap(c);
  assert.ok(sm.includes('<loc>https://themotorsportlab.com/film/' + f.id + '</loc>'));
  assert.ok(!sm.includes('admin'));
});

test('admin: one-time email link to the studio inbox signs in once; passkey routes need a session', async () => {
  const sent = [], transport = {sendMail: async m => { sent.push(m); }};
  const e2 = {...env, SMTP_USER: 'daniel@themotorsportlab.com', SMTP_PASS: 'x'};
  const d = {env: e2, stores: stores(), ip: '5.5.5.5', transport};
  const r = await admin(post('/api/admin/send-link', {email: 'attacker@evil.example'}), d);
  assert.equal(r.status, 200);
  assert.equal(sent[0].to, 'info@themotorsportlab.com'); // never an address from the request
  const link = sent[0].text.match(/https:\S+/)[0];
  const ok = await admin(new Request(link), d);
  assert.equal(ok.status, 303); assert.equal(ok.headers.get('location'), '/admin.html');
  assert.match(ok.headers.get('set-cookie'), /tml_admin=/);
  const again = await admin(new Request(link), d);
  assert.match(again.headers.get('location'), /link=expired/); assert.equal(again.headers.get('set-cookie'), null);
  assert.equal((await admin(new Request(site + '/api/admin/link?t=' + 'a'.repeat(48)), d)).headers.get('set-cookie'), null);
  await admin(post('/api/admin/send-link', {}), d); await admin(post('/api/admin/send-link', {}), d);
  assert.equal((await admin(post('/api/admin/send-link', {}), d)).status, 429);
  for (const a of ['pk-reg-options', 'pk-register', 'pk-list', 'pk-delete']) assert.equal((await admin(post('/api/admin/' + a, {}), d)).status, 401, a);
  const o = await admin(post('/api/admin/pk-options', {}), d);
  assert.equal(o.status, 200); assert.ok((await o.json()).options.challenge);
  assert.equal((await admin(post('/api/admin/pk-login', {cid: 'x', response: {}}), d)).status, 401);
});

test('deployed additions reach saved content once, and stay removed or edited when the owner changes them', async () => {
  const st = memStore();
  const live = {...clone(DEFAULT), rev: 11};
  live.offers[0].prices.USD = 130;
  await st.setJSON('site', live);
  let c = await load(st);
  assert.deepEqual(c.offers.slice(0, 4).map(o => o.id), ['race-edits', 'sim-highlight', 'sim-livery', 'karting-clip']);
  assert.equal(c.offers[0].prices.USD, 130);
  assert.equal(c.offers.length, DEFAULT.offers.length + BATCHES[0].offers.length);
  assert.doesNotThrow(() => validate(c));
  // remove one and edit another, as the admin does
  c.offers = c.offers.filter(o => o.id !== 'hero-card');
  c.offers.find(o => o.id === 'clip-pack').prices.USD = 199;
  await save(st, c);
  c = await load(st);
  assert.equal(c.offers.some(o => o.id === 'hero-card'), false);
  assert.equal(c.offers.find(o => o.id === 'clip-pack').prices.USD, 199);
  assert.equal(c.offers.find(o => o.id === 'clip-pack').fullPrice, true);
});

test('additions do not duplicate a service the owner already added by hand', async () => {
  const st = memStore();
  const live = {...clone(DEFAULT), rev: 12};
  live.offers.push({...clone(live.offers[0]), id: 'service-abc', name: 'iRacing Livery'});
  await st.setJSON('site', live);
  const c = await load(st), mine = c.offers.filter(o => /iracing livery/i.test(o.name));
  assert.deepEqual(mine.map(o => o.id), ['service-abc']);
  assert.deepEqual(mine[0].cats, ['Sim racing', 'Graphics']);
});

test('services outside campaigns keep their price, and Stripe charges it', async () => {
  const c = clone(await load(memStore()));
  c.campaign = {active: true, name: 'Sale', percent: 40, from: '', until: ''};
  const pack = c.offers.find(o => o.id === 'clip-pack');
  assert.deepEqual(priceFor(pack, 'USD', c), {was: 16900, now: 16900, pct: 0});
  assert.equal(lineItems({'clip-pack': 1}, 'USD', c)[0].price_data.unit_amount, 16900);
  assert.equal(priceFor(c.offers[0], 'USD', c).pct, 40);
  pack.sale = {percent: 10, from: '', until: ''};
  assert.equal(priceFor(pack, 'USD', c).pct, 10);
  assert.throws(() => lineItems({cutdowns: 1}, 'USD', c));
});

test('categories: added once to existing services, editable and validated', async () => {
  const st = memStore();
  const live = clone(DEFAULT); live.offers[1].cats = ['My own'];
  await st.setJSON('site', live);
  let c = await load(st);
  assert.deepEqual(c.offers.find(o => o.id === 'race-edits').cats, ['Video']);
  assert.deepEqual(c.offers.find(o => o.id === live.offers[1].id).cats, ['My own']);
  assert.ok(c.offers.every(o => o.cats?.length));
  c.offers[0].cats = [];
  await save(st, c);
  c = await load(st);
  assert.deepEqual(c.offers[0].cats, []); // cleared in admin stays cleared
  c.offers[0].cats = ['Video', 'video ', 'Karting'];
  assert.equal(validate(c).offers[0].cats.length, 2);
  c.offers[0].cats = ['x'.repeat(31)]; assert.throws(() => validate(c));
  c.offers[0].cats = 'Video'; assert.throws(() => validate(c));
});

test('enquiry: validated, stored, mailed, listed in the admin and deletable', async () => {
  const sent = [], s = {...stores(), enquiries: listStore()};
  const d = {env: {...env, SMTP_USER: 'studio@x.se', SMTP_PASS: 'x'}, stores: s, ip: '7.7.7.7', transport: {sendMail: async m => { sent.push(m); }}};
  const good = {name: 'Ann\r\nBcc: x@y.zz', company: 'Team', email: 'ann@team.example', services: ['Media Production', 'Free cars'], budget: 'lots', description: 'Two race weekends\nin May, buy at http://spam.example'};
  const res = await enquiry(post('/api/enquiry', good), d), j = await res.json();
  assert.equal(res.status, 200); assert.equal(j.mailed, true); assert.match(j.ref, /^E-\d{6}-[A-Z0-9]{5}$/);
  assert.equal(sent.length, 2); assert.equal(sent[0].to, 'info@themotorsportlab.com'); assert.equal(sent[0].replyTo, 'ann@team.example');
  assert.ok(!/[\r\n]/.test(sent[0].subject)); assert.ok(sent[0].text.includes('Two race weekends\nin May'));
  assert.equal(sent[1].to, 'ann@team.example'); assert.ok(!sent[1].text.includes('spam.example'));
  for (const bad of [{services: []}, {name: ' '}, {email: 'nope'}, {email: 'a@b.se,c@d.se'}, {description: 'short'}]) assert.equal((await enquiry(post('/api/enquiry', {...good, ...bad}), {...d, ip: '8.8.8.8'})).status, 400);
  assert.equal((await enquiry(post('/api/enquiry', good, {origin: 'https://evil.example'}), d)).status, 403);
  await enquiry(post('/api/enquiry', {...good, website: 'x'}), d); assert.equal(sent.length, 2);
  // mail down: still stored and confirmed
  const down = await (await enquiry(post('/api/enquiry', good), {...d, transport: {sendMail: async () => { throw Error('down'); }}})).json();
  assert.equal(down.ok, true); assert.equal(down.mailed, false);
  assert.equal((await admin(post('/api/admin/enquiries', {}), d)).status, 401);
  const cookie = issue(env).split(';')[0], ask = (a, b) => admin(post('/api/admin/' + a, b, {cookie}), d);
  const list = (await (await ask('enquiries', {})).json()).list;
  assert.equal(list.length, 2); assert.deepEqual(list[0].services, ['Media Production']); assert.equal(list[0].budget, 'Not decided yet');
  assert.equal((await ask('enquiry-delete', {key: 'nope'})).status, 400);
  assert.equal((await ask('enquiry-delete', {key: list[0].key})).status, 200);
  assert.equal((await (await ask('enquiries', {})).json()).list.length, 1);
  for (let i = 0; i < 8; i++) await enquiry(post('/api/enquiry', good), d);
  assert.equal((await enquiry(post('/api/enquiry', good), d)).status, 429);
});

test('pages: internal links resolve, every division has a page, and all services have a known status', () => {
  for (const x of DIVISIONS) { assert.ok(existsSync(`public/${x.id}.html`)); for (const s of x.services) assert.ok(STATUS[s[2]], s[0]); }
  for (const f of readdirSync('public').filter(f => f.endsWith('.html') && f !== 'admin.html')) {
    const h = readFileSync('public/' + f, 'utf8');
    assert.equal(h.match(/<h1/g)?.length, 1, f);
    for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) assert.ok(u === '/' || existsSync('public' + u), f + ' -> ' + u);
    for (const [, id] of h.matchAll(/href="#([\w-]+)"/g)) assert.ok(h.includes(`id="${id}"`), f + ' #' + id);
  }
});

const bookStore = () => { const m = new Map(); return {m, get: async k => m.has(k) ? JSON.parse(m.get(k)) : null, setJSON: async (k, v, o) => o?.onlyIfNew && m.has(k) ? {modified: false} : (m.set(k, JSON.stringify(v)), {modified: true}), delete: async k => m.delete(k), list: async ({prefix = ''} = {}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };
const {booking, stockholm, offered, cleanConfig, DEFAULT_CONFIG, setStatus, listBookings} = await import('./netlify/lib/booking.mjs');
test('booking: slots follow Stockholm time across clock changes and the owner’s hours', () => {
  assert.equal(new Date(stockholm('2027-01-11', '10:00')).toISOString(), '2027-01-11T09:00:00.000Z');
  assert.equal(new Date(stockholm('2027-03-28', '10:00')).toISOString(), '2027-03-28T08:00:00.000Z');
  assert.equal(new Date(stockholm('2027-10-31', '10:00')).toISOString(), '2027-10-31T09:00:00.000Z');
  const now = Date.parse('2027-01-10T12:00:00Z'), on = {...DEFAULT_CONFIG, active: true, blocked: ['2027-01-12']};
  assert.deepEqual(offered(DEFAULT_CONFIG, now), []);
  const s = offered(on, now);
  assert.ok(s[0] >= '2027-01-11T12:00'); assert.ok(!s.some(x => x.startsWith('2027-01-12'))); assert.ok(s.every(x => ![0, 5, 6].includes(new Date(x).getUTCDay())));
  assert.throws(() => cleanConfig({hours: {1: ['15:00', '10:00']}})); assert.throws(() => cleanConfig({meet: 'javascript:alert(1)'})); assert.throws(() => cleanConfig({blocked: ['2027-02-31']}));
});
test('booking: a slot is sold once, mails carry an invitation, cancelling frees it', async () => {
  const now = Date.parse('2027-01-10T12:00:00Z'), sent = [], s = {...stores(), bookings: bookStore()};
  const d = {env: {...env, SMTP_USER: 'u@x.se', SMTP_PASS: 'p'}, stores: s, ip: '1.1.1.1', now, transport: {sendMail: async m => sent.push(m)}};
  const get = async () => (await booking(new Request(site + '/api/booking'), d)).json();
  assert.equal((await get()).active, false);
  await s.bookings.setJSON('config', {...DEFAULT_CONFIG, active: true});
  const slot = (await get()).slots[0], body = {kind: 'call', slot, name: 'Ann', email: 'ann@team.com', tz: 'America/New_York', note: 'secret text'};
  const both = await Promise.all([booking(post('/api/booking', body), d), booking(post('/api/booking', body), d)]);
  assert.deepEqual(both.map(r => r.status).sort(), [200, 409]);
  assert.equal(sent.length, 2);
  const mail = sent.find(m => m.to === 'ann@team.com');
  assert.match(mail.icalEvent.content, /METHOD:REQUEST/); assert.ok(!mail.text.includes('secret text'));
  assert.ok(!(await get()).slots.includes(slot));
  const [, ref, token] = mail.text.match(/#cancel=([^.]+)\.(\S+)/);
  assert.equal((await booking(post('/api/booking', {kind: 'cancel', ref, token: 'x'.repeat(token.length)}), d)).status, 404);
  assert.equal((await booking(post('/api/booking', {kind: 'cancel', ref, token}), d)).status, 200);
  assert.ok((await get()).slots.includes(slot));
  assert.equal((await booking(post('/api/booking', {...body, slot: '2027-01-11T03:00:00.000Z'}), d)).status, 409);
  assert.equal((await booking(post('/api/booking', body, {origin: 'https://evil.example'}), d)).status, 403);
});
test('booking: race dates are requests until confirmed, then block overlaps', async () => {
  const now = Date.parse('2027-01-10T12:00:00Z'), s = {...stores(), bookings: bookStore()}, d = {env, stores: s, ip: '1.1.1.2', now};
  const race = {kind: 'race', from: '2027-05-06', to: '2027-05-09', event: 'GT race', name: 'Ann', email: 'ann@team.com'};
  const {ref} = await (await booking(post('/api/booking', race), d)).json();
  assert.equal((await booking(post('/api/booking', race), d)).status, 200);
  await setStatus(s.bookings, ref, 'confirmed');
  assert.equal((await booking(post('/api/booking', {...race, from: '2027-05-09', to: '2027-05-10'}), d)).status, 409);
  for (const bad of [{from: '2027-01-10'}, {to: '2027-05-01'}, {to: '2027-06-01'}, {event: ''}, {email: 'x'}]) assert.equal((await booking(post('/api/booking', {...race, ...bad}), {...d, ip: '3.3.3.3'})).status, 400);
  assert.ok((await listBookings(s.bookings, now)).every(x => !('token' in x)));
  assert.equal((await admin(post('/api/admin/bookings', {}), d)).status, 401);
});
