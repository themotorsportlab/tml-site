import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {enquiry, listEnquiries, deleteEnquiry} from './netlify/lib/enquiry.mjs';
import {withdraw} from './netlify/lib/withdraw.mjs';
import {mailConfig, testMail} from './netlify/lib/mailer.mjs';
import {graphTransport} from './netlify/lib/graph.mjs';
import {unsubscribe} from './netlify/lib/unsubscribe.mjs';
import {admin} from './netlify/lib/admin.mjs';
import {visit, stats, tidy, PAGES} from './netlify/lib/visits.mjs';
import {outstanding} from './site/check.mjs';
import {trimmed, page, company} from './site/lib.mjs';
import pages from './site/pages.mjs';

const site = 'https://example.com';
const mem = () => { const m = new Map(); return {m, get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null, setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); }, delete: async k => { m.delete(k); }, list: async ({prefix = ''} = {}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };
const setup = (over = {}) => { const sent = []; return {sent, env: {ADMIN_PASSWORD: 'correct horse battery', MS_TENANT_ID: '00000000-0000-4000-8000-000000000001', MS_CLIENT_ID: '00000000-0000-4000-8000-000000000002', MS_CLIENT_SECRET: 'not-a-real-secret', ...over.env}, ip: '1.2.3.4', stores: {admin: mem(), enquiries: mem(), payments: mem(), subs: mem(), visits: mem()}, transport: over.transport || {sendMail: async m => { sent.push(m); }}}; };
const post = (path, body, headers = {}) => new Request(site + path, {method: 'POST', body: JSON.stringify(body), headers: {origin: site, 'content-type': 'application/json', ...headers}});
const valid = {type: 'looking', name: 'Anna Example', email: 'anna@example.com', vehicle: 'Example GT', spec: '1973', location: 'Switzerland', contact: 'email'};

