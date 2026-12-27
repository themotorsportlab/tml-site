// Bookings from /book.html: introduction calls in free slots, and requests for race dates.
// A slot is claimed with an "only if new" write, so two visitors can never get the same time.
import {randomBytes, timingSafeEqual} from 'node:crypto';
import {locked, failed} from './auth.mjs';
import {bookingMails} from './mailer.mjs';
import {today} from '../../public/assets/pricing.mjs';

const json = (status, data) => new Response(JSON.stringify(data), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const EMAIL = /^[^\s@<>",;]{1,64}@[^\s@<>",;]{1,190}\.[a-z]{2,}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):(00|30)$/, REF = /^B-\d{6}-[A-Z0-9]{5}$/;
const line = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
const text = (v, n) => String(v ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);
const DAY = 864e5, HALF = 30 * 60e3;
export const CALL_MIN = 20, SERVICES = ['Media', 'Commercial', 'Operations', 'Not sure yet'];

// Calls are closed until the owner has checked the hours in /admin and switched them on.
export const DEFAULT_CONFIG = {active: false, notice: 24, days: 28, meet: '', blocked: [],
  hours: {1: ['10:00', '15:00'], 2: ['10:00', '15:00'], 3: ['10:00', '15:00'], 4: ['10:00', '15:00'], 5: null, 6: null, 0: null}};

