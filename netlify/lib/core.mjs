// Shared checkout logic. The handlers take their dependencies (stripe, store, env)
// as arguments so they can be tested offline with fakes.
import {CURRENCIES, DEFAULT, load} from './content.mjs';
import {priceFor, codeValid, normCode, today} from '../../public/assets/pricing.mjs';
import {locked, failed} from './auth.mjs';
import {withdrawMails} from './mailer.mjs';
import {sendOrderMails} from './mailer.mjs';

const NO_DECIMALS = new Set(); // all supported currencies use 2 decimals

export function mode(env) {
  const m = env.STRIPE_MODE || 'test';
  if (!['test', 'live'].includes(m)) throw Error('STRIPE_MODE must be test or live');
  const sk = (env.STRIPE_SECRET_KEY || '').trim(), pk = (env.STRIPE_PUBLISHABLE_KEY || '').trim();
  if (!new RegExp('^(sk|rk)_' + m + '_').test(sk)) throw Error('Secret key does not match STRIPE_MODE');
  if (!pk.startsWith('pk_' + m + '_')) throw Error('Publishable key does not match STRIPE_MODE');
  return m;
}

export function tax(env) {
  const t = env.TAX_MODE || 'none';
  if (!['automatic', 'none'].includes(t)) throw Error('TAX_MODE must be automatic or none');
  return {enabled: t === 'automatic'};
}

export function currencyOf(code) {
  const c = String(code || '').toUpperCase();
  if (!CURRENCIES.includes(c)) throw Error('Unsupported currency');
  return c;
}

// Builds Stripe line items from the stored (server-side) content only.
export function lineItems(cart, code, content = DEFAULT, day = today()) {
  const c = currencyOf(code);
  if (!cart || typeof cart !== 'object' || Array.isArray(cart) || !Object.keys(cart).length || Object.keys(cart).length > 30) throw Error('Empty cart');
  return Object.entries(cart).map(([id, quantity]) => {
    const offer = content.offers.find(o => o.id === id);
    if (!offer || offer.kind !== 'pay' || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) throw Error('Quote required');
    const p = priceFor(offer, c, content, day);
    if (!p || p.now < 50) throw Error('Unconfigured price');
    return {
      quantity,
      price_data: {
        currency: c.toLowerCase(),
        unit_amount: p.now,
        tax_behavior: 'inclusive',
        product_data: {name: offer.name + (p.pct ? ' (−' + p.pct + '%)' : ''), metadata: {tml_item: offer.id}},
      },
    };
  });
}

const usesKey = code => 'code-uses-' + code;
export async function codeUses(store, code) { return (await store.get(usesKey(code), {type: 'json'}))?.n || 0; }

// Stripe coupon matching a code's percentage (created once, reused afterwards).
async function couponFor(stripe, c) {
  const id = 'tml_' + c.code + '_' + c.percent;
  try { await stripe.coupons.create({id, percent_off: c.percent, duration: 'once', name: c.code + ' −' + c.percent + '%'}); }
  catch (err) { if (err?.code !== 'resource_already_exists') throw err; }
  return id;
}

const json = (status, data) => new Response(JSON.stringify(data), {
  status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'},
});
const NONCE = /^[a-f0-9-]{36}$/;
const SESSION = /^cs_(test|live)_[A-Za-z0-9]+$/;

export async function pay(req, {stripe, env, content, store}) {
  if (req.method !== 'POST') return json(405, {});
  const origin = new URL(req.url).origin;
  if (req.headers.get('origin') !== origin || !req.headers.get('content-type')?.startsWith('application/json')) return json(403, {});
  const raw = await req.text();
  if (raw.length > 8192) return json(413, {});
  let body;
  try { body = JSON.parse(raw); } catch { return json(400, {}); }
  const {cart, nonce, currency, code, consent} = body || {};
  if (!NONCE.test(nonce || '')) return json(400, {});
  // The customer must accept the terms and ask us to start the service during the withdrawal period.
  if (consent !== true) return json(400, {error: 'consent'});
  const data = await content();
  let line_items;
  try { line_items = lineItems(cart, currency, data); } catch { return json(400, {error: 'quote'}); }
  let discount = null;
  if (code) {
    discount = codeValid(data, code, await codeUses(store, normCode(code)));
    if (!discount) return json(400, {error: 'code'});
  }
  let live;
  try { live = mode(env) === 'live'; } catch (err) { console.error('config', err.message); return json(502, {error: 'stripe', detail: 'keys: ' + err.message}); }
  let session;
  try {
    session = await stripe.checkout.sessions.create({
      ui_mode: 'embedded_page', mode: 'payment',
      // Studio work is a human-made professional service, which Stripe Managed Payments
      // (merchant of record) does not support, so these sessions use ordinary Stripe Payments.
      managed_payments: {enabled: false},
      line_items,
      // Only send automatic_tax when turned on: accounts with Stripe Managed Payments
      // handle tax themselves and reject automatic_tax[enabled]=false.
      ...(tax(env).enabled ? {automatic_tax: {enabled: true}} : {}),
      billing_address_collection: 'auto',
      ...(discount ? {discounts: [{coupon: await couponFor(stripe, discount)}]} : {}),
      custom_text: {submit: {message: 'By paying you accept our Terms and Refund policy (themotorsportlab.com/terms) and ask us to start right away. Your 14-day right of withdrawal ends once the service is fully delivered.'}},
      metadata: {tml: nonce, consent: 'terms+start-now ' + new Date().toISOString().slice(0, 16), ...(discount ? {code: discount.code} : {})},
      return_url: origin + '/shop.html?return=1&session_id={CHECKOUT_SESSION_ID}',
    }, {idempotencyKey: 'tml-' + nonce});
  } catch (err) {
    // Same nonce reused with a different cart/currency: the browser starts a new attempt.
    if (err?.type === 'StripeIdempotencyError') return json(409, {retry: true});
    // Short, non-secret reason so problems can be diagnosed from the shop.
    console.error('stripe', err?.type, err?.code, err?.param, err?.message);
    return json(502, {error: 'stripe', detail: ([err?.code, err?.param].filter(Boolean).join(' / ') + ' ' + String(err?.message || '').replace(/(sk|rk|pk)_(test|live)_\w+/g, '[key]').slice(0, 220)).trim() || 'unknown'});
  }
  if (session.status !== 'open' || session.livemode !== live) return json(409, {retry: true});
  return json(200, {secret: session.client_secret, pk: env.STRIPE_PUBLISHABLE_KEY.trim()});
}

