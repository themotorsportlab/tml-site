// Cookie-free visitor statistics. No IP addresses are stored: a visitor is a daily-salted
// hash of IP + browser, so the same person can't be followed from one day to the next.
import {createHash, randomBytes} from 'node:crypto';
import {today} from '../../public/assets/pricing.mjs';

const json = (status, data) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|headless|lighthouse|monitor|curl|wget|python|axios|node-fetch/i;
const EVENTS = ['add_to_cart', 'checkout', 'purchase', 'film', 'quote', 'contact', 'code', 'partner', 'subscribe'];
const MAX_KEYS = 300;

const bump = (obj, key, n = 1) => {
  key = String(key || '').slice(0, 120) || '(none)';
  if (!(key in obj) && Object.keys(obj).length >= MAX_KEYS) key = '(other)';
  obj[key] = (obj[key] || 0) + n;
};
const emptyDay = () => ({pv: 0, v: {}, sv: {}, pages: {}, refs: {}, countries: {}, dev: {mobile: 0, desktop: 0}, ev: {}, films: {}, items: {}, utm: {}});

// Read-modify-write with an etag check, retried, so parallel hits aren't lost.
async function update(store, key, fn, init) {
  for (let i = 0; i < 25; i++) {
    if (i) await new Promise(r => setTimeout(r, Math.random() * 15 * i));
    const cur = await store.getWithMetadata(key, {type: 'json'});
    const data = cur?.data || init();
    fn(data);
    const res = await store.setJSON(key, data, cur ? {onlyIfMatch: cur.etag} : {onlyIfNew: true});
    if (res?.modified !== false) return data;
  }
}

async function dailySalt(store, day) {
  const key = 'salt-' + day;
  let s = await store.get(key);
  if (!s) { await store.set(key, randomBytes(16).toString('hex'), {onlyIfNew: true}); s = await store.get(key); }
  return s;
}

export function refHost(ref, ownHost) {
  try { const h = new URL(ref).hostname.replace(/^www\./, ''); return !h || h === ownHost.replace(/^www\./, '') ? '' : h; } catch { return ''; }
}

export async function hit(req, {stores, ip, country, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  const origin = req.headers.get('origin'), own = new URL(req.url);
  if (origin && origin !== own.origin) return json(403, {});
  const ua = req.headers.get('user-agent') || '';
  if (!ua || BOT.test(ua)) return json(202, {});
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 2000)); } catch { return json(400, {}); }
  const path = String(b.p || '/').split('?')[0].slice(0, 100);
  if (path.startsWith('/admin')) return json(202, {});
  const store = stores.stats, day = today(new Date(now));
  const salt = await dailySalt(store, day);
  const visitor = createHash('sha256').update(salt + '|' + ip + '|' + ua).digest('hex').slice(0, 16);
  await update(store, 'day-' + day, d => {
    if (b.t === 'pv') {
      d.pv++;
      const isNew = !(visitor in d.v);
      d.v[visitor] = now;
      bump(d.pages, path);
      if (path === '/shop' || path === '/shop.html') { d.sv = d.sv || {}; d.sv[visitor] = 1; }
      if (isNew) {
        bump(d.countries, (country || '??').toUpperCase().slice(0, 2));
        d.dev[/Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop']++;
        const r = refHost(b.r, own.hostname); if (r) bump(d.refs, r); else bump(d.refs, '(direct)');
        if (b.u) bump(d.utm, String(b.u).toLowerCase());
      }
    } else if (b.t === 'ev' && EVENTS.includes(b.e)) {
      d.ev[b.e] = d.ev[b.e] || {n: 0, v: {}};
      d.ev[b.e].n++; d.ev[b.e].v[visitor] = 1;
      if (b.e === 'film' && b.d) bump(d.films, b.d);
      if (b.e === 'add_to_cart' && b.d) bump(d.items, b.d);
      if (b.e === 'partner' && b.d) bump(d.partners ||= {}, b.d);
    }
  }, emptyDay);
  return json(202, {});
}

// Summary for the admin page: one entry per day plus totals and recent orders.
export async function summary({stores, days = 30, now = Date.now(), rates = {}}) {
  days = Math.min(Math.max(days | 0, 1), 365);
  const list = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = today(new Date(now - i * 864e5));
    const d = (await stores.stats.get('day-' + day, {type: 'json'})) || emptyDay();
    list.push({day, d});
  }
  const sum = (sel) => { const out = {}; for (const {d} of list) for (const [k, n] of Object.entries(sel(d) || {})) out[k] = (out[k] || 0) + n; return out; };
  const live = Object.values(list.at(-1).d.v).filter(t => now - t < 5 * 60e3).length;
  const evUnique = name => list.reduce((a, {d}) => a + Object.keys(d.ev?.[name]?.v || {}).length, 0);
  const evCount = name => list.reduce((a, {d}) => a + (d.ev?.[name]?.n || 0), 0);
  const first = list[0].day;

  // orders recorded by the shop (one blob per paid Checkout Session)
  const orders = [];
  const {blobs} = await stores.payments.list({prefix: 'cs_'});
  for (const {key} of blobs) {
    const o = await stores.payments.get(key, {type: 'json'});
    if (!o?.paid) continue;
    const at = o.at ? today(new Date(o.at)) : null;
    if (at && at < first) continue;
    orders.push({id: key.slice(-8).toUpperCase(), day: at, total: o.total || 0, currency: (o.currency || 'eur').toUpperCase(), items: o.items || [], code: o.code || ''});
  }
  orders.sort((a, b) => String(b.day).localeCompare(String(a.day)));
  const toSEK = (minor, cur) => rates[cur] && rates.SEK ? Math.round(minor / 100 / rates[cur] * rates.SEK) : null;
  const revenueSEK = orders.reduce((a, o) => a + (toSEK(o.total, o.currency) || 0), 0);
  const byCurrency = {}; for (const o of orders) byCurrency[o.currency] = (byCurrency[o.currency] || 0) + o.total;
  const ordersPerDay = {}; for (const o of orders) if (o.day) ordersPerDay[o.day] = (ordersPerDay[o.day] || 0) + 1;

  const visitors = list.reduce((a, {d}) => a + Object.keys(d.v).length, 0);
  return {
    days: list.map(({day, d}) => ({day, visitors: Object.keys(d.v).length, pageviews: d.pv, orders: ordersPerDay[day] || 0})),
    totals: {visitors, pageviews: list.reduce((a, {d}) => a + d.pv, 0), live, orders: orders.length, revenueSEK, byCurrency,
      conversion: visitors ? orders.length / visitors : 0},
    pages: sum(d => d.pages), refs: sum(d => d.refs), countries: sum(d => d.countries), devices: sum(d => d.dev), utm: sum(d => d.utm),
    films: sum(d => d.films), items: sum(d => d.items), partners: sum(d => d.partners || {}),
    funnel: {shop: list.reduce((a, {d}) => a + Object.keys(d.sv || {}).length, 0), cart: evUnique('add_to_cart'), checkout: evUnique('checkout'), purchase: evUnique('purchase')},
    events: {quote: evCount('quote'), contact: evCount('contact'), film: evCount('film'), code: evCount('code'), subscribe: evCount('subscribe')},
    orders: orders.slice(0, 20),
  };
}
