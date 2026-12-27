// Local preview: `npm run dev` serves public/ and runs the real handlers against in-memory data. No payments or emails are sent.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync, readFileSync} from 'node:fs';
import {extname} from 'node:path';
import {load, DEFAULT} from '../netlify/lib/content.mjs';
import {checkCode, withdraw} from '../netlify/lib/core.mjs';
import {admin} from '../netlify/lib/admin.mjs';
import {enquiry} from '../netlify/lib/enquiry.mjs';
import {booking, DEFAULT_CONFIG} from '../netlify/lib/booking.mjs';
import {subscribe} from '../netlify/lib/news.mjs';
import {filmPage, sitemap} from '../netlify/lib/seo.mjs';

const PORT = process.env.PORT || 8888, seed = process.env.CONTENT;
const mem = () => { const m = new Map(); return {get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null, setJSON: async (k, v, o) => o?.onlyIfNew && m.has(k) ? {modified: false} : (m.set(k, JSON.stringify(v)), {modified: true}), set: async (k, v) => (m.set(k, v), {modified: true}), delete: async k => m.delete(k),
  getWithMetadata: async k => m.has(k) ? {data: JSON.parse(m.get(k)), etag: 'x', metadata: {}} : null, list: async ({prefix = ''} = {}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };
const stores = Object.fromEntries(['content', 'media', 'admin', 'payments', 'stats', 'subs', 'enquiries', 'bookings'].map(k => [k, mem()]));
if (seed) await stores.content.setJSON('site', JSON.parse(readFileSync(seed, 'utf8')));
await stores.bookings.setJSON('config', {...DEFAULT_CONFIG, active: true}); // calls are open in the local preview only
const env = {ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'local-preview-only', STRIPE_MODE: 'test'};
const content = async () => seed ? {...await load(stores.content)} : load(stores.content).catch(() => DEFAULT);
const d = {env, stores, store: stores.payments, content, ip: '127.0.0.1'};
const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain'};
const file = async (p, status = 200) => new Response(await readFile('public' + p), {status, headers: {'content-type': TYPES[extname(p)] || 'application/octet-stream'}});

async function route(req) {
  const p = new URL(req.url).pathname;
  if (p === '/api/content') { const {codes, ...c} = await content(); return Response.json(c); }
  if (p === '/api/config') return Response.json({mode: 'off'});
  if (p === '/api/code') return checkCode(req, d);
  if (p === '/api/enquiry') return enquiry(req, d);
  if (p === '/api/booking') return booking(req, d);
  if (p === '/api/withdraw') return withdraw(req, d);
  if (p === '/api/subscribe') return subscribe(req, d);
  if (p === '/api/hit') return new Response(null, {status: 202});
  if (p.startsWith('/api/admin')) return admin(req, d);
  if (p.startsWith('/media/')) return Response.redirect('https://themotorsportlab.com' + p);
  if (p === '/sitemap.xml') return new Response(sitemap(await content()), {headers: {'content-type': 'application/xml'}});
  if (p.startsWith('/film/')) { const h = filmPage(await readFile('public/assets/film-shell.html', 'utf8'), await content(), p.split('/')[2]); return h ? new Response(h, {headers: {'content-type': TYPES['.html']}}) : Response.redirect(new URL('/insights.html', req.url)); }
  if (p.includes('..')) return new Response('', {status: 400});
  if (p === '/') return file('/index.html');
  if (existsSync('public' + p) && extname(p)) return file(p);
  if (existsSync('public' + p + '.html')) return Response.redirect(new URL(p + '.html', req.url), 301);
  return file('/404.html', 404);
}
createServer(async (q, r) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  try {
    const res = await route(new Request(`http://${q.headers.host}${q.url}`, {method: q.method, headers: q.headers, body: chunks.length ? Buffer.concat(chunks) : undefined}));
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
  } catch (err) { console.error(err); r.writeHead(500); r.end(); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
