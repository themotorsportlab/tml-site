// Local preview of dist/ with the real handlers against in-memory data. No email is sent unless MAILBOX is set, in which case messages are written there.
import {createServer} from 'node:http';
import {appendFileSync, existsSync, readFileSync} from 'node:fs';
import {extname} from 'node:path';
import {enquiry} from '../netlify/lib/enquiry.mjs';
import {withdraw} from '../netlify/lib/withdraw.mjs';
import {unsubscribe} from '../netlify/lib/unsubscribe.mjs';
import {admin} from '../netlify/lib/admin.mjs';
import {visit} from '../netlify/lib/visits.mjs';

const PORT = process.env.PORT || 8888, root = new URL('../dist', import.meta.url).pathname, toml = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');
const mem = () => { const m = new Map(); return {get: async (k, o) => m.has(k) ? (o?.type === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null, setJSON: async (k, v) => { m.set(k, JSON.stringify(v)); }, delete: async k => { m.delete(k); }, list: async ({prefix = ''} = {}) => ({blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))})}; };
const stores = {admin: mem(), enquiries: mem(), payments: mem(), subs: mem(), visits: mem()};
const mailbox = process.env.MAILBOX;
const env = {ADMIN_PASSWORD: 'local-preview-only', ...(mailbox ? {MS_TENANT_ID: '00000000-0000-4000-8000-000000000001', MS_CLIENT_ID: '00000000-0000-4000-8000-000000000002', MS_CLIENT_SECRET: 'x'} : {})};
const transport = mailbox ? {sendMail: async m => appendFileSync(mailbox, JSON.stringify(m) + '\n')} : undefined;
const d = {env, stores, ip: '127.0.0.1', country: 'SE', transport};
const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json'};
const redirects = [...toml.matchAll(/from = "([^"]+)"\s+to = "([^"]+)"/g)].map(m => [m[1], m[2]]);
const csp = toml.match(/Content-Security-Policy = "([^"]+)"/)[1];
const file = (p, status = 200) => new Response(readFileSync(root + p), {status, headers: {'content-type': TYPES[extname(p)] || 'application/octet-stream', 'content-security-policy': csp}});

async function route(req) {
  const p = decodeURIComponent(new URL(req.url).pathname);
  if (p === '/api/enquiry') return enquiry(req, d);
  if (p === '/api/withdraw') return withdraw(req, d);
  if (p === '/api/visit') return visit(req, d);
  if (p === '/api/subscribe') return unsubscribe(req, d);
  if (p.startsWith('/api/admin')) return admin(req, d);
  if (p.includes('..')) return new Response('', {status: 400});
  const r = redirects.find(([from]) => from.endsWith('/*') ? p.startsWith(from.slice(0, -1)) : from === p);
  if (r) return new Response(null, {status: 301, headers: {location: r[1]}});
  if (p === '/') return file('/index.html');
  if (extname(p) && existsSync(root + p)) return file(p);
  if (existsSync(root + p + '.html')) return file(p + '.html');
  return file('/404.html', 404);
}
createServer(async (q, r) => {
  const chunks = []; for await (const c of q) chunks.push(c);
  try {
    const res = await route(new Request(`http://${q.headers.host}${q.url}`, {method: q.method, headers: q.headers, body: chunks.length ? Buffer.concat(chunks) : undefined}));
    r.writeHead(res.status, Object.fromEntries(res.headers)); r.end(Buffer.from(await res.arrayBuffer()));
  } catch (err) { console.error(err); r.writeHead(500); r.end(); }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
