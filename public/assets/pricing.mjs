// Shared price rules: used by the shop in the browser AND by the payment server,
// so what customers see is exactly what Stripe charges.

// Today's date in Stockholm as YYYY-MM-DD (campaign dates are Swedish dates).
export function today(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit'}).format(now);
}
// A period with optional from/until (both inclusive) that is running on `day`.
export function running(p, day) {
  if (!p) return false;
  if (p.from && day < p.from) return false;
  if (p.until && day > p.until) return false;
  return true;
}
// Campaign that is live right now, or null.
export function liveCampaign(content, day = today()) {
  const c = content.campaign;
  return c && c.active && c.percent > 0 && running(c, day) ? c : null;
}
// Discount in percent for one service: the larger of its own sale and the site-wide campaign (they don't stack).
// Services marked fullPrice are left out of campaigns.
export function discountFor(offer, content, day = today()) {
  if (!offer || offer.kind === 'quote') return 0;
  const own = offer.sale && offer.sale.percent > 0 && running(offer.sale, day) ? offer.sale.percent : 0;
  const camp = offer.fullPrice ? 0 : liveCampaign(content, day)?.percent || 0;
  return Math.max(own, camp);
}
// Price in minor units (cents/öre) before and after discount.
export function priceFor(offer, currency, content, day = today()) {
  const base = offer?.prices?.[currency];
  if (typeof base !== 'number' || !(base > 0)) return null;
  const was = Math.round(base * 100);
  const pct = discountFor(offer, content, day);
  const now = pct ? Math.round(was * (100 - pct) / 100) : was;
  return {was, now, pct};
}
// Normalise what a customer types as a code.
export const normCode = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
// A discount code that can be used right now (uses: number of times already used).
export function codeValid(content, input, uses = 0, day = today()) {
  const code = normCode(input);
  const c = (content.codes || []).find(x => x.code === code);
  if (!c || !c.active || !running(c, day)) return null;
  if (c.maxUses && uses >= c.maxUses) return null;
  return c;
}
