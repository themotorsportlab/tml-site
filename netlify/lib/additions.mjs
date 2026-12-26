// Services and FAQ added by a deploy. The site's content lives in Netlify Blobs (edited in /admin), so new
// entries in public/content.json never reach the live site. Each batch below is merged in once:
// its id is stored in content.added, so anything the owner edits or removes in /admin stays that way.
const pay = (id, name, text, image, after, prices) => ({after, offer: {id, name, kind: 'pay', text, image, fullPrice: true, prices}});
const cur = (EUR, SEK, USD, GBP, NOK, DKK, CAD, AUD) => ({EUR, SEK, USD, GBP, NOK, DKK, CAD, AUD});
const P19 = cur(18, 199, 19, 15, 190, 135, 27, 29), P39 = cur(37, 399, 39, 30, 390, 275, 56, 60), P49 = cur(46, 499, 49, 38, 490, 345, 70, 76);
const P59 = cur(55, 599, 59, 46, 590, 415, 84, 91), P169 = cur(159, 1749, 169, 130, 1690, 1190, 240, 260);

// Shop categories. A service can be in several; only services without a category get these.
const CATS = {
  'race-edits': ['Video'], 'sim-highlight': ['Sim racing', 'Video'], 'karting-clip': ['Karting', 'Video'], 'clip-pack': ['Sim racing', 'Karting', 'Video'],
  'sponsor-decks': ['Sponsors'], 'driver-pack': ['Graphics', 'Sponsors'], 'hero-card': ['Karting', 'Graphics'], 'social-media': ['Video'],
  'weekend-graphics': ['Karting', 'Graphics'], 'onboard-lap': ['Video'], 'sponsor-reports': ['Sponsors'], cutdowns: ['Video'], thumbnails: ['Graphics'],
  'sim-livery': ['Sim racing', 'Graphics'], 'racing-logo': ['Sim racing', 'Graphics'], 'deck-icons': ['Sim racing', 'Graphics'],
};

export const BATCHES = [{
  id: '2026-12-sim-karting',
  cats: CATS,
  offers: [
    pay('sim-highlight', 'Sim racing highlight', 'One 15–30 second vertical clip cut from your iRacing, Assetto Corsa or other sim footage. Includes captions, your name and number, and one revision. First cut within three working days of agreeing the brief.', '/assets/night.webp', 'race-edits', P49),
    pay('sim-livery', 'iRacing livery', 'One original livery for one iRacing car, in your colours with your number and sponsors. Includes one revision and a file ready to load in the sim. Delivery date agreed with your brief. Racing in another sim? Ask us first.', '/assets/grid.webp', 'sim-highlight', P49),
    pay('karting-clip', 'Karting clip', 'One 15–30 second vertical clip from your onboard or trackside video, made for Reels, TikTok and Shorts. Includes captions, driver name and one revision. First cut within three working days of agreeing the brief.', '/assets/day.webp', 'sim-livery', P59),
    pay('clip-pack', 'Four-clip pack', 'Four 15–30 second vertical clips from your racing, karting or sim footage. Send it all at once or race by race within 60 days. One revision per clip. One payment, no subscription.', '/assets/dunne.webp', 'karting-clip', P169),
    pay('hero-card', 'Digital hero card', 'A driver card with your photo, number, series, results and sponsor logos. You get a print-ready PDF and an image for social media. Includes one revision. Digital files only, nothing is shipped.', '/assets/dunne.webp', 'driver-pack', P39),
    pay('racing-logo', 'Driver or team logo', 'One original logo for your driver name, number or team, for liveries, helmets, video and social media. Includes two concepts, one revision, and PNG and PDF files. Delivery date agreed with your brief.', '/assets/grid.webp', 'hero-card', P39),
    pay('deck-icons', 'Stream Deck icons', 'Up to 15 matching icons for your sim rig, such as pit limiter, fuel, tyres and radio, in your team colours. Includes one revision. Delivered as PNG files. Delivery date agreed with your brief.', '/assets/night.webp', 'racing-logo', P19),
  ],
  faq: [
    {id: 'sim-footage', q: 'I race in a sim. What do I send you?', a: 'A replay or gameplay recording as a video file, the moments you want included, and your driver name, number and colours. A link from Google Drive, Dropbox or WeTransfer works well.'},
    {id: 'young-drivers', q: 'Can I order for a young driver?', a: 'Yes. For drivers under 18, a parent or guardian needs to place the order and approve the material and the finished files.'},
  ],
}];

// The owner may have added the same service by hand in /admin, under another id.
const same = (a, b) => a.id === b.id || a.name.trim().toLowerCase() === b.name.toLowerCase();
const MAX = {offers: 30, faq: 40};
// Returns the content with any batches it has not received yet. Existing entries only gain a category if they have none.
export function withAdditions(content, batches = BATCHES) {
  const added = Array.isArray(content.added) ? content.added : [];
  const todo = batches.filter(b => !added.includes(b.id));
  if (!todo.length) return content;
  const offers = [...content.offers], faq = [...(content.faq || [])];
  for (const b of todo) {
    for (const {offer, after} of b.offers || []) {
      if (offers.length >= MAX.offers || offers.some(o => same(o, offer))) continue;
      const i = offers.findIndex(o => o.id === after);
      offers.splice(i < 0 ? offers.length : i + 1, 0, structuredClone(offer));
    }
    if (b.cats) offers.forEach((o, i) => {
      const cats = b.cats[o.id] || b.cats[(b.offers || []).find(x => same(o, x.offer))?.offer.id];
      if (!o.cats && cats) offers[i] = {...o, cats: [...cats]};
    });
    for (const f of b.faq || []) if (faq.length < MAX.faq && !faq.some(x => x.id === f.id)) faq.push({...f});
  }
  return {...content, offers, faq, added: [...added, ...todo.map(b => b.id)]};
}
