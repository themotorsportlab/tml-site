// Builds the static pages in public/ from site/data.mjs and site/content/. Run `npm run build` after a change and commit the result.
import {readFileSync, writeFileSync} from 'node:fs';
import {DIVISIONS, STATUS, FORM_SERVICES, BUDGETS, CREDITS} from './data.mjs';

const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const part = f => read('site/content/' + f).trim();
const SITE = 'https://themotorsportlab.com';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const icons = JSON.parse(read('site/content/icons.json'));
const arr = '<span class="arr" aria-hidden="true">→</span>';
const btn = (href, text, cls = 'primary') => `<a class="btn ${cls}" href="${href}">${text} ${arr}</a>`;
const go = (href, text) => `<a class="go" href="${href}">${text} ${arr}</a>`;
const ask = s => '/contact.html?service=' + encodeURIComponent(s);
const shot = (n, alt = '', {eager} = {}) => `<img src="/assets/img/${n}-2000.webp" srcset="/assets/img/${n}-960.webp 960w, /assets/img/${n}-2000.webp 2000w" sizes="100vw" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

const NAV = [['/', 'Home'], ...DIVISIONS.map(d => [`/${d.id}.html`, d.name]), ['/shop.html', 'Packages'], ['/work.html', 'Our Work'], ['/insights.html', 'Motorsport Insights'], ['/about.html', 'About'], ['/contact.html', 'Contact']];
const NETS = {youtube: ['YouTube', 'https://www.youtube.com/@themotorsportlab-tv'], instagram: ['Instagram', 'https://www.instagram.com/themotorsportlab.tv'], tiktok: ['TikTok', 'https://www.tiktok.com/@themotorsportlab'], facebook: ['Facebook', 'https://www.facebook.com/share/1GpopE6ki3/']};
const social = Object.entries(NETS).map(([k, [n, u]]) => `<a data-set="${k}" href="${u}" target="_blank" rel="noopener">${icons[k]}<span>${n}</span></a>`).join('');

const ORG = {'@context': 'https://schema.org', '@type': 'Organization', name: 'The Motorsport Lab', alternateName: 'TML', url: SITE + '/', logo: SITE + '/assets/tml-logo.png', email: 'info@themotorsportlab.com',
  description: 'Independent motorsport company combining media production, commercial development and operational support.', address: {'@type': 'PostalAddress', addressCountry: 'SE'}, areaServed: ['Europe', 'North America', 'Middle East'],
  department: DIVISIONS.map(d => ({'@type': 'Organization', name: 'The Motorsport Lab ' + d.name, url: `${SITE}/${d.id}.html`, description: d.lead})), sameAs: Object.values(NETS).map(n => n[1])};
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const PLAYER = '<div class="player" role="dialog" aria-modal="true" aria-label="Film player"><div class="pbar"><span class="label">Now playing</span><button class="share">Copy link</button><a class="yt" target="_blank" rel="noopener">YouTube ↗</a><button class="x" aria-label="Close film">×</button></div><div class="frame"></div><h3></h3></div>';
// The mark: three timing sectors set as an M. A division lights its own sector.
const BARS = [[0, 32], [14, 20], [28, 32]];
const mark = (hot = 1, cls = 'mark') => `<svg class="${cls}" viewBox="0 0 37 32" aria-hidden="true">${BARS.map(([x, h], i) => `<rect class="${i === hot ? 'p' : 'm'}" x="${x}" width="9" height="${h}"/>`).join('')}</svg>`;
const LOGO = mark() + '<span class="nm">The Motorsport Lab</span>';
const ICON = `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%230e0f12'/%3E%3Cpath d='M12 14h11v36H12zM41 14h11v36H41z' fill='%23f4f5f2'/%3E%3Cpath d='M26.500 14h11v22h-11z' fill='%239a5cff'/%3E%3C/svg%3E">`;

