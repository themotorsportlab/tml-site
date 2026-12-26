// Services and FAQ added by a deploy. The site's content lives in Netlify Blobs (edited in /admin), so new
// entries in public/content.json never reach the live site. Each batch below is merged in once:
// its id is stored in content.added, so anything the owner edits or removes in /admin stays that way.
const pay = (id, name, text, image, after, prices) => ({after, offer: {id, name, kind: 'pay', text, image, fullPrice: true, prices}});
const quote = (id, name, text, image) => ({offer: {id, name, kind: 'quote', text, image}});
const CLIP = {EUR: 72, SEK: 810, USD: 78, GBP: 60, NOK: 770, DKK: 540, CAD: 111, AUD: 120};

export const BATCHES = [{
  id: '2026-12-sim-karting',
  offers: [
    pay('sim-highlight', 'Sim racing highlight', 'One 15–30 second vertical clip cut from your iRacing, Assetto Corsa or other sim footage. Includes captions, your name and number, and one revision. First cut within three working days of agreeing the brief.', '/assets/night.webp', 'race-edits', CLIP),
    pay('karting-clip', 'Karting clip', 'One 15–30 second vertical clip from your onboard or trackside video, made for Reels, TikTok and Shorts. Includes captions, driver name and one revision. First cut within three working days of agreeing the brief.', '/assets/day.webp', 'sim-highlight', CLIP),
    pay('clip-pack', 'Four-clip pack', 'Four 15–30 second vertical clips from your racing, karting or sim footage. Send it all at once or race by race within 60 days. One revision per clip. One payment, no subscription.', '/assets/dunne.webp', 'karting-clip', {EUR: 229, SEK: 2590, USD: 249, GBP: 192, NOK: 2450, DKK: 1720, CAD: 355, AUD: 385}),
    pay('hero-card', 'Digital hero card', 'A driver card with your photo, number, series, results and sponsor logos. You get a print-ready PDF and an image for social media. Includes one revision. Digital files only, nothing is shipped.', '/assets/dunne.webp', 'driver-pack', {EUR: 55, SEK: 610, USD: 59, GBP: 45, NOK: 580, DKK: 410, CAD: 84, AUD: 90}),
    quote('sim-livery', 'Sim racing livery', 'An original livery for your iRacing car or another sim, in your colours with your number and sponsors. Tell us the sim and car, and we’ll confirm the file format in your quote.', '/assets/night.webp'),
    quote('racing-logo', 'Driver or team logo', 'An original logo for your driver name, number or team, delivered as digital files for liveries, helmets, video and social media.', '/assets/grid.webp'),
    quote('deck-icons', 'Stream Deck icons', 'A matching icon set for your sim rig, such as pit limiter, fuel, tyres and radio, made in your team colours. Tell us your sim and how many buttons you need.', '/assets/day.webp'),
  ],
  faq: [
    {id: 'sim-footage', q: 'I race in a sim. What do I send you?', a: 'A replay or gameplay recording as a video file, the moments you want included, and your driver name, number and colours. A link from Google Drive, Dropbox or WeTransfer works well.'},
    {id: 'young-drivers', q: 'Can I order for a young driver?', a: 'Yes. For drivers under 18, a parent or guardian needs to place the order and approve the material and the finished files.'},
  ],
}];

const MAX = {offers: 30, faq: 40};
// Returns the content with any batches it has not received yet. Never changes existing entries.
export function withAdditions(content, batches = BATCHES) {
  const added = Array.isArray(content.added) ? content.added : [];
  const todo = batches.filter(b => !added.includes(b.id));
  if (!todo.length) return content;
  const offers = [...content.offers], faq = [...(content.faq || [])];
  for (const b of todo) {
    for (const {offer, after} of b.offers || []) {
      if (offers.length >= MAX.offers || offers.some(o => o.id === offer.id)) continue;
      const i = offers.findIndex(o => o.id === after);
      offers.splice(i < 0 ? offers.length : i + 1, 0, structuredClone(offer));
    }
    for (const f of b.faq || []) if (faq.length < MAX.faq && !faq.some(x => x.id === f.id)) faq.push({...f});
  }
  return {...content, offers, faq, added: [...added, ...todo.map(b => b.id)]};
}