// A payment only counts as paid once Stripe's signed webhook has been stored.
export async function webhook(req, {stripe, store, env, transport}) {
  if (req.method !== 'POST') return json(405, {});
  const raw = await req.text();
  let evt;
  try { evt = stripe.webhooks.constructEvent(raw, req.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET); }
  catch { return json(400, {}); }
  const s = evt.data.object;
  const live = mode(env) === 'live';
  if (evt.livemode === live
      && ['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(evt.type)
      && s.payment_status === 'paid' && s.metadata?.tml) {
    await recordPaid(store, s, {stripe, env, transport});
  }
  return json(200, {received: true});
}

// Records a paid session once (and counts its discount code). Shared by the webhook and the status check.
async function recordPaid(store, s, deps = {}) {
  if (await store.get(s.id, {type: 'json'})) return;
  let items = [];
  try { if (deps.stripe) items = (await deps.stripe.checkout.sessions.listLineItems(s.id, {limit: 50})).data; } catch (err) { console.error('line items', err?.message); }
  await store.setJSON(s.id, {paid: true, at: Date.now(), currency: s.currency, total: s.amount_total, code: s.metadata?.code || '',
    items: items.map(i => ({name: String(i.description || '').replace(/\s*\(−\d+%\)$/, ''), qty: i.quantity}))});
  if (s.metadata?.code) await store.setJSON(usesKey(s.metadata.code), {n: (await codeUses(store, s.metadata.code)) + 1});
  // first time this order is seen as paid: confirmation to the customer + note to the studio
  if (deps.stripe && deps.env) await sendOrderMails(s, {...deps, items});
}

// Is this checkout paid? Answered from our own record, or else by asking Stripe directly
// with the secret key (so no webhook is needed; a webhook still works if configured).
export async function status(req, {store, stripe, env, transport}) {
  const id = new URL(req.url).searchParams.get('session_id') || '';
  if (!SESSION.test(id)) return json(400, {});
  if ((await store.get(id, {type: 'json'}))?.paid === true) return json(200, {paid: true});
  if (!stripe) return json(200, {paid: false});
  let s;
  try { s = await stripe.checkout.sessions.retrieve(id); } catch { return json(200, {paid: false}); }
  const live = mode(env) === 'live';
  if (s.livemode === live && s.payment_status === 'paid' && s.metadata?.tml) { await recordPaid(store, s, {stripe, env, transport}); return json(200, {paid: true}); }
  return json(200, {paid: false});
}

export function config(env) {
  return json(200, {mode: mode(env)});
}

// Lets the cart check a code before checkout. Throttled per IP to stop guessing.
export async function checkCode(req, {content, store, stores, ip}) {
  if (req.method !== 'POST') return json(405, {});
  if (req.headers.get('origin') !== new URL(req.url).origin) return json(403, {});
  if (await locked(stores.admin, ip, Date.now(), 'code', 12)) return json(429, {error: 'Too many attempts. Try again later.'});
  let body = {};
  try { body = JSON.parse((await req.text()).slice(0, 500)); } catch {}
  const data = await content();
  const c = codeValid(data, body.code, await codeUses(store, normCode(body.code)));
  if (!c) { await failed(stores.admin, ip, Date.now(), 'code'); return json(404, {error: 'This code is not valid.'}); }
  return json(200, {code: c.code, percent: c.percent});
}

// ---- Withdrawal function (ångerfunktion, lag 2005:59 2 kap. 10 a §) ----
const EMAIL = /^[^\s@<>]{1,64}@[^\s@<>]{1,190}\.[a-z]{2,}$/i;
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
export async function withdraw(req, {env, stores, ip, transport, now = Date.now()}) {
  if (req.method !== 'POST') return json(405, {});
  const origin = new URL(req.url).origin;
  if (req.headers.get('origin') !== origin) return json(403, {});
  if (await locked(stores.admin, ip, now, 'wd', 6)) return json(429, {error: 'Too many requests. Please email us instead.'});
  let b = {};
  try { b = JSON.parse((await req.text()).slice(0, 4000)); } catch { return json(400, {error: 'Invalid form.'}); }
  const f = {name: clean(b.name, 100), email: clean(b.email, 200), order: clean(b.order, 30).toUpperCase(), date: clean(b.date, 10),
    what: clean(b.what, 200), msg: String(b.msg ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, 1000)};
  if (!f.name) return json(400, {error: 'Please enter your name.'});
  if (!EMAIL.test(f.email)) return json(400, {error: 'Please enter a valid email address.'});
  if (f.date && !/^\d{4}-\d{2}-\d{2}$/.test(f.date)) f.date = '';
  await failed(stores.admin, ip, now, 'wd');
  const at = new Date(now).toISOString();
  const ref = 'W-' + at.slice(0, 10).replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  await stores.payments.setJSON('withdraw-' + at + '-' + ref, {...f, ref, at});
  const mailed = await withdrawMails(f, ref, at, env, transport);
  return json(200, {ok: true, ref, at, mailed});
}