const FOOT = `<footer><div class="wrap">
<div class="ftop">
<div><a href="/" class="flogo" aria-label="The Motorsport Lab home">${LOGO}</a><p>The Motorsport Lab is an independent motorsport company based in Sweden, working internationally.</p><a class="fmail" data-set="email" href="mailto:info@themotorsportlab.com">info@themotorsportlab.com</a></div>
<div><h2>Divisions</h2>${DIVISIONS.map(d => `<a href="/${d.id}.html">${d.name}</a>`).join('')}</div>
<div><h2>Company</h2><a href="/work.html">Our Work</a><a href="/insights.html">Motorsport Insights</a><a href="/about.html">About</a><a href="/contact.html">Contact</a></div>
<div><h2>Buy and book</h2><a href="/book.html">Book a time</a><a href="/shop.html">Fixed-price packages</a><a href="/shop.html#cart">Your cart</a><a href="/refunds.html">Refunds &amp; withdrawal</a><a href="/withdraw.html">Withdraw from a purchase</a></div>
<div><h2>Follow</h2>${social}</div>
</div>
<div class="news" id="news"><div><h2 class="display" style="font-size:clamp(26px,2.8vw,42px)">Insights by email</h2><p>A short email when we publish a new film or offer. Unsubscribe any time.</p></div>
<form class="newsform"><input type="email" name="email" required maxlength="254" placeholder="Your email" aria-label="Your email" autocomplete="email"><input type="text" name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true"><button class="btn ghost">Subscribe ${arr}</button><p class="newsmsg" role="status"></p><p class="newsfine">We’ll email you a link to confirm. See our <a href="/privacy.html">privacy policy</a>.</p></form></div>
<p class="fdis">The Motorsport Lab is independent. Cars, teams, series and logos in photographs and films are shown in an editorial context and do not indicate a partnership, endorsement or client relationship.</p>
<div class="fbase"><span>© <span class="yr">2026</span> <span data-set="legalName">The Motorsport Lab</span><span data-set="orgLine"></span></span><span class="legal"><a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><button data-credits>Image credits</button></span></div>
</div></footer>
<dialog class="sheet" id="credits" aria-label="Image credits"><button class="x" aria-label="Close credits">×</button><h2 style="font-size:22px">Photography and film credits</h2>
<p>Photographs come from Wikimedia Commons and are used under the licence stated for each image. They are cropped and colour-adjusted for this site, and the adapted versions keep the same licence.</p>
${CREDITS.map(([t, a, u, [l, lu]]) => `<p><a href="${u}">${t}</a> by ${a}, <a href="${lu}">${l}</a></p>`).join('\n')}
<p>Films are hosted on YouTube. Typeface: Archivo (<a href="/assets/archivo-license.txt">OFL</a>).</p></dialog>`;

