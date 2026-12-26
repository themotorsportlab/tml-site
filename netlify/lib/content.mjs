// Site content: stored in Netlify Blobs, edited from /admin, with public/content.json as the starting point.
import DEFAULT from '../../public/content.json' with {type: 'json'};
import {withAdditions} from './additions.mjs';
export {DEFAULT};

export const CURRENCIES = ['EUR', 'SEK', 'USD', 'GBP', 'NOK', 'DKK', 'CAD', 'AUD'];
export const PAY_METHODS = ['visa', 'mastercard', 'amex', 'applepay', 'googlepay', 'klarna', 'paypal', 'link'];
const KINDS = ['pay', 'monthly', 'quote'];
const SLUG = /^[a-z0-9][a-z0-9-]{0,59}$/;
const YT = /^[A-Za-z0-9_-]{11}$/;
const IMAGE = /^\/(assets\/[a-z]+\.webp|media\/[a-z0-9]{24})$/;
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,}$/i;

const str = (v, max, name, {required = true} = {}) => {
  if (typeof v !== 'string') throw Error(name + ': text saknas');
  const s = v.trim();
  if (required && !s) throw Error(name + ' är tom');
  if (s.length > max) throw Error(name + ' är för lång (max ' + max + ')');
  return s;
};
const url = (v, name) => {
  const s = str(v, 300, name, {required: false});
  if (s && !/^https:\/\/[^\s<>"]+$/.test(s)) throw Error(name + ' måste börja med https://');
  return s;
};
const amount = (v, name) => {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0.5 || v > 1000000) throw Error(name + ': ange ett pris mellan 0,50 och 1 000 000');
  if (Math.abs(v * 100 - Math.round(v * 100)) > 1e-6) throw Error(name + ': max två decimaler');
  return Math.round(v * 100) / 100;
};
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const date = (v, name) => {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string' || !DATE.test(v) || isNaN(Date.parse(v))) throw Error(name + ': ogiltigt datum');
  return v;
};
const pct = (v, name) => {
  if (!Number.isInteger(v) || v < 1 || v > 90) throw Error(name + ': rabatt 1–90 %');
  return v;
};
const period = (p, name) => {
  const from = date(p?.from, name + ' startdatum'), until = date(p?.until, name + ' slutdatum');
  if (from && until && from > until) throw Error(name + ': slutdatum före startdatum');
  return {from, until};
};


// Lists edited in the admin "Innehåll" tab. Each field: [key, type, max, label, required]
export const LISTS = {
  partners: {max: 20, label: 'Partner', fields: [['name', 'text', 60, 'namn', true], ['url', 'url', 300, 'länk'], ['logo', 'image', 0, 'logga'], ['tagline', 'text', 80, 'kort text'], ['place', 'place', 0, 'placering'], ['from', 'date', 0, 'startdatum'], ['until', 'date', 0, 'slutdatum']]},
  cases: {max: 30, label: 'Case', fields: [['title', 'text', 80, 'rubrik', true], ['client', 'text', 60, 'kund'], ['service', 'text', 40, 'tjänst'], ['text', 'text', 500, 'beskrivning'], ['yt', 'yt', 0, 'YouTube'], ['short', 'bool'], ['before', 'image', 0, 'före-bild'], ['after', 'image', 0, 'efter-bild'], ['url', 'url', 300, 'länk']]},
  quotes: {max: 30, label: 'Omdöme', fields: [['quote', 'text', 320, 'citat', true], ['name', 'text', 60, 'namn', true], ['role', 'text', 60, 'roll/team'], ['logo', 'image', 0, 'logga'], ['url', 'url', 300, 'länk']]},
  events: {max: 100, label: 'Tävling', fields: [['date', 'date', 0, 'datum', true], ['end', 'date', 0, 'slutdatum'], ['series', 'text', 40, 'serie', true], ['track', 'text', 60, 'bana', true], ['note', 'text', 100, 'notering'], ['start', 'datetime', 0, 'starttid'], ['watch', 'text', 200, 'var man ser loppet']]},
  faq: {max: 40, label: 'Fråga', fields: [['q', 'text', 140, 'fråga', true], ['a', 'text', 900, 'svar', true]]},
};
function listOf(input, name) {
  const def = LISTS[name], arr = input[name] ?? [];
  if (!Array.isArray(arr) || arr.length > def.max) throw Error('Max ' + def.max + ' i ' + name);
  const seen = new Set();
  return arr.map((x, i) => {
    const n = def.label + ' ' + (i + 1);
    const id = String(x?.id || '');
    if (!SLUG.test(id) || seen.has(id)) throw Error(n + ': ogiltigt id');
    seen.add(id);
    const out = {id};
    for (const [k, type, max, label, required] of def.fields) {
      const v = x[k];
      if (type === 'text') out[k] = str(v ?? '', max, n + ' ' + label, {required: !!required});
      else if (type === 'url') out[k] = url(v ?? '', n + ' ' + label);
      else if (type === 'bool') out[k] = v === true;
      else if (type === 'date') { out[k] = date(v, n + ' ' + label); if (required && !out[k]) throw Error(n + ': ' + label + ' saknas'); }
      else if (type === 'image') { const im = str(v ?? '', 80, n + ' ' + label, {required: false}); if (im && !IMAGE.test(im)) throw Error(n + ': ogiltig ' + label); out[k] = im; }
      else if (type === 'yt') { const y = str(v ?? '', 11, n + ' ' + label, {required: false}); if (y && !YT.test(y)) throw Error(n + ': YouTube-länken känns inte igen'); out[k] = y; }
      else if (type === 'datetime') { const t = str(v ?? '', 20, n + ' ' + label, {required: false}); if (t && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/.test(t) || isNaN(Date.parse(t)))) throw Error(n + ': ogiltig ' + label); out[k] = t; }
      else if (type === 'place') out[k] = ['home', 'films', 'both'].includes(v) ? v : 'home';
    }
    if (out.until && out.from && out.from > out.until) throw Error(n + ': slutdatum före startdatum');
    if (out.end && out.date && out.end < out.date) throw Error(n + ': slutdatum före startdatum');
    return out;
  });
}

