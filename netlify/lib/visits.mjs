// Visitor statistics for /admin, without cookies and without anything stored on the visitor's device.
// One record per page view: day, time, country, page and seconds in view. No IP address is ever stored. Page views belonging to the same visitor are
// joined, within one day, by a keyed hash of IP address and browser. The key is random for each day and is deleted with the hash by tidy().
import {createHmac, randomBytes} from 'node:crypto';
import {json} from './deps.mjs';

export const PAGES = {'/': 'Startsidan', '/our-services': 'Our Services', '/our-approach': 'Our Approach', '/discretion': 'Discretion', '/private-enquiries': 'Private Enquiries', '/about': 'About', '/privacy-policy': 'Privacy Policy', '/terms': 'Terms', '/withdraw': 'Withdraw'};
export const PERIODS = [1, 7, 30, 365];
// Set in the browser that is signed in to /admin, so that the owner's own visits are left out. Never set for visitors.
export const OWN = 'tml_own=1; Path=/api/visit; HttpOnly; Secure; SameSite=Strict; Max-Age=31536000';

const PAUSE = 30 * 60e3, KEEP = 365, MAX_SECONDS = 3600, MAX_VIEWS = 150;
const ROBOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|scan|curl|wget|python|axios|node-fetch|facebookexternalhit/i;
const zone = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit'});
export const dayOf = ms => zone.format(ms);
const shift = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const whole = (v, max) => Number.isFinite(v) ? Math.min(max, Math.max(0, Math.round(v))) : 0;

async function keyFor(store, day) {
  const name = 'salt-' + day;
  if (!await store.get(name)) await store.setJSON(name, randomBytes(32).toString('hex'), {onlyIfNew: true});
  return store.get(name, {type: 'json'});
}

export async function visit(req, {stores, ip, country, preview = false, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== new URL(req.url).origin) return json(403, {});
  const done = () => new Response(null, {status: 204, headers: {'Cache-Control': 'no-store'}}), h = name => req.headers.get(name) || '', agent = h('user-agent');
  if (preview || !ip || !agent || ROBOT.test(agent) || h('dnt') === '1' || h('sec-gpc') === '1' || /(?:^|;\s*)tml_own=1/.test(h('cookie'))) return done();
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 400)); } catch { b = null; }
  const page = String(b?.page ?? '').replace(/\.html$/, '').replace(/(.)\/$/, '$1');
  if (!/^[a-f0-9]{12}$/.test(b?.id) || !Object.hasOwn(PAGES, page)) return done();
  const store = stores.visits, age = whole(b.age, 86400), t = now - age * 1000, seconds = whole(b.seconds, Math.min(MAX_SECONDS, age + 2)), day = dayOf(t);
  const who = createHmac('sha256', await keyFor(store, day)).update(ip + '\n' + agent).digest('hex').slice(0, 16);
  const mine = `v-${day}-${who}-`, old = await store.get(mine + b.id, {type: 'json'});
  if (old ? old.s >= seconds : (await store.list({prefix: mine})).blobs.length >= MAX_VIEWS) return done();
  await store.setJSON(mine + b.id, {t: old?.t ?? t, c: /^[A-Z]{2}$/.test(country) ? country : '', p: page, s: seconds});
  return done();
}

// Views of the days that are still open, by day.
async function openDays(store, wanted) {
  const {blobs} = await store.list({prefix: 'v-'}), days = {};
  for (const {key} of blobs) { const day = key.slice(2, 12); if (wanted(day)) (days[day] ??= []).push(key); }
  return days;
}
const read = (store, keys) => Promise.all(keys.map(async key => { const v = await store.get(key, {type: 'json'}); return v && {u: key.slice(13, 29), ...v}; })).then(a => a.filter(Boolean));

// Runs every night. Days before yesterday are closed: the hash is replaced by a running number and the key is deleted. Statistics are deleted after a year.
export async function tidy(store, now = Date.now()) {
  const yesterday = shift(dayOf(now), -1), days = await openDays(store, d => d < yesterday);
  for (const [day, keys] of Object.entries(days)) {
    if (!await store.get('day-' + day)) {
      const views = await read(store, keys), order = [...new Set(views.sort((a, b) => a.t - b.t).map(v => v.u))];
      await store.setJSON('day-' + day, views.map(v => ({...v, u: order.indexOf(v.u)})));
    }
    await Promise.all(keys.map(k => store.delete(k)));
  }
  const drop = async (prefix, before) => { const {blobs} = await store.list({prefix}); await Promise.all(blobs.filter(b => b.key.slice(prefix.length) < before).map(b => store.delete(b.key))); };
  await drop('salt-', yesterday);
  await drop('day-', shift(yesterday, 1 - KEEP));
}

const mean = (list, f) => list.length ? Math.round(list.reduce((n, x) => n + f(x), 0) / list.length) : 0;
const groups = (list, f) => { const m = new Map(); for (const x of list) { const k = f(x); m.has(k) ? m.get(k).push(x) : m.set(k, [x]); } return m; };
const distinct = list => new Set(list.map(v => v.who)).size;

export async function stats(store, period, now = Date.now()) {
  const days = PERIODS.includes(period) ? period : 30, today = dayOf(now), first = shift(today, 1 - days), inside = d => d >= first && d <= today;
  const closed = (await store.list({prefix: 'day-'})).blobs.map(b => b.key.slice(4)).filter(inside), open = await openDays(store, d => inside(d) && !closed.includes(d));
  const views = (await Promise.all([
    ...closed.map(async day => (await store.get('day-' + day, {type: 'json'}) || []).map(v => ({...v, day}))),
    ...Object.entries(open).map(async ([day, keys]) => (await read(store, keys)).map(v => ({...v, day}))),
  ])).flat().map(v => ({...v, who: v.day + '/' + v.u})).sort((a, b) => a.t - b.t);

  const visits = [];
  for (const own of groups(views, v => v.who).values()) {
    let last;
    for (const v of own) {
      if (!last || v.t - last.end > PAUSE) visits.push(last = {who: v.who, at: v.t, end: 0, country: v.c, seconds: 0, pages: []});
      last.end = Math.max(last.end, v.t + v.s * 1000); last.country ||= v.c; last.seconds += v.s; last.pages.push({page: PAGES[v.p] || v.p, seconds: v.s});
    }
  }
  const unit = days > 31 ? 7 : 10, slots = [...new Set(Array.from({length: days}, (_, i) => shift(first, i).slice(0, unit)))], perSlot = groups(views, v => v.day.slice(0, unit));
  return {
    period: days, visitors: distinct(views), visits: visits.length, seconds: mean(visits, v => v.seconds),
    chart: slots.map(at => ({at, visitors: distinct(perSlot.get(at) || [])})),
    countries: [...groups(visits, v => v.country)].map(([code, l]) => ({code, visitors: distinct(l), seconds: mean(l, v => v.seconds)})).sort((a, b) => b.visitors - a.visitors || b.seconds - a.seconds),
    pages: [...groups(views, v => v.p)].map(([p, l]) => ({page: PAGES[p] || p, views: l.length, seconds: mean(l, v => v.s)})).sort((a, b) => b.views - a.views || b.seconds - a.seconds),
    latest: visits.sort((a, b) => b.at - a.at).slice(0, 100).map(({at, country, seconds, pages}) => ({at, country, seconds, pages})),
  };
}
