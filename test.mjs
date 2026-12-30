import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {enquiry, listEnquiries, deleteEnquiry} from './netlify/lib/enquiry.mjs';
import {withdraw} from './netlify/lib/withdraw.mjs';
import {unsubscribe} from './netlify/lib/unsubscribe.mjs';
import {admin} from './netlify/lib/admin.mjs';
import {outstanding} from './site/check.mjs';
import {trimmed, page} from './site/lib.mjs';
import pages from './site/pages.mjs';

const site = 'https://example.com';
const mem = () => { const m = new Map(); return {m, get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null, setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); }, delete: async k => { m.delete(k); }, list: async ({prefix = ''} = {}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };
const setup = (over = {}) => { const sent = []; return {sent, env: {ADMIN_PASSWORD: 'correct horse battery', SMTP_USER: 'info@example.com', SMTP_PASS: 'x', ...over.env}, ip: '1.2.3.4', stores: {admin: mem(), enquiries: mem(), payments: mem(), subs: mem()}, transport: over.transport || {sendMail: async m => { sent.push(m); }}}; };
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
  for (const over of [{env: {SMTP_PASS: ''}}, {transport: {sendMail: async () => { throw Error('down'); }}}]) {
    const d = setup(over), j = await (await enquiry(post('/api/enquiry', valid), d)).json();
    assert.equal(j.mailed, false); assert.equal((await listEnquiries(d.stores.enquiries)).length, 1);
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
    const h = html[p.path]; assert.equal((h.match(/<h1/g) || []).length, 1, p.path); assert.ok(p.description.length > 40 && p.description.length < 165, p.path); titles.add(p.title);
    for (const [, href] of h.matchAll(/href="(\/[^"]*)"/g)) { if (href.startsWith('/assets') || /\.(ico|webmanifest)$/.test(href)) continue; const [path, hash] = href.split('?')[0].split('#'); assert.ok(paths.has(path), `${p.path} -> ${href}`); if (hash) assert.ok(html[path].includes(`id="${hash}"`), href); }
  }
  assert.equal(titles.size, pages.length);
  for (const [, to] of redirects.matchAll(/to = "([^"]+)"/g)) assert.ok(paths.has(to), to);
});
test('no trace of the former identity, no colour and no third-party resources', () => {
  const walk = d => readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]);
  const allowed = new Set(['#000', '#fff', '#000000', '#ffffff', '#333', '#555', '#d0d0d0', '#111']);
  const css = readFileSync('site/static/assets/site.css', 'utf8'); for (const c of css.match(/#[0-9a-f]{3,6}\b/gi)) assert.ok(allowed.has(c.toLowerCase()), c);
  for (const f of walk('site').filter(f => /\.(mjs|js|css|html|json|svg)$/.test(f) && !f.endsWith('webauthn.js'))) assert.ok(!/TML\/|ff925e|barlow|youtube|tiktok|googleapis|hotmail/i.test(readFileSync(f, 'utf8')), f);
});
test('the website keeps to what has been decided about discretion, fees and scope', () => {
  const text = Object.fromEntries(pages.map(p => [p.path, p.body().replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ')])), all = Object.values(text).join(' ');
  assert.ok(/Discretion by Principle/.test(text['/discretion']) && text['/discretion'].includes('Exceptional automobiles. Extraordinary discretion.'));
  for (const p of ['/', '/our-approach', '/about']) assert.ok(pages.find(x => x.path === p).body().includes('href="/discretion"'), p);
  for (const p of ['/', '/our-approach', '/terms']) { assert.match(text[p], /brokerage fee is (agreed in writing( before work begins)?[. ]+(It|and) is )?payable only following a successfully completed acquisition/, p); assert.match(text[p], /do not provide transportation, shipping or logistics services/, p); }
  assert.ok(!/fixed fee|success-based|our clients include|years of experience|testimonials? from/i.test(all));
});