// Throws a readable error (shown in the admin) or returns a clean copy.
export function validate(input) {
  if (!input || typeof input !== 'object') throw Error('Ogiltigt innehåll');
  const s = input.settings || {};
  const settings = {
    email: str(s.email, 254, 'E-post'),
    youtube: url(s.youtube, 'YouTube-länk'),
    tiktok: url(s.tiktok, 'TikTok-länk'),
    instagram: url(s.instagram ?? '', 'Instagram-länk'),
    facebook: url(s.facebook ?? '', 'Facebook-länk'),
    heroText: str(s.heroText, 240, 'Text på startsidan'),
    studioText: str(s.studioText, 240, 'Text om studion'),
    payMethods: [...new Set(Array.isArray(s.payMethods) ? s.payMethods : [])].filter(m => PAY_METHODS.includes(m)),
    legalName: str(s.legalName ?? '', 100, 'Företagsnamn', {required: false}),
    orgNumber: str(s.orgNumber ?? '', 30, 'Organisationsnummer', {required: false}),
    vatNumber: str(s.vatNumber ?? '', 30, 'Momsregistreringsnummer', {required: false}),
    address: str(s.address ?? '', 200, 'Adress', {required: false}),
    phone: str(s.phone ?? '', 30, 'Telefon', {required: false}),
  };
  if (!EMAIL.test(settings.email)) throw Error('E-postadressen ser fel ut');

  const rates = {};
  for (const c of CURRENCIES) {
    const r = input.rates?.[c];
    if (typeof r !== 'number' || !(r > 0) || r > 100000) throw Error('Växelkurs för ' + c + ' saknas');
    rates[c] = r;
  }

  if (!Array.isArray(input.offers) || input.offers.length > 30) throw Error('Max 30 tjänster');
  const seen = new Set();
  const offers = input.offers.map((o, i) => {
    const n = 'Tjänst ' + (i + 1) + (o?.name ? ' (' + String(o.name).slice(0, 40) + ')' : '');
    if (!SLUG.test(o?.id || '') || seen.has(o.id)) throw Error(n + ': ogiltigt id');
    seen.add(o.id);
    if (!KINDS.includes(o.kind)) throw Error(n + ': ogiltig typ');
    const image = str(o.image, 80, n + ' bild');
    if (!IMAGE.test(image)) throw Error(n + ': ogiltig bild');
    const out = {id: o.id, name: str(o.name, 60, n + ' namn'), kind: o.kind, text: str(o.text, 400, n + ' beskrivning'), image};
    if (o.cats !== undefined) {
      if (!Array.isArray(o.cats) || o.cats.length > 5) throw Error(n + ': max 5 kategorier');
      out.cats = [...new Map(o.cats.map(c => str(c, 30, n + ' kategori')).map(c => [c.toLowerCase(), c])).values()];
    }
    if (o.kind !== 'quote') {
      out.prices = {};
      for (const c of CURRENCIES) out.prices[c] = amount(o.prices?.[c], out.name + ' pris ' + c);
      if (o.sale && o.sale.percent) out.sale = {percent: pct(o.sale.percent, out.name + ' rea'), ...period(o.sale, out.name + ' rea')};
      if (o.fullPrice === true) out.fullPrice = true; // not part of site-wide campaigns
    }
    return out;
  });

  if (!Array.isArray(input.films) || input.films.length > 500) throw Error('Max 500 filmer');
  const fseen = new Set();
  const films = input.films.map((f, i) => {
    const n = 'Film ' + (i + 1) + (f?.title ? ' (' + String(f.title).slice(0, 40) + ')' : '');
    if (!SLUG.test(f?.id || '') || fseen.has(f.id)) throw Error(n + ': ogiltigt id');
    fseen.add(f.id);
    const yt = str(f.yt ?? '', 11, n + ' YouTube', {required: false});
    if (yt && !YT.test(yt)) throw Error(n + ': YouTube-länken känns inte igen');
    const cover = str(f.cover ?? '', 80, n + ' omslag', {required: false});
    if (cover && !IMAGE.test(cover)) throw Error(n + ': ogiltigt omslag');
    const time = str(f.time ?? '', 8, n + ' längd', {required: false});
    if (time && !/^\d{1,2}(:\d{2}){1,2}$/.test(time)) throw Error(n + ': skriv längden som 0:45 eller 12:30');
    return {id: f.id, cat: str(f.cat, 30, n + ' kategori'), title: str(f.title, 120, n + ' titel'), yt, short: f.short === true, time, cover};
  });

  const cp = input.campaign || {};
  const campaign = {active: cp.active === true, name: str(cp.name ?? '', 40, 'Kampanjnamn', {required: false}), percent: cp.active ? pct(cp.percent, 'Kampanj') : (Number.isInteger(cp.percent) && cp.percent >= 1 && cp.percent <= 90 ? cp.percent : 10), ...period(cp, 'Kampanj')};

  if (!Array.isArray(input.codes ?? []) || (input.codes || []).length > 100) throw Error('Max 100 rabattkoder');
  const cseen = new Set();
  const codes = (input.codes || []).map((c, i) => {
    const n = 'Rabattkod ' + (i + 1);
    const code = String(c?.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9-]{3,24}$/.test(code)) throw Error(n + ': 3–24 tecken, bara A–Z, 0–9 och bindestreck');
    if (cseen.has(code)) throw Error(n + ': koden ' + code + ' finns redan');
    cseen.add(code);
    let maxUses = null;
    if (c.maxUses !== undefined && c.maxUses !== null && c.maxUses !== '') {
      if (!Number.isInteger(c.maxUses) || c.maxUses < 1 || c.maxUses > 100000) throw Error(code + ': max antal användningar ska vara ett heltal');
      maxUses = c.maxUses;
    }
    return {code, percent: pct(c.percent, code), active: c.active !== false, maxUses, ...period(c, code)};
  });

  const lists = Object.fromEntries(Object.keys(LISTS).map(k => [k, listOf(input, k)]));
  if (lists.events.length) lists.events.sort((a, b) => a.date.localeCompare(b.date));
  return {rev: Number.isInteger(input.rev) ? input.rev : 0, settings, currencies: CURRENCIES, rates, offers, films, campaign, codes, ...lists,
    added: (Array.isArray(input.added) ? input.added : []).filter(x => typeof x === 'string' && SLUG.test(x)).slice(0, 50)};
}

const KEY = 'site';
export async function load(store) {
  try {
    const saved = await store.get(KEY, {type: 'json'});
    if (saved) { for (const k of Object.keys(LISTS)) if (!(k in saved)) saved[k] = DEFAULT[k] || []; return withAdditions(saved); }
  } catch (err) { console.error('content load', err?.message); }
  return withAdditions(DEFAULT);
}
// Saves only if nobody else saved in between (rev check). Returns the stored content.
export async function save(store, input) {
  const clean = validate(input);
  const current = await load(store);
  if (clean.rev !== current.rev) { const e = Error('Innehållet har ändrats någon annanstans. Ladda om sidan och försök igen.'); e.status = 409; throw e; }
  clean.rev = current.rev + 1;
  clean.savedAt = new Date().toISOString();
  await store.setJSON(KEY, clean);
  return clean;
}