test('an enquiry is stored, sent to the contact address and acknowledged', async () => {
  const d = setup(), j = await (await enquiry(post('/api/enquiry', valid), d)).json();
  assert.equal(j.ok, true); assert.equal(j.mailed, true);
  assert.equal(d.sent[0].to, 'daniel@themotorsportlab.com'); assert.equal(d.sent[0].replyTo, 'anna@example.com');
  assert.equal(d.sent[1].to, 'anna@example.com'); assert.ok(!d.sent[1].text.includes('Example GT'));
  const [e] = await listEnquiries(d.stores.enquiries); assert.equal(e.vehicle, 'Example GT');
  assert.equal(await deleteEnquiry(d.stores.enquiries, e.key), true); assert.equal((await listEnquiries(d.stores.enquiries)).length, 0);
});
test('success is never reported when the email has not been accepted', async () => {
  for (const over of [{env: {MS_CLIENT_SECRET: ''}}, {env: {MS_CLIENT_SECRET: '', SMTP_USER: 'old@example.com', SMTP_PASS: 'old'}}, {transport: {sendMail: async () => { throw Error('down'); }}}]) {
    const d = setup(over), j = await (await enquiry(post('/api/enquiry', valid), d)).json();
    assert.equal(j.mailed, false); assert.equal(j.confirmed, false); assert.equal((await listEnquiries(d.stores.enquiries)).length, 1);
  }
});
test('fields are validated according to the nature of the enquiry', async () => {
  for (const [over, field] of [[{name: ' '}, 'name'], [{email: 'x'}, 'email'], [{vehicle: ''}, 'vehicle'], [{spec: ''}, 'spec'], [{location: ''}, 'location'], [{contact: 'phone'}, 'phone'], [{type: 'partnership'}, 'message']]) {
    const r = await enquiry(post('/api/enquiry', {...valid, ...over}), setup()); assert.equal(r.status, 400); assert.equal((await r.json()).field, field);
  }
  const r = await enquiry(post('/api/enquiry', {type: 'partnership', name: 'A', email: 'a@example.com', location: 'Italy', message: 'We are a dealer.'}), setup()); assert.equal(r.status, 200);
  assert.equal((await enquiry(post('/api/enquiry', {...valid, type: 'other'}), setup())).status, 400);
});
test('other origins, robots and repeated submissions are refused', async () => {
  assert.equal((await enquiry(post('/api/enquiry', valid, {origin: 'https://evil.example'}), setup())).status, 403);
  const d = setup(); const j = await (await enquiry(post('/api/enquiry', {...valid, website: 'x'}), d)).json(); assert.equal(j.mailed, false); assert.equal(d.sent.length, 0);
  let last; for (let i = 0; i < 7; i++) last = await enquiry(post('/api/enquiry', valid), d); assert.equal(last.status, 429);
});
test('the receipt repeats no free text and the notification escapes it', async () => {
  const d = setup(); await enquiry(post('/api/enquiry', {...valid, name: 'Win at evil.com now', vehicle: '<b>GT</b>', message: '<img src=x>\nHello'}), d);
  const [note, rec] = d.sent; assert.ok(!/evil|<b>GT|img src=x|Switzerland/.test(rec.html + rec.text)); assert.ok(rec.html.includes('Good day,'));
  assert.ok(!note.html.includes('<b>GT') && !note.html.includes('<img src=x>') && note.html.includes('&lt;b&gt;GT'));
  for (const m of d.sent) { assert.deepEqual([...m.html.matchAll(/cid:([^"]+)/g)].map(x => x[1]), m.attachments.map(a => a.cid)); assert.ok(m.attachments.every(a => a.content.length > 1000)); assert.ok(m.text && m.html.length < 90000); }
  const e = setup(); await enquiry(post('/api/enquiry', valid), e); assert.ok(e.sent[1].html.includes('Dear Anna Example,')); assert.ok(e.sent[1].html.includes('Acquisition of a vehicle'));
});
test('email headers cannot be injected through the form', async () => {
  const d = setup(); await enquiry(post('/api/enquiry', {...valid, vehicle: 'A\r\nBcc: x@example.com'}), d);
  assert.ok(!/[\r\n]/.test(d.sent[0].subject));
  assert.equal((await enquiry(post('/api/enquiry', {...valid, email: 'a@example.com,b@example.com'}), setup())).status, 400);
});
test('the inbox requires a session', async () => {
  const d = setup(); await enquiry(post('/api/enquiry', valid), d);
  assert.equal((await admin(post('/api/admin/inbox', {}), d)).status, 401);
  assert.equal((await admin(post('/api/admin/login', {password: 'wrong'}), d)).status, 401);
  const ok = await admin(post('/api/admin/login', {password: 'correct horse battery'}), d); const cookie = ok.headers.get('set-cookie').split(';')[0];
  const r = await (await admin(post('/api/admin/inbox', {}, {cookie}), d)).json(); assert.equal(r.enquiries.length, 1);
  assert.equal((await admin(post('/api/admin/inbox', {}, {cookie: 'tml_admin=a.b'}), d)).status, 401);
});
test('one-time sign-in links go to the company address and work once', async () => {
  const d = setup(); assert.equal((await admin(post('/api/admin/send-link', {}), d)).status, 200);
  assert.equal(d.sent[0].to, 'daniel@themotorsportlab.com'); const link = d.sent[0].text.match(/https:\S+/)[0];
  assert.ok((await admin(new Request(link), d)).headers.get('set-cookie')); assert.equal((await admin(new Request(link), d)).headers.get('set-cookie'), null);
});
test('former customers can withdraw and unsubscribe', async () => {
  const d = setup(); const j = await (await withdraw(post('/api/withdraw', {name: 'A', email: 'a@example.com', order: 'tml-1'}), d)).json(); assert.equal(j.mailed, true); assert.equal(d.sent.length, 2);
  const k = 'sub-' + 'a'.repeat(32), t = 'b'.repeat(32); await d.stores.subs.setJSON(k, {email: 'x@example.com', token: t, status: 'active'});
  await unsubscribe(new Request(`${site}/api/subscribe?a=out&k=${k}&t=${'c'.repeat(32)}`), d); assert.equal(d.stores.subs.m.size, 1);
  await unsubscribe(new Request(`${site}/api/subscribe?a=out&k=${k}&t=${t}`), d); assert.equal(d.stores.subs.m.size, 0);
});
test('publication waits for company details and approvals', () => {
  const c = {legalName: null, registrationNumber: null, postalAddress: null, approved: {privacyPolicy: false, terms: false, heroImageRights: false}};
  assert.equal(outstanding(c).length, 6);
  assert.equal(outstanding({legalName: 'a', registrationNumber: 'b', postalAddress: 'c', approved: {privacyPolicy: true, terms: true, heroImageRights: true}}).length, 0);
});
test('the live build shows no review marks, the preview build does', () => {
  const build = CONTEXT => { execFileSync('node', ['site/build.mjs'], {env: {...process.env, CONTEXT}}); return ['terms', 'privacy-policy'].map(f => readFileSync(`dist/${f}.html`, 'utf8')).join(''); };
  assert.ok(!/To be confirmed|Draft for review|\{\{|<li>Home:/.test(build('production')));
  assert.match(build('deploy-preview'), /To be confirmed/);
});
test('the wordmark paths are never altered', () => {
  for (const f of ['Black', 'White']) { const s = readFileSync(`site/static/assets/brand/TML-${f}-Wordmark.svg`, 'utf8'); const paths = x => x.match(/<path[^>]+>/g).join(''); assert.equal(paths(trimmed(s)), paths(s)); }
});
test('every page has its own metadata, one main heading and working internal links', () => {
  const redirects = readFileSync('netlify.toml', 'utf8'), paths = new Set(pages.map(p => p.path)), titles = new Set(), html = Object.fromEntries(pages.map(p => [p.path, page({...p, body: p.body()})]));
  for (const p of pages) {
    const h = html[p.path]; assert.equal((h.match(/<h1/g) || []).length, 1, p.path); assert.ok(p.description.length > 40 && p.description.length < 170, p.path); titles.add(p.title);
    for (const [, href] of h.matchAll(/href="(\/[^"]*)"/g)) { if (href.startsWith('/assets') || /\.(ico|webmanifest)$/.test(href)) continue; const [path, hash] = href.split('?')[0].split('#'); assert.ok(paths.has(path), `${p.path} -> ${href}`); if (hash) assert.ok(html[path].includes(`id="${hash}"`), href); }
  }
  assert.equal(titles.size, pages.length);
  for (const [, to] of redirects.matchAll(/to = "(\/[^"]*)"/g)) assert.ok(paths.has(to), to);
});
test('the website has one address, and search engines are given that one', () => {
  const rules = readFileSync('netlify.toml', 'utf8').split('[[redirects]]').slice(1).map(r => ({from: r.match(/from = "([^"]+)"/)[1], to: r.match(/to = "([^"]+)"/)[1], status: +r.match(/status = (\d+)/)[1], force: /force = true/.test(r)}));
  const hosts = rules.filter(r => /^https?:/.test(r.from)); assert.equal(rules.indexOf(hosts.at(-1)), hosts.length - 1);
  assert.deepEqual(hosts.map(r => r.from).sort(), ['themotorsportlab.net', 'tml-site.netlify.app'].flatMap(h => [`http://${h}/*`, `https://${h}/*`]).sort());
  for (const r of hosts) assert.deepEqual([r.to, r.status, r.force], ['https://themotorsportlab.com/:splat', 301, true], r.from);
  execFileSync('node', ['site/build.mjs'], {env: {...process.env, CONTEXT: 'production'}});
  const open = pages.filter(p => p.index !== false), url = p => `https://themotorsportlab.com${p.path}`;
  assert.deepEqual([...readFileSync('dist/sitemap.xml', 'utf8').matchAll(/<loc>([^<]+)/g)].map(m => m[1]), open.map(url));
  const robots = readFileSync('dist/robots.txt', 'utf8'), closed = [...robots.matchAll(/^Disallow: (.+)$/gm)].map(m => m[1]);
  assert.match(robots, /^Allow: \/$/m); assert.match(robots, /^Sitemap: https:\/\/themotorsportlab\.com\/sitemap\.xml$/m);
  for (const p of pages) {
    const h = readFileSync(`dist/${p.path === '/' ? 'index' : p.path.slice(1)}.html`, 'utf8'), head = h.slice(0, h.indexOf('</head>')), listed = open.includes(p);
    assert.deepEqual([...head.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m => m[1]), listed ? [url(p)] : [], p.path);
    assert.equal(/content="noindex/.test(head), !listed, p.path); if (listed) assert.ok(!closed.some(c => p.path.startsWith(c)), p.path);
    assert.ok(!/\bfilms?\b|filmmak|media|content creation|production|themotorsportlab\.net|netlify\.app/i.test(head.replace(/<script(?! type="application\/ld)[^>]*>/g, '').replace(/ media="[^"]*"/g, '')), p.path);
  }
  const graph = JSON.parse(readFileSync('dist/index.html', 'utf8').match(/ld\+json">(.+?)<\/script>/)[1])['@graph'], [web, org] = ['WebSite', 'Organization'].map(t => graph.find(g => g['@type'] === t));
  assert.equal(web.publisher['@id'], org['@id']); for (const a of [org.logo.url, org.image]) assert.ok(readFileSync('dist' + new URL(a).pathname).length, a);
});
test('no trace of the former identity, no colour and no third-party resources', () => {
  const walk = d => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
  const allowed = new Set(['#000', '#fff', '#000000', '#ffffff', '#333', '#555', '#d0d0d0', '#111']);
  const css = readFileSync('site/static/assets/site.css', 'utf8'); for (const c of css.match(/#[0-9a-f]{3,6}\b/gi)) assert.ok(allowed.has(c.toLowerCase()), c);
  for (const f of walk('site').filter(f => /\.(mjs|js|css|html|json|svg)$/.test(f) && !f.endsWith('webauthn.js'))) assert.ok(!/TML\/|ff925e|barlow|youtube|tiktok|googleapis|hotmail/i.test(readFileSync(f, 'utf8')), f);
});
test('motion never hides anything without JavaScript or from visitors who ask for reduced motion', () => {
  const css = readFileSync('site/static/assets/site.css', 'utf8'), js = readFileSync('site/static/assets/motion.js', 'utf8');
  assert.match(js, /prefers-reduced-motion: reduce\)'\)\.matches\) return;\s+root\.classList\.add\('motion'\)/);
  for (const line of css.split('\n').filter(l => /\[data-(rise|gleam)\]|\.lit\)/.test(l) && !/^\/\*/.test(l.trim()))) for (const [sel] of line.matchAll(/[^{};]*\[data-(?:rise|gleam)\][^{]*\{|[^{};]*\.lit\)[^{]*\{/g)) assert.match(sel, /\.motion /, sel);
  for (const p of pages) { const h = page({...p, body: p.body()}); assert.ok(h.indexOf('/assets/motion.js') > 0 && h.indexOf('/assets/motion.js') < h.indexOf('/assets/site.css'), p.path); assert.ok(!/ style="/.test(h), p.path); }
});
test('the website keeps to what has been decided about discretion, fees and scope', () => {
  const text = Object.fromEntries(pages.map(p => [p.path, p.body().replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')])), all = Object.values(text).join(' ');
  assert.ok(/Discretion by Principle/.test(text['/discretion']) && text['/discretion'].includes('Exceptional automobiles. Extraordinary discretion.'));
  for (const p of ['/', '/our-approach', '/about']) assert.ok(pages.find(x => x.path === p).body().includes('href="/discretion"'), p);
  for (const p of ['/', '/our-approach', '/terms']) { assert.match(text[p], /brokerage fee is (agreed in writing( before work begins)?[. ]+(It|and) is )?payable only following a successfully completed acquisition/, p); assert.match(text[p], /do not provide transportation, shipping or logistics services/, p); }
  assert.ok(!/fixed fee|success-based|our clients include|years of experience|testimonials? from/i.test(all));
});
const beacon = (body, headers = {}) => new Request(site + '/api/visit', {method: 'POST', body: JSON.stringify(body), headers: {origin: site, 'user-agent': 'Mozilla/5.0 (iPhone) Safari', ...headers}});
const T = Date.parse('2026-12-30T10:00:00Z'), DAY = 864e5;
test('visits are joined by day, timed and counted by country, without any address being stored', async () => {
  const d = setup(), hit = (id, page, seconds, now, over = {}, headers = {}) => visit(beacon({id: id.repeat(12), page, seconds, age: seconds}, headers), {...d, country: 'CH', now, ...over});
  await hit('a', '/', 3, T); await hit('a', '/', 40, T + 37e3); await hit('a', '/', 12, T + 38e3); await hit('b', '/discretion', 80, T + 120e3);
  await hit('c', '/', 10, T + 3 * 36e5); await hit('d', '/our-services.html', 30, T, {ip: '9.9.9.9', country: 'DE'}); await hit('e', '/', 5, T - DAY);
  const j = await stats(d.stores.visits, 7, T + 4 * 36e5);
  assert.equal(j.visitors, 3); assert.equal(j.visits, 4); assert.deepEqual(j.countries.map(c => [c.code, c.visitors]), [['CH', 2], ['DE', 1]]);
  assert.deepEqual(j.chart.map(p => p.visitors), [0, 0, 0, 0, 0, 1, 2]); assert.equal(j.chart.at(-1).at, '2026-12-30');
  const long = j.latest.find(v => v.pages.length === 2); assert.equal(long.seconds, 120); assert.deepEqual(long.pages.map(p => p.page), ['Startsidan', 'Discretion']);
  assert.equal((await stats(d.stores.visits, 1, T + 4 * 36e5)).visitors, 2); assert.equal((await stats(d.stores.visits, 365, T + 4 * 36e5)).chart.at(-1).at, '2026-12');
  assert.ok(!/1\.2\.3\.4|9\.9\.9\.9|iPhone|Safari/.test(JSON.stringify([...d.stores.visits.m])));
});
test('robots, previews, objections, the owner and unknown addresses are not counted', async () => {
  const d = setup(), ok = {id: 'a'.repeat(12), page: '/', seconds: 5, age: 5};
  for (const h of [{'user-agent': 'Googlebot/2.1'}, {dnt: '1'}, {'sec-gpc': '1'}, {cookie: 'x=1; tml_own=1'}]) assert.equal((await visit(beacon(ok, h), d)).status, 204);
  await visit(beacon(ok), {...d, preview: true}); await visit(beacon({...ok, page: '/x'}), d); await visit(beacon({...ok, id: '../'}), d);
  assert.equal((await visit(beacon(ok, {origin: 'https://evil.example'}), d)).status, 403); assert.equal(d.stores.visits.m.size, 0);
  assert.deepEqual(Object.keys(PAGES).sort(), pages.filter(p => PAGES[p.path] || p.index !== false).map(p => p.path).sort());
});
test('the nightly run removes keys and codes, keeps the figures and deletes them after a year', async () => {
  const d = setup(), store = d.stores.visits;
  for (const [id, page] of [['a', '/'], ['b', '/about']]) await visit(beacon({id: id.repeat(12), page, seconds: 20, age: 20}), {...d, country: 'SE', now: T});
  const before = await stats(store, 7, T + 2 * DAY); await tidy(store, T + DAY); assert.ok([...store.m.keys()].some(k => k.startsWith('salt-')));
  await tidy(store, T + 2 * DAY); assert.deepEqual([...store.m.keys()], ['day-2026-12-30']); assert.deepEqual(await stats(store, 7, T + 2 * DAY), before);
  await tidy(store, T + 2 * DAY); assert.deepEqual(await stats(store, 7, T + 2 * DAY), before);
  await tidy(store, T + 400 * DAY); assert.equal(store.m.size, 0);
});
test('the statistics require a session and mark the owner’s own browser', async () => {
  const d = setup(); assert.equal((await admin(post('/api/admin/stats', {period: 7}), d)).status, 401);
  const cookie = (await admin(post('/api/admin/login', {password: 'correct horse battery'}), d)).headers.get('set-cookie').split(';')[0];
  const r = await admin(post('/api/admin/stats', {period: 7}, {cookie}), d); assert.equal((await r.json()).visitors, 0); assert.match(r.headers.get('set-cookie'), /^tml_own=1; Path=\/api\/visit; HttpOnly/);
  assert.ok(!/setItem|document\.cookie|indexedDB/.test(readFileSync('site/static/assets/visit.js', 'utf8')));
});
test('both founders can be reached from every page', () => {
  assert.ok(company.people.length && company.people.every(p => p.name && p.role && /@themotorsportlab\.com$/.test(p.email)));
  for (const p of pages) for (const {email} of company.people) assert.ok(page({...p, body: p.body()}).includes('mailto:' + email), p.path);
});

// Microsoft 365: messages leave through Microsoft Graph, signed in as the company's own application.
const parse = raw => { const [head] = raw.split('\r\n\r\n'); return Object.fromEntries(head.replace(/\r\n[ \t]+/g, ' ').split('\r\n').map(l => [l.slice(0, l.indexOf(':')).toLowerCase(), l.slice(l.indexOf(':') + 1).trim()])); };
const reply = (status, body, headers = {}) => new Response(body === undefined ? null : JSON.stringify(body), {status, headers});
const microsoft = (answer = {}) => {
  const calls = [];
  const f = async (url, init) => {
    const step = url.startsWith('https://login.microsoftonline.com/') ? 'token' : 'send';
    calls.push({step, url, init, mime: step === 'send' ? Buffer.from(init.body, 'base64').toString() : ''});
    const n = calls.filter(c => c.step === step).length, a = answer[step]?.(n);
    if (a) return a;
    return step === 'token' ? reply(200, {access_token: 'token-' + n, expires_in: 3599}) : reply(202, undefined, {'request-id': 'req-' + n});
  };
  return {calls, f};
};
let nth = 0;
const connected = answer => { const m = microsoft(answer), d = setup({env: {MS_CLIENT_SECRET: 'not-a-real-secret-' + ++nth}}); d.transport = graphTransport(mailConfig(d.env), m.f); return {...m, d}; };
const quiet = async run => { const out = [], keep = {}; for (const k of ['log', 'warn', 'error']) { keep[k] = console[k]; console[k] = (...a) => out.push(a.join(' ')); } try { return {value: await run(), out}; } finally { Object.assign(console, keep); } };
const ask = (d, over) => quiet(async () => (await enquiry(post('/api/enquiry', {...valid, ...over}), d)).json());

test('an enquiry is sent through Microsoft Graph as the company mailbox', async () => {
  const {calls, d} = connected(), {value: j, out} = await ask(d);
  assert.equal(j.mailed, true); assert.equal(j.confirmed, true); assert.deepEqual(calls.map(c => c.step), ['token', 'send', 'send']);
  const [t, note, rec] = calls, form = new URLSearchParams(t.init.body);
  assert.equal(t.url, `https://login.microsoftonline.com/${d.env.MS_TENANT_ID}/oauth2/v2.0/token`);
  assert.equal(form.get('grant_type'), 'client_credentials'); assert.equal(form.get('scope'), 'https://graph.microsoft.com/.default'); assert.ok(!t.url.includes(d.env.MS_CLIENT_SECRET));
  for (const s of [note, rec]) { assert.equal(s.url, 'https://graph.microsoft.com/v1.0/users/daniel%40themotorsportlab.com/sendMail'); assert.equal(s.init.headers['Content-Type'], 'text/plain'); assert.equal(s.init.headers.Authorization, 'Bearer token-1'); assert.ok(s.init.body.length < 3e6); }
  const a = parse(note.mime), b = parse(rec.mime);
  assert.equal(a.from, 'The Motorsport Lab <daniel@themotorsportlab.com>'); assert.equal(a.to, 'daniel@themotorsportlab.com'); assert.equal(a['reply-to'], 'anna@example.com');
  assert.equal(b.from, 'The Motorsport Lab <daniel@themotorsportlab.com>'); assert.equal(b.to, 'anna@example.com'); assert.equal(b['reply-to'], 'daniel@themotorsportlab.com');
  for (const s of [note, rec]) { assert.ok(s.mime.includes(j.ref)); assert.match(s.mime, /text\/plain/); assert.match(s.mime, /text\/html/); assert.match(s.mime, /Content-ID: </i); }
  assert.deepEqual(out, [`mail accepted: notification ${j.ref} req-1`, `mail accepted: confirmation ${j.ref} req-2`]);
});
test('a refusal by Microsoft is never reported as a success, and the enquiry is kept', async () => {
  for (const [answer, code] of [
    [{token: () => reply(401, {error: 'invalid_client', error_description: 'AADSTS7000215: secret', error_codes: [7000215], trace_id: 'tr-1'})}, 'token 401 AADSTS7000215 tr-1'],
    [{token: () => reply(200, {})}, 'token 200'],
    [{send: () => reply(403, {error: {code: 'ErrorAccessDenied', message: 'daniel@themotorsportlab.com'}}, {'request-id': 'r9'})}, 'send 403 ErrorAccessDenied r9'],
    [{send: () => reply(503, {})}, 'send 503'], [{send: () => reply(200, {})}, 'send 200'],
    [{send: () => { throw Error('connect failed for anna@example.com'); }}, 'send network'],
    [{send: () => { throw Object.assign(Error('x'), {name: 'TimeoutError'}); }}, 'send timeout'],
  ]) {
    const {calls, d} = connected(answer), {value: j, out} = await ask(d);
    assert.equal(j.ok, true); assert.equal(j.mailed, false); assert.equal(j.confirmed, false); assert.equal((await listEnquiries(d.stores.enquiries)).length, 1);
    assert.deepEqual(out, [`mail failed: notification ${j.ref} ${code}`]); assert.ok(calls.filter(c => c.step === 'send').length < 2);
  }
});
test('a confirmation that fails is reported separately from the notification', async () => {
  const {d} = connected({send: n => n === 2 && reply(400, {error: {code: 'ErrorInvalidRecipients'}})}), {value: j, out} = await ask(d);
  assert.equal(j.mailed, true); assert.equal(j.confirmed, false); assert.equal(out[1], `mail failed: confirmation ${j.ref} send 400 ErrorInvalidRecipients`);
});
test('a message is only tried again when Microsoft has said that it was not taken', async () => {
  const a = connected({send: n => n === 1 && reply(401, {})}); assert.equal((await ask(a.d)).value.mailed, true); assert.deepEqual(a.calls.map(c => c.step), ['token', 'send', 'token', 'send', 'send']);
  const b = connected({send: n => n === 1 && reply(429, {}, {'retry-after': '0'})}); assert.equal((await ask(b.d)).value.mailed, true); assert.equal(b.calls.filter(c => c.step === 'send').length, 3);
  const c = connected({send: n => n === 1 && reply(429, {}, {'retry-after': '120'})}); assert.equal((await ask(c.d)).value.mailed, false);
});
test('the mail log holds no address, message, token or secret', async () => {
  for (const answer of [{}, {token: () => reply(400, {error: 'invalid_request', error_description: 'anna@example.com not-a-real-secret'})}, {send: () => reply(403, {error: {code: 'Error anna@example.com <b>', message: 'Example GT'}})}]) {
    const {d} = connected(answer), {out} = await ask(d, {message: 'A private matter'});
    assert.ok(out.length); assert.ok(!/@|Anna|Example GT|private matter|token-\d|not-a-real|Bearer/.test(out.join('\n')), out.join('\n'));
  }
});
test('the old mail server is gone and no Microsoft setting reaches the browser', () => {
  const read = dir => readdirSync(dir, {recursive: true, withFileTypes: true}).filter(x => x.isFile() && /\.(mjs|js|html|json)$/.test(x.name)).map(x => readFileSync(`${x.parentPath}/${x.name}`, 'utf8')).join('\n');
  assert.ok(!/SMTP_|smtp\.|porkbun/i.test(read('netlify'))); assert.ok(!/MS_(TENANT|CLIENT|SENDER)|graph\.microsoft|login\.microsoftonline/.test(read('site/static')));
  assert.equal(mailConfig({SMTP_USER: 'a@example.com', SMTP_PASS: 'x'}), null);
  const cfg = mailConfig(setup({env: {ENQUIRY_NOTIFY: 'old@example.com', MS_SENDER: 'studio@themotorsportlab.com'}}).env); assert.equal(cfg.notify, 'daniel@themotorsportlab.com'); assert.equal(cfg.user, 'studio@themotorsportlab.com');
  assert.equal(mailConfig(setup({env: {MS_TENANT_ID: 'x/../y'}}).env), null);
});
test('the test message explains the likely faults', async () => {
  const d = setup(), send = answer => { const env = {...d.env, MS_CLIENT_SECRET: 'not-a-real-secret-' + ++nth}; return quiet(() => testMail(env, graphTransport(mailConfig(env), microsoft(answer).f))); };
  assert.deepEqual((await send()).value, {ok: true, to: 'daniel@themotorsportlab.com'});
  assert.match((await send({send: () => reply(403, {error: {code: 'ErrorAccessDenied'}})})).value.error, /Mail\.Send/);
  assert.match((await send({token: () => reply(401, {error_codes: [7000222]})})).value.error, /gått ut/);
  assert.match((await testMail({}, undefined)).error, /MS_TENANT_ID/);
});