export const addDays = (date, n) => new Date(Date.parse(date + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
const realDate = d => DATE.test(d) && addDays(d, 0) === d;
// Stockholm wall-clock time to a UTC timestamp, correct on both sides of a clock change.
export function stockholm(date, time) {
  const want = Date.parse(`${date}T${time}:00Z`);
  const wall = t => Date.parse(new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Stockholm', dateStyle: 'short', timeStyle: 'medium'}).format(t).replace(' ', 'T') + 'Z');
  let t = want - (wall(want) - want);
  return t - (wall(t) - want);
}
export function cleanConfig(c = {}) {
  const hours = {};
  for (let d = 0; d < 7; d++) {
    const h = c.hours?.[d];
    if (!h) { hours[d] = null; continue; }
    if (!Array.isArray(h) || !TIME.test(h[0]) || !TIME.test(h[1]) || h[0] >= h[1]) throw Error('Kontrollera tiderna: sluttid måste vara efter starttid, i hel- eller halvtimmar.');
    hours[d] = [h[0], h[1]];
  }
  const meet = line(c.meet, 300);
  if (meet && !/^https:\/\/[^\s"<>]+$/.test(meet)) throw Error('Möteslänken måste börja med https://');
  const blocked = [...new Set((Array.isArray(c.blocked) ? c.blocked : []).map(String))];
  if (blocked.some(d => !realDate(d))) throw Error('Skriv spärrade dagar som ÅÅÅÅ-MM-DD.');
  const int = (v, lo, hi, def) => Number.isInteger(+v) && +v >= lo && +v <= hi ? +v : def;
  return {active: c.active === true, notice: int(c.notice, 2, 336, 24), days: int(c.days, 7, 90, 28), meet, blocked: blocked.sort().slice(-200), hours};
}
export const loadConfig = async store => ({...DEFAULT_CONFIG, ...(await store.get('config', {type: 'json'}) || {})});

// Every slot the owner offers, before booked ones are removed.
export function offered(cfg, now = Date.now()) {
  if (!cfg.active) return [];
  const out = [], first = today(new Date(now));
  for (let i = 0; i <= cfg.days; i++) {
    const date = addDays(first, i), h = cfg.hours[new Date(date + 'T12:00:00Z').getUTCDay()];
    if (!h || cfg.blocked.includes(date)) continue;
    const end = stockholm(date, h[1]);
    for (let t = stockholm(date, h[0]); t + HALF <= end; t += HALF) if (t >= now + cfg.notice * 3600e3) out.push(new Date(t).toISOString());
  }
  return out;
}
const slotKey = iso => 'slot-' + iso;
const keys = async (store, prefix) => (await store.list({prefix})).blobs.map(b => b.key);
const all = async (store, prefix) => (await Promise.all((await keys(store, prefix)).map(k => store.get(k, {type: 'json'})))).filter(Boolean);

async function availability(store, now) {
  const cfg = await loadConfig(store), taken = new Set(await keys(store, 'slot-'));
  return {active: cfg.active, minutes: CALL_MIN, slots: offered(cfg, now).filter(s => !taken.has(slotKey(s))), today: today(new Date(now)),
    busy: (await all(store, 'held-')).map(({from, to}) => ({from, to})).filter(r => r.to >= today(new Date(now)))};
}
const overlaps = (a, b) => a.from <= b.to && b.from <= a.to;

export async function booking(req, {env, stores, ip, transport, now = Date.now()}) {
  const store = stores.bookings, origin = new URL(req.url).origin;
  if (req.method === 'GET') return json(200, await availability(store, now));
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== origin) return json(403, {});
  let b;
  try { b = JSON.parse((await req.text()).slice(0, 8000)); } catch {}
  if (!b || typeof b !== 'object') return json(400, {error: 'The form could not be read.'});
  if (b.website) return json(200, {ok: true, ref: 'B-RECEIVED', mailed: false}); // honeypot
  if (await locked(stores.admin, ip, now, 'book', 8)) return json(429, {error: 'Too many bookings from this connection. Please email us instead.'});

  if (b.kind === 'cancel') {
    await failed(stores.admin, ip, now, 'book');
    const x = REF.test(b.ref) ? await store.get('bk-' + b.ref, {type: 'json'}) : null;
    const given = Buffer.from(String(b.token || '')), real = Buffer.from(x?.token || '-');
    if (!x || given.length !== real.length || !timingSafeEqual(given, real)) return json(404, {error: 'This booking could not be found.'});
    if (x.status !== 'cancelled') { await setStatus(store, x.ref, 'cancelled'); await bookingMails({...x, status: 'cancelled'}, 'cancelled', {env, transport, origin}); }
    return json(200, {ok: true});
  }

  const f = {kind: b.kind === 'race' ? 'race' : 'call', name: line(b.name, 100), email: line(b.email, 200), company: line(b.company, 120), service: SERVICES.includes(b.service) ? b.service : SERVICES[3], note: text(b.note, 1500)};
  if (!f.name) return json(400, {error: 'Enter your name.'});
  if (!EMAIL.test(f.email)) return json(400, {error: 'Enter a valid email address.'});
  const day = today(new Date(now));
  if (f.kind === 'race') {
    Object.assign(f, {from: String(b.from), to: String(b.to || b.from), event: line(b.event, 160), location: line(b.location, 160)});
    if (!realDate(f.from) || !realDate(f.to) || f.to < f.from || f.from <= day || f.to > addDays(f.from, 9) || f.from > addDays(day, 550)) return json(400, {error: 'Choose your dates in the calendar.'});
    if (!f.event) return json(400, {error: 'Enter the championship or event.'});
    if ((await all(store, 'held-')).some(h => overlaps(h, f))) return json(409, {error: 'We are already booked on one of those dates. Choose other dates or write to us.'});
  }
  await failed(stores.admin, ip, now, 'book');
  const at = new Date(now).toISOString();
  const x = {...f, ref: 'B-' + at.slice(2, 10).replace(/-/g, '') + '-' + randomBytes(4).toString('hex').slice(0, 5).toUpperCase(), token: randomBytes(18).toString('base64url'), at, status: f.kind === 'call' ? 'confirmed' : 'requested'};
  if (f.kind === 'call') {
    const cfg = await loadConfig(store);
    x.slot = String(b.slot); x.meet = cfg.meet;
    try { x.tz = new Intl.DateTimeFormat('en', {timeZone: String(b.tz)}).resolvedOptions().timeZone; } catch { x.tz = 'Europe/Stockholm'; }
    const claim = offered(cfg, now).includes(x.slot) && await store.setJSON(slotKey(x.slot), {ref: x.ref}, {onlyIfNew: true});
    if (!claim || claim.modified === false) return json(409, {error: 'That time has just been taken. Please choose another one.', taken: true});
  }
  try { await store.setJSON('bk-' + x.ref, x); }
  catch (err) { if (x.slot) await store.delete(slotKey(x.slot)); throw err; }
  return json(200, {ok: true, ref: x.ref, mailed: await bookingMails(x, x.status, {env, transport, origin})});
}

// Confirming a race request holds its dates; cancelling anything frees its time again.
export async function setStatus(store, ref, status) {
  const x = REF.test(String(ref)) && ['confirmed', 'cancelled'].includes(status) ? await store.get('bk-' + ref, {type: 'json'}) : null;
  if (!x || x.status === 'cancelled') return null;
  if (status === 'cancelled') await store.delete(x.kind === 'call' ? slotKey(x.slot) : 'held-' + ref);
  else if (x.kind === 'race') {
    if ((await all(store, 'held-')).some(h => h.ref !== ref && overlaps(h, x))) throw Error('Datumen krockar med en redan bekräftad bokning.');
    await store.setJSON('held-' + ref, {ref, from: x.from, to: x.to});
  }
  const y = {...x, status};
  await store.setJSON('bk-' + ref, y);
  return y;
}
export async function listBookings(store, now = Date.now()) {
  const when = x => x.slot?.slice(0, 10) || x.to, old = addDays(today(new Date(now)), -30);
  return (await all(store, 'bk-')).filter(x => when(x) >= old).map(({token, ...x}) => x).sort((a, b) => (a.slot || a.from).localeCompare(b.slot || b.from));
}
// Booking contact details are not needed after the date: removed a year later when the admin list is opened.
export async function prune(store, now = Date.now()) {
  const old = addDays(today(new Date(now)), -365);
  for (const x of await all(store, 'bk-')) if ((x.slot?.slice(0, 10) || x.to) < old) {
    await store.delete('bk-' + x.ref); await store.delete(x.slot ? slotKey(x.slot) : 'held-' + x.ref);
  }
}
