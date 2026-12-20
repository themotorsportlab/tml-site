// Site content: stored in Netlify Blobs, edited from /admin, with public/content.json as the starting point.
import DEFAULT from '../../public/content.json' with {type: 'json'};
export {DEFAULT};

export const CURRENCIES = ['EUR', 'SEK', 'USD', 'GBP', 'NOK', 'DKK', 'CAD', 'AUD'];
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
  if (!Number.isInteger(v) || v < 1 || v > 1000000) throw Error(name + ': ange ett heltal 1–1 000 000');
  return v;
};

// Throws a readable error (shown in the admin) or returns a clean copy.
export function validate(input) {
  if (!input || typeof input !== 'object') throw Error('Ogiltigt innehåll');
  const s = input.settings || {};
  const settings = {
    email: str(s.email, 254, 'E-post'),
    youtube: url(s.youtube, 'YouTube-länk'),
    tiktok: url(s.tiktok, 'TikTok-länk'),
    heroText: str(s.heroText, 240, 'Text på startsidan'),
    studioText: str(s.studioText, 240, 'Text om studion'),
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
    if (o.kind !== 'quote') {
      out.prices = {};
      for (const c of CURRENCIES) out.prices[c] = amount(o.prices?.[c], out.name + ' pris ' + c);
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

  return {rev: Number.isInteger(input.rev) ? input.rev : 0, settings, currencies: CURRENCIES, rates, offers, films};
}

const KEY = 'site';
export async function load(store) {
  try {
    const saved = await store.get(KEY, {type: 'json'});
    if (saved) return saved;
  } catch (err) { console.error('content load', err?.message); }
  return DEFAULT;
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