function page({file, title, desc, main, cls, cart = false, player = false, scripts = [], jsonld = [], img = '/assets/img/og.jpg', url, meta, noindex, light}) {
  const path = url ?? (file === 'index.html' ? '/' : '/' + file), full = file === 'index.html' ? title : `${title} | The Motorsport Lab`;
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><script>document.documentElement.classList.add('js')</script>
<title>${esc(full)}</title><meta name="description" content="${esc(desc)}"><meta name="theme-color" content="${light ? '#f4f5f2' : '#0e0f12'}">
${meta ?? `${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${SITE}${path}">`}<meta property="og:type" content="website"><meta property="og:site_name" content="The Motorsport Lab"><meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}${img}"><meta name="twitter:card" content="summary_large_image">`}${jsonld.map(ld).join('')}
${ICON}
<link rel="preload" href="/assets/fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css"><link rel="stylesheet" href="/assets/pages.css">
</head><body class="p-${cls}${light ? ' light' : ''}" id="top">
<!-- Generated by site/build.mjs. Edit site/, not this file. -->
<a class="skiplink" href="#main">Skip to content</a>
<div class="notice">Test mode · no real payments</div>
<header class="top"><div class="wrap bar">
<a class="brand" href="/" aria-label="The Motorsport Lab home">${LOGO}</a>
<nav class="links" id="nav" aria-label="Main">${NAV.map(([h, t]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ''}${t === 'Home' ? ' class="navhome"' : ''}>${t}</a>`).join('')}</nav>
<a class="btn primary bookbtn" href="/book.html"${path === '/book.html' ? ' aria-current="page"' : ''}>Book<span> a time</span></a>
<button class="cartbtn" aria-label="Open cart"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M3 4h2.5l2.2 11h11l2-8H6.3"/><circle cx="9.5" cy="19.5" r="1.2"/><circle cx="17.5" cy="19.5" r="1.2"/></svg><span class="t">Cart</span><span class="n">0</span></button>
<button class="menubtn" aria-controls="nav" aria-expanded="false" aria-label="Menu"><span></span><span></span></button>
</div></header>
<main id="main">
${main.trim()}
</main>
${player ? PLAYER + '\n' : ''}${cart ? part('cart.html') + '\n' : ''}${FOOT}
${['site', 'sections', ...scripts].map(s => `<script src="/assets/${s}.js"></script>`).join('')}
</body></html>
`;
  writeFileSync(new URL('public/' + file, root), html);
}

const enquiry = (h = 'Let’s build what’s next in motorsport.', service = '') => `<section class="enq" id="enquiry"><div class="wrap">
<h2 class="display">${h}</h2>
<div class="two">
<div><h3>Want to talk first?</h3><p>Choose a time for a 20-minute introduction call. It costs nothing and you do not need a finished brief.</p>${btn('/book.html' + (service ? '?service=' + encodeURIComponent(service.split(' ')[0].replace('Operational', 'Operations')) : ''), 'Book a call', 'dark')}</div>
<div><h3>Have a project in mind?</h3><p>Tell us about the race, the season or the campaign. We reply by email with questions, scope and a next step.</p>${btn(service ? ask(service) : '/contact.html', 'Discuss a Project', 'outline')}</div>
<div><h3>Looking for a longer collaboration?</h3><p>For teams, brands and organisations that want media, commercial and operational work planned together.</p>${btn(ask('Integrated Partnership'), 'Become a Partner', 'outline')}</div>
</div></div></section>`;
const mk = n => mark(DIVISIONS.findIndex(d => d.name === n), 'dm') + n;
const [M, K, OP] = DIVISIONS;
const li = a => a.map(x => `<li>${x}</li>`).join('');

/* ---------------- home ---------------- */
page({file: 'index.html', cls: 'home', title: 'The Motorsport Lab | Media, commercial and operations for motorsport', player: true, scripts: ['home'],
  desc: 'Independent motorsport company combining media production, commercial development and operational support for racing teams, drivers, brands and organisations.',
  jsonld: [ORG, {'@context': 'https://schema.org', '@type': 'WebSite', name: 'The Motorsport Lab', url: SITE + '/'}],
  main: `
<section class="hero"><div class="shot">${shot('hero', 'Prototype race car at speed under floodlights', {eager: true})}</div>
<div class="wrap">
<h1 class="display"><span>Built for motorsport.</span><span>Driven by more.</span></h1>
<div class="sub"><p data-set="heroText">The Motorsport Lab is an independent motorsport company combining media production, commercial development and operational support to help racing teams, drivers, brands and organisations move forward.</p>
<div class="acts">${btn('/book.html', 'Book a time')}${btn('#packages-home', 'See packages and prices', 'ghost')}</div></div>
</div></section>

<section class="starts" aria-label="Ways to start"><div class="wrap">
<div><h2>Order a package</h2><p>Defined work at a fixed price. Pay online and send us your material.</p>${go('/shop.html', 'See all packages')}</div>
<div><h2>Book a call</h2><p>20 minutes online about your season, your partners or a specific job. It costs nothing.</p>${go('/book.html', 'Choose a time')}</div>
<div><h2>Reserve race dates</h2><p>Racing soon? Ask us to hold your dates. We confirm availability before you commit.</p>${go('/book.html#race', 'Choose dates')}</div>
</div></section>

<section class="sec" id="packages-home"><div class="wrap">
<div class="sechead"><h2 class="display rv">Fixed price. Order today.</h2><p class="rv">You see the price before you write to us, and you approve the result before it is published.</p></div>
<div class="plist" data-picks="race-edits,weekend-graphics,driver-pack,sponsor-decks,social-media"></div>
<div class="pfoot"><ol><li>Order and pay online</li><li>Send your material and brief</li><li>Review and approve</li></ol>${btn('/shop.html', 'All packages', 'ghost')}</div>
</div></section>

<section class="sec" id="intro" style="padding-top:0"><div class="wrap state">
<p class="lead rv">Racing needs people who can tell the story, people who can fund it and people who can make it run. We bring the three together in one independent company.</p>
<div class="side rv"><p>We are based in Sweden and work project by project with an international focus, across GT, endurance, single-seater, touring car and historic racing.</p><p>Use one division for a single assignment, or combine all three for a race weekend, a campaign or a longer collaboration.</p>${go('/about.html', 'About the company')}</div>
</div></section>
<section class="partners" id="partners" hidden><div class="wrap"><span class="label"><b>Partners</b></span><div class="plogos"></div></div></section>

<div id="divisions">
<section class="dpanel d-media"><div class="shot">${shot('media', 'GT3 car on track at Spa-Francorchamps')}</div>
<div class="wrap"><h2 class="display div-h">${mk('Media')}</h2>
<div class="cols"><div><p class="what">${M.home}</p><div class="acts">${btn('/media.html', 'Explore Media')}</div></div><ul>${li(M.homeList)}</ul></div></div></section>

<section class="dpanel d-com"><div class="in">
<div class="txt"><h2 class="display div-h">${mk('Commercial')}</h2>
<div><p class="what">${K.home}</p><ul>${li(K.homeList)}</ul><div class="acts" style="margin-top:32px">${btn('/commercial.html', 'Explore Commercial')}</div></div></div>
<div class="pic"><div class="shot">${shot('commercial', 'Multi-class endurance field entering the banking at Daytona')}</div></div>
</div></section>

<section class="dpanel d-ops"><div class="wrap"><h2 class="display div-h">${mk('Operations')}</h2>
<div class="cols"><div class="pic"><div class="shot">${shot('operations', 'Pit crew at work during a pit stop, seen from above')}</div></div>
<div><p class="what">${OP.home}</p><ul>${li(OP.homeList)}</ul>${btn('/operations.html', 'Explore Operations')}</div></div></div></section>
</div>

<section class="sec" style="padding-top:0"><div class="wrap">
<div class="sechead"><h2 class="display rv">One division or all three</h2><p class="rv">Each division works on its own. Together they share one brief, one plan and one point of contact.</p></div>
<div class="ways">
<div class="rv"><h3>Individual assignment</h3><p>One defined task, such as a race edit, a sponsor proposal or a season plan.</p></div>
<div class="rv"><h3>Race weekend</h3><p>Content, partner deliverables and schedule planned as one job, before the first session.</p></div>
<div class="rv"><h3>Campaign</h3><p>A partner launch or season reveal, from commercial idea to finished material.</p></div>
<div class="rv"><h3>Longer collaboration</h3><p>Ongoing support through a season, with priorities reviewed as the year develops.</p></div>
</div></div></section>

<section class="sec" id="selected" style="padding-top:0"><div class="wrap">
<div class="sechead"><h2 class="display rv">Selected work</h2><p class="rv">Films we researched, wrote and produced ourselves. They are independent editorial productions, not commissioned by the teams or series shown.</p></div>
<div class="workgrid" id="workgrid"></div>
<div style="margin-top:56px">${btn('/work.html', 'View Our Work', 'ghost')}</div>
</div></section>
<section class="sec" id="voices" hidden style="padding-top:0"><div class="wrap"><div class="says" id="says"></div><div class="clogos" id="clogos"></div></div></section>

<section class="sec" id="insights" style="padding-top:0"><div class="wrap">
<div class="sechead"><h2 class="display rv">Motorsport Insights</h2><p class="rv">Short, researched films on race strategy, engineering and the direction of the sport.</p></div>
<div class="irows" id="irows"></div>
<div style="margin-top:44px">${go('/insights.html', 'All insights')}</div>
</div></section>
${enquiry()}`});

/* ---------------- divisions ---------------- */
for (const d of DIVISIONS) {
  const others = DIVISIONS.filter(x => x !== d), used = Object.keys(STATUS).filter(k => d.services.some(s => s[2] === k));
  page({file: d.id + '.html', cls: d.id, title: d.title, desc: d.seo, scripts: d.picks.length ? ['division'] : [],
    jsonld: [{'@context': 'https://schema.org', '@type': 'Service', name: 'The Motorsport Lab ' + d.name, serviceType: d.title, description: d.seo, url: `${SITE}/${d.id}.html`, provider: {'@type': 'Organization', name: 'The Motorsport Lab', url: SITE + '/'},
      hasOfferCatalog: {'@type': 'OfferCatalog', name: d.name + ' services', itemListElement: d.services.filter(s => s[2] === 'now').map(s => ({'@type': 'Offer', itemOffered: {'@type': 'Service', name: s[0], description: s[1]}}))}}],
    main: `
<section class="phero pic"><div class="shot">${shot(d.id, {media: 'GT3 car on track at Spa-Francorchamps', commercial: 'Multi-class endurance field entering the banking at Daytona', operations: 'Pit crew at work during a pit stop, seen from above'}[d.id], {eager: true})}</div>
<div class="wrap"><h1 class="display">${mk(d.name)}</h1><p class="intro">${d.lead}</p>
<div class="acts">${btn('/book.html?service=' + d.name, 'Book a call')}${btn(d.picks.length ? '#picks' : '#services', d.picks.length ? 'See prices' : 'See services', 'ghost')}</div></div></section>
<section class="sec"><div class="wrap state"><p class="lead rv">${d.intro}</p><div class="side rv"><p>We work project by project across GT, endurance, single-seater, touring car and historic racing, at national and international level.</p>${d.note ? `<p>${d.note}</p>` : ''}</div></div></section>
<section class="sec" id="services" style="padding-top:0"><div class="wrap">
<div class="sechead"><h2 class="display rv">Services</h2><p class="rv">Each service shows whether it is available today, so you know where you stand before you write.</p></div>
<ul class="svcs">${d.services.map(([n, t, s]) => `<li><h3>${n}</h3><span class="st ${s}">${STATUS[s][0]}</span><p>${t}</p></li>`).join('')}</ul>
<div class="key">${used.map(k => `<div><span class="st ${k}">${STATUS[k][0]}</span>${STATUS[k][1]}</div>`).join('')}</div>
</div></section>
<section class="sec ivory"><div class="wrap bens"><h2 class="display">${d.benefitsTitle}</h2><dl>${d.benefits.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></section>
${d.picks.length ? `<section class="sec" id="picks" hidden><div class="wrap"><div class="sechead"><h2 class="display">Order online</h2><p>Defined packages for smaller assignments, ordered and paid for online.</p></div><div class="plist" data-picks="${d.picks.join(',')}"></div><div style="margin-top:40px">${go('/shop.html', 'All packages')}</div></div></section>` : ''}
<nav class="others" aria-label="Other divisions">${others.map(o => `<a href="/${o.id}.html"><span class="display">${mk(o.name)}</span><p>${o.lead}</p></a>`).join('')}</nav>
${enquiry(d.enquiry, d.service)}`});
}

/* ---------------- work ---------------- */
page({file: 'work.html', cls: 'work', title: 'Our Work', player: true, scripts: ['work'], desc: 'Original motorsport films and creative work produced by The Motorsport Lab, clearly labelled as editorial, commissioned or concept.',
  main: `
<section class="phero pic"><div class="shot">${shot('work', 'GT3 car at dusk at Spa-Francorchamps', {eager: true})}</div><div class="wrap"><h1 class="display">Our work.</h1><p class="intro">What we have made so far, and who it was made for.</p></div></section>
<section class="sec" id="work" hidden><div class="wrap"><div class="sechead"><h2 class="display">Projects</h2><p>Commissioned work, shown with the client’s permission.</p></div><div class="cases" id="cases"></div></div></section>
<section class="sec"><div class="wrap"><div class="sechead"><h2 class="display rv">Original productions</h2><p class="rv">Researched, written and edited by The Motorsport Lab as independent editorial. No team, driver or series commissioned these films.</p></div>
<div class="workgrid" id="workgrid"></div>
<div style="margin-top:56px">${btn('/insights.html', 'See all films', 'ghost')}</div></div></section>
<section class="sec ivory"><div class="wrap bens"><h2 class="display">How we label our work.</h2><dl>
<div><dt>Independent editorial</dt><dd>Our own productions. We choose the subject, check the facts and publish on our own channels.</dd></div>
<div><dt>Commissioned</dt><dd>Work ordered by a client. We publish it here only when the client has agreed, and we describe what we did.</dd></div>
<div><dt>Concept</dt><dd>Design studies and renders made to show an idea. They are marked as concepts and never presented as client work.</dd></div></dl></div></section>
<section class="sec" id="voices" hidden><div class="wrap"><div class="says" id="says"></div><div class="clogos" id="clogos"></div></div></section>
${enquiry()}`});

/* ---------------- insights ---------------- */
page({file: 'insights.html', cls: 'insights', title: 'Motorsport Insights', player: true, scripts: ['films'], desc: 'Independent films and analysis on race strategy, engineering, technology and the people behind international motorsport.',
  main: `
<section class="phero pic"><div class="shot">${shot('insights', 'Prototype race car leaving a corner at Le Mans', {eager: true})}</div><div class="wrap"><h1 class="display">Motorsport<br>Insights.</h1><p class="intro">Independent analysis of race strategy, engineering, technology, history and the business of the sport.</p></div></section>
<div class="presented" id="presented" hidden></div>
<section class="sec" style="padding-top:64px"><div class="wrap"><div class="chips" id="filters" role="group" aria-label="Filter by topic"></div><div class="grid" id="gallery"></div><button class="btn ghost more" id="more">Show more</button></div></section>
<section class="sec" id="calendar" hidden style="padding-top:0"><div class="wrap"><div class="sechead"><h2 class="display">Race calendar</h2><p>Events we are following. Listing an event does not mean we are attending or affiliated with it.</p></div><div class="cal" id="cal"></div></div></section>
${enquiry()}`});

/* ---------------- about ---------------- */
page({file: 'about.html', cls: 'about', title: 'About', desc: 'The Motorsport Lab is an independent motorsport company based in Sweden, with three divisions: Media, Commercial and Operations.', jsonld: [ORG],
  main: `
<section class="phero pic"><div class="shot">${shot('about', 'Marshal beside the track at night as a car passes at Le Mans', {eager: true})}</div><div class="wrap"><h1 class="display">Independent<br>by design.</h1><p class="intro">A multidisciplinary motorsport company based in Sweden, built to work wherever the racing is.</p></div></section>
<section class="sec"><div class="wrap state"><p class="lead rv">The Motorsport Lab began with films that explain racing. The same understanding of the sport now supports a company with three equal divisions: Media, Commercial and Operations.</p>
<div class="side rv"><p>We work for racing teams, drivers, sponsors, brands and organisations. We are not owned by or affiliated with any championship, manufacturer or race team.</p><p>Our clients can be anywhere. Planning, editing and commercial work is done remotely, and on-site work is agreed for each project.</p></div></div></section>
<section class="sec" style="padding-top:0"><div class="wrap"><div class="sechead"><h2 class="display rv">Three divisions</h2><p class="rv">Separate skills, one standard. You always know which part of the company is responsible for what.</p></div>
<div class="ways">${DIVISIONS.map(d => `<div class="rv"><h3><a href="/${d.id}.html">${d.name}</a></h3><p>${d.lead}</p></div>`).join('')}</div></div></section>
<section class="sec ivory"><div class="wrap bens"><h2 class="display">What you can expect.</h2><dl>
<div><dt>Straight answers about capability</dt><dd>We are a young company and we say so. Services are marked as available, by agreement or in development.</dd></div>
<div><dt>The right people for the job</dt><dd>Where a project needs a specialist, we agree with you who that should be before work starts.</dd></div>
<div><dt>Agreements in writing</dt><dd>Scope, price, delivery and rights are confirmed before we begin.</dd></div>
<div><dt>Confidentiality</dt><dd>We do not publish client material, plans or names without permission.</dd></div></dl></div></section>
<section class="sec"><div class="wrap"><div class="sechead"><h2 class="display rv">Where we work</h2><p class="rv">These are the environments and markets we focus on. They are not a list of clients or partners.</p></div>
<div class="ways"><div class="rv"><h3>Racing</h3><p>GT, endurance, single-seater, touring car and historic racing, in national and international championships.</p></div><div class="rv"><h3>Markets</h3><p>Europe, North America, the Middle East and other established motorsport markets.</p></div><div class="rv"><h3>Clients</h3><p>Racing teams, drivers, sponsors, automotive brands, event organisers and motorsport organisations.</p></div></div></div></section>
${enquiry()}`});

/* ---------------- contact ---------------- */
page({file: 'contact.html', cls: 'contact', light: true, title: 'Contact', scripts: ['contact'], desc: 'Discuss a motorsport project with The Motorsport Lab. Media production, commercial services, operational support and integrated partnerships.',
  main: `
<section class="phero" style="padding-bottom:clamp(40px,5vw,72px)"><div class="wrap"><h1 class="display">Discuss a project.</h1><p class="intro">Tell us what you are planning. The more we know about the event, dates and goals, the more useful our first reply will be.</p></div></section>
<section class="sec" style="padding-top:0"><div class="wrap contact">
<aside>
<div><h2>Email</h2><a class="mail" data-set="email" href="mailto:info@themotorsportlab.com">info@themotorsportlab.com</a></div>
<div><h2>Based in Sweden</h2><p>We work internationally and reply in English or Swedish.</p></div>
<div><h2>Rather talk?</h2><p style="margin-bottom:12px">Choose a time for a 20-minute introduction call.</p>${go('/book.html', 'Book a call')}</div>
<div><h2>Smaller assignment?</h2><p style="margin-bottom:12px">Race edits, graphics and sponsor decks can be ordered directly.</p>${go('/shop.html', 'Fixed-price packages')}</div>
<div><h2>Follow our work</h2><div class="social">${social}</div></div>
</aside>
<form class="eform" id="enquiry-form" novalidate>
<fieldset class="full"><legend>What do you need? <small>Choose one or more</small></legend><div class="opts">${FORM_SERVICES.map(s => `<label><input type="checkbox" name="services" value="${s}"><span>${s}</span></label>`).join('')}</div></fieldset>
<label class="field"><span>Name</span><input name="name" autocomplete="name" required maxlength="100"></label>
<label class="field"><span>Company or racing team <small>(optional)</small></span><input name="company" autocomplete="organization" maxlength="120"></label>
<label class="field"><span>Email address</span><input name="email" type="email" autocomplete="email" required maxlength="200"></label>
<label class="field"><span>Championship or event <small>(optional)</small></span><input name="event" maxlength="160"></label>
<label class="field"><span>Event location <small>(optional)</small></span><input name="location" maxlength="160" placeholder="Circuit, city or country"></label>
<label class="field"><span>Project date <small>(optional)</small></span><input name="date" maxlength="80" placeholder="Date, period or season"></label>
<label class="field full"><span>Estimated budget</span><select name="budget">${BUDGETS.map(b => `<option>${b}</option>`).join('')}</select></label>
<label class="field full"><span>Project description</span><textarea name="description" rows="6" required maxlength="4000" placeholder="What are you planning, what do you need and when?"></textarea></label>
<input type="text" name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true" style="position:absolute;left:-9999px">
<p class="eres full" role="alert"></p>
<div class="full"><button class="btn primary">Send enquiry ${arr}</button><p class="note" style="margin-top:18px">We use your details only to handle this enquiry. See our <a href="/privacy.html" style="text-decoration:underline">privacy policy</a>.</p></div>
</form>
</div></section>`});

/* ---------------- booking ---------------- */
page({file: 'book.html', cls: 'book', light: true, title: 'Book a time', scripts: ['book'], desc: 'Book a 20-minute introduction call with The Motorsport Lab, or ask us to reserve your race dates. See open times in your own time zone.',
  main: `
<section class="phero" style="padding-bottom:clamp(28px,3vw,44px)"><div class="wrap"><h1 class="display long">Book a time.</h1><p class="intro">Talk to us for 20 minutes, or ask us to hold the dates of your next race.</p></div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
<div class="bcancel" id="bcancel" hidden><h2 class="display">Cancel your booking?</h2><p></p><div class="acts"><button class="btn primary">Cancel booking</button><a class="btn ghost" href="/book.html">Keep it</a></div></div>
<form class="booking" id="booking" novalidate>
<fieldset class="bkind"><legend class="vh">What would you like to book?</legend>
<label><input type="radio" name="kind" value="call" checked><span><b>Introduction call</b>20 minutes online, no cost</span></label>
<label><input type="radio" name="kind" value="race"><span><b>Race dates</b>One day or a full race weekend</span></label></fieldset>
<div class="bcols">
<div class="bcal"><div class="bhead"><h2 id="bmonth" aria-live="polite"></h2><div><button type="button" id="bprev" aria-label="Previous month">←</button><button type="button" id="bnext" aria-label="Next month">→</button></div></div>
<div class="bgrid" id="bgrid"></div><p class="note" id="bhelp"></p></div>
<div class="bside"><div id="btimes"></div>
<div class="eform" id="bform" hidden>
<p class="bsum full" id="bsum"></p>
<label class="field race full"><span>Championship or event</span><input name="event" maxlength="160"></label>
<label class="field race full"><span>Location <small>(optional)</small></span><input name="location" maxlength="160" placeholder="Circuit, city or country"></label>
<label class="field"><span>Name</span><input name="name" autocomplete="name" maxlength="100"></label>
<label class="field"><span>Email address</span><input name="email" type="email" autocomplete="email" maxlength="200"></label>
<label class="field"><span>Company or racing team <small>(optional)</small></span><input name="company" autocomplete="organization" maxlength="120"></label>
<label class="field"><span>What is it about?</span><select name="service"><option>Not sure yet</option>${DIVISIONS.map(d => `<option>${d.name}</option>`).join('')}</select></label>
<label class="field full"><span>Anything we should know? <small>(optional)</small></span><textarea name="note" rows="3" maxlength="1500"></textarea></label>
<input type="text" name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true" style="position:absolute;left:-9999px">
<p class="eres full" role="alert"></p>
<div class="full"><button class="btn primary" id="bsend">Confirm booking</button><p class="note" style="margin-top:16px">We use your details only to handle this booking. See our <a href="/privacy.html" style="text-decoration:underline">privacy policy</a>.</p></div>
</div></div></div></form>
</div></section>`});

/* ---------------- shop ---------------- */
page({file: 'shop.html', cls: 'shop', light: true, title: 'Fixed-price packages', cart: true, player: true, scripts: ['shop'], desc: 'Race edits, sponsor decks, graphics and driver packs at a fixed price. Order online and pay securely.',
  main: `
<section class="phero" style="padding-bottom:20px"><div class="wrap"><h1 class="display long">Fixed-price packages.</h1><p class="intro" data-set="studioText">Defined media and commercial work for drivers, teams and sim racers. Order online, or request a quote for custom work.</p></div></section>
${part('shop.html')}`});

/* ---------------- legal ---------------- */
const legal = [['terms', 'Terms of sale', 'How buying from The Motorsport Lab works.', '21 December 2026'], ['refunds', 'Refunds &amp; withdrawal', 'Your 14-day right of withdrawal and how refunds work.', '21 December 2026'], ['privacy', 'Privacy', 'What we collect, why, and your rights.', '28 December 2026'], ['withdraw', 'Withdraw from a purchase', 'Changed your mind? Tell us here.', '21 December 2026']];
for (const [id, h, p, d] of legal) page({file: id + '.html', cls: id, light: true, title: h.replace('&amp;', '&'), desc: p, scripts: id === 'withdraw' ? ['withdraw'] : [], main: `
<section class="phero" style="padding-bottom:20px"><div class="wrap"><h1 class="display long">${h}.</h1><p class="intro">${p}</p><p class="label" style="margin-top:16px">Updated ${d}</p></div></section>
${part(id + '.html')}`});

/* ---------------- film page shell (filled in by netlify/lib/seo.mjs) and 404 ---------------- */
page({file: 'assets/film-shell.html', cls: 'film', title: '{{TITLE}}', desc: '{{DESC}}', player: true,
  meta: `<link rel="canonical" href="{{URL}}"><meta property="og:type" content="video.other"><meta property="og:site_name" content="The Motorsport Lab"><meta property="og:url" content="{{URL}}">
<meta property="og:title" content="{{TITLE}} | The Motorsport Lab"><meta property="og:description" content="{{DESC}}"><meta property="og:image" content="{{IMG}}"><meta name="twitter:card" content="summary_large_image">{{LD}}`,
  main: `
<section class="phero filmhero"><div class="wrap">
<a class="label back" href="/insights.html">← Motorsport Insights</a>
<span class="label"><b>{{CAT}}</b>{{TIME}}</span>
<h1 class="display fh">{{TITLEHTML}}</h1>
<div class="fwatch{{SHORT}}"><button class="facade" data-yt="{{YT}}" data-short="{{SHORT01}}" data-title="{{TITLEATTR}}" aria-label="Play {{TITLEATTR}}"><img src="{{IMG}}" alt="" fetchpriority="high"><span class="pl"></span></button></div>
<p class="fdesc">{{DESC}}</p>
<div class="acts"><a class="btn primary" href="https://www.youtube.com/{{YTPATH}}" target="_blank" rel="noopener">Watch on YouTube ↗</a>${btn(ask('Media Production'), 'Discuss a Project', 'ghost')}</div>
</div></section>
<section class="sec" style="padding-top:40px"><div class="wrap"><h2 class="display" style="font-size:clamp(28px,3.4vw,52px);margin-bottom:36px">More insights</h2><div class="grid">{{MORE}}</div><div style="margin-top:44px">${go('/insights.html', 'All insights')}</div></div></section>`});
page({file: '404.html', cls: 'missing', title: 'Page not found', desc: 'This page does not exist.', noindex: true, main: `
<section class="phero" style="min-height:70vh"><div class="wrap"><h1 class="display long">Off the racing line.</h1><p class="intro">This page doesn’t exist or has moved.</p><div class="acts">${btn('/', 'Back to home')}${btn('/contact.html', 'Contact', 'ghost')}</div></div></section>`});
console.log('built');
