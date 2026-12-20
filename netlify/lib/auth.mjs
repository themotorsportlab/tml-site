// Password login for /admin. One password (ADMIN_PASSWORD in Netlify), a signed HttpOnly cookie, and login throttling.
import {createHmac, timingSafeEqual, createHash} from 'node:crypto';

const COOKIE = 'tml_admin';
const HOURS = 12;
const MAX_FAILS = 6, WINDOW_MS = 15 * 60 * 1000;

export function password(env) {
  const p = env.ADMIN_PASSWORD || '';
  if (p.length < 10) throw Error('ADMIN_PASSWORD must be set (at least 10 characters)');
  return p;
}
const key = env => createHash('sha256').update('tml-admin:' + password(env)).digest();
const sign = (body, env) => createHmac('sha256', key(env)).update(body).digest('base64url');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); };

export function issue(env, now = Date.now()) {
  const body = Buffer.from(JSON.stringify({exp: now + HOURS * 3600e3})).toString('base64url');
  const token = body + '.' + sign(body, env);
  return COOKIE + '=' + token + '; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=' + HOURS * 3600;
}
export const clear = () => COOKIE + '=; Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=0';

export function verify(req, env, now = Date.now()) {
  const m = (req.headers.get('cookie') || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  if (!m) return false;
  const [body, mac] = m[1].split('.');
  if (!body || !mac || !same(mac, sign(body, env))) return false;
  try { return JSON.parse(Buffer.from(body, 'base64url')).exp > now; } catch { return false; }
}

export function checkPassword(given, env) {
  const a = createHash('sha256').update(String(given || '')).digest();
  const b = createHash('sha256').update(password(env)).digest();
  return timingSafeEqual(a, b);
}

// Throttle by client IP (hashed). store: Netlify Blobs store.
const ipKey = (ip, kind = 'fail') => kind + '-' + createHash('sha256').update(String(ip || 'unknown')).digest('hex').slice(0, 32);
export async function locked(store, ip, now = Date.now(), kind = 'fail', max = MAX_FAILS) {
  const r = await store.get(ipKey(ip, kind), {type: 'json'});
  return !!r && r.n >= max && now - r.t < WINDOW_MS;
}
export async function failed(store, ip, now = Date.now(), kind = 'fail') {
  const k = ipKey(ip, kind);
  const r = await store.get(k, {type: 'json'});
  const n = r && now - r.t < WINDOW_MS ? r.n + 1 : 1;
  await store.setJSON(k, {n, t: r && now - r.t < WINDOW_MS ? r.t : now});
}
export const reset = (store, ip) => store.delete(ipKey(ip));
