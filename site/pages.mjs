// The public pages. Text is edited here; structure and styling live in lib.mjs and static/assets/site.css.
import {readFileSync} from 'node:fs';
import {hero, editorial, columns, picture, depth, enquire, button, link, eyebrow, preload, company, mails, SITE, esc, arrow} from './lib.mjs';

const CLOSING = '<p class="closing" data-rise><span>A considered process.</span> <span>A transparent arrangement.</span> <span>A personal commitment to every acquisition.</span></p>';

const home = {
  path: '/', cls: 'is-home', opening: true, title: 'The Motorsport Lab | Private Automotive Brokerage',
  description: 'Discreet international acquisition and brokerage of exceptional sports cars, collector cars and historic competition vehicles. Specialising in off-market opportunities.',
  head: preload('hero'),
  schema: {'@context': 'https://schema.org', '@graph': [
    {'@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'The Motorsport Lab', alternateName: ['TML', 'themotorsportlab.com'], inLanguage: 'en-GB', publisher: {'@id': SITE + '/#organization'}},
    {'@type': 'Organization', '@id': SITE + '/#organization', url: SITE + '/', name: 'The Motorsport Lab', email: company.email,
      logo: {'@type': 'ImageObject', url: SITE + '/assets/brand/icon-512.png', width: 512, height: 512}, image: SITE + '/assets/brand/og.jpg',
      description: 'Independent private automotive brokerage, based in Sweden and operating worldwide, specialising in the off-market sourcing, acquisition and confidential sale of collector cars, exceptional sports cars and supercars, and historic and modern competition cars.',
      address: {'@type': 'PostalAddress', addressCountry: 'SE'}, areaServed: 'Worldwide',
      knowsAbout: ['Private automotive brokerage', 'Off-market vehicle sourcing', 'Collector car acquisition', 'Exceptional sports cars and supercars', 'Historic and modern competition cars', 'Confidential private sales']},
  ]},
  body: () => [
    hero({label: 'International automotive sourcing', title: '<span>Exceptional</span> <span>vehicles.</span> <span class="fit">Discreetly sourced.</span>',
      lead: 'We help private clients, collectors and family offices worldwide to find, acquire and discreetly sell rare and distinguished vehicles.', cta: button('Private Enquiries', '/private-enquiries', 'on-black'),
      image: 'hero', lamp: true, credit: true, alt: 'Headlamp, chrome bumper and bonnet of a classic Ferrari, seen from above'}),
    `<div class="trust"><p>Independent <i>·</i> Confidential <i>·</i> International</p><p>Based in Sweden <i>·</i> Operating worldwide</p></div>`,
    `<section class="considered"><div class="wrap split"><div class="split-a">${eyebrow('A considered approach')}<h2 class="h2" data-rise>For those who value the&nbsp;exceptional.</h2></div>
<div class="split-b"><p>We specialise in exceptional collector cars, rare classics, hypercars, sports cars and historically significant competition vehicles. We search internationally, approach owners discreetly and bring the right parties together.</p><p>We hold no stock. Every engagement begins with the client.</p></div></div>
${columns([
    {label: 'For buyers', title: 'Vehicle sourcing', href: '/our-services#vehicle-sourcing', text: 'An international search for a specific vehicle, including those not publicly offered.'},
    {label: 'For owners', title: 'Private brokerage', href: '/our-services#private-brokerage', text: 'A discreet sale through considered introductions, without public advertising where agreed.'},
    {label: 'For both', title: 'Documentation and support', href: '/our-services#vehicle-documentation', text: 'Visual documentation, review of available records and assistance through to completion.'},
  ], 'services')}</section>`,
    editorial({cls: 'black motto', motion: 'data-gleam', label: 'Discretion by principle', title: 'Exceptional automobiles.<br>Extraordinary discretion.',
      body: `<p>We believe that the acquisition of an extraordinary automobile is a private matter. We publish neither client lists nor completed transactions, and we do not use our clients’ acquisitions for marketing purposes.</p>${link('Discretion', '/discretion')}`}),
    editorial({cls: 'independence', label: 'Independence by design', title: 'An independent business model, built on discretion and transparency.',
      body: `<p>The Motorsport Lab is an intermediary, not a dealership. We act under a written mandate, and we are clear about how we work and how we are paid.</p>${link('Our Approach', '/our-approach')}`,
      after: columns([
        {label: 'Purchase funds', title: 'Settled directly', text: 'The purchase price passes directly between buyer and seller. We never receive or handle vehicle purchase funds.'},
        {label: 'Our fee', title: 'Payable on completion', text: 'Our brokerage fee is payable only following a successfully completed acquisition. Travel expenses and independent inspections are agreed separately in advance.'},
        {label: 'Our scope', title: 'Sourcing and brokerage', text: 'We search, approach, document and negotiate. We do not provide transportation, shipping or logistics services.'},
      ], 'text')}),
    enquire(),
  ].join('\n'),
};

const services = {
  path: '/our-services', title: 'Off-Market Sourcing & Private Sales',
  description: 'Off-market vehicle sourcing, collector car acquisition and confidential private sales, with documentation and negotiation support for buyers and owners.',
  head: preload('services'),
  body: () => [
    hero({cls: 'inner', label: 'Our services', title: '<span>From first search</span> <span>to completion.</span>',
      lead: 'We act for buyers, owners and professional partners, in confidence and under a written agreement.',
      image: 'services', credit: true, alt: 'An endurance racing prototype leaving a corner, seen from behind, with tyre barriers beyond'}),
    editorial({id: 'vehicle-sourcing', label: '01 / Vehicle Sourcing', title: 'A pursuit defined by your requirements.',
      body: `<p>Every search begins with a brief: the model, the specification, the history that matters and the budget. From there we search internationally: with the support of our proprietary automotive database, across the open market, through specialists and by discreet approaches to owners. A vehicle need not be advertised for us to enquire, provided its owner is willing to discuss a sale.</p>
<p>We assess each vehicle against your brief before presenting it. You see only those that merit your attention, together with any questions that remain open. Our enquiries are made without naming you.</p>${link('Discuss an Acquisition', '/private-enquiries?type=looking')}`}),
    editorial({id: 'private-brokerage', cls: 'ruled', label: '02 / Private Brokerage', title: 'A discreet way to&nbsp;sell.',
      body: `<p>Not every owner wishes to advertise. Where agreed, we introduce your vehicle privately to a small number of suitable buyers, without a public listing. If a wider audience serves you better, we can prepare the presentation, manage the advertising and handle enquiries on your behalf.</p>
<p>Your identity, and the details of your vehicle, are shared only as agreed with you. A completed sale is never publicised by us.</p>${link('Discuss a Sale', '/private-enquiries?type=selling')}`}),
    editorial({id: 'vehicle-documentation', cls: 'ruled', label: '03 / Documentation &amp; Due Diligence', title: 'Clarity before commitment.',
      body: `<p>By arrangement, we travel to the vehicle, meet the seller and record its visible condition in detailed photographs, video and written observations. We also review the available records and history, to the extent agreed with you.</p>
<p>The material is prepared for the engagement alone and is never used for our own publicity. It is neither a technical inspection nor a guarantee of condition. Where a technical inspection is needed, we can coordinate an independent specialist, agreed separately in advance.</p>`,
      after: columns([
        {label: 'Carried out by us', title: 'Visual documentation', text: 'A record of visible condition on the day of the visit, in photographs, video and written observations.'},
        {label: 'Carried out by a specialist', title: 'Technical inspection', text: 'An independent examination by a separate specialist. We coordinate the appointment, on terms agreed separately in advance.'},
        {label: 'Stated with care', title: 'Records and history', text: 'A review of what is available. We make no representation as to condition, authenticity or history that has not been verified.'},
      ], 'text')}),
    editorial({id: 'transaction-support', cls: 'ruled', label: '04 / Negotiation &amp; Transaction Support', title: 'Assistance until the keys change hands.',
      body: `<p>We assist with communication and negotiation, and help both parties to settle the practical questions of documentation and handover. Preliminary negotiations can be conducted without disclosing your identity to the other party.</p>
<p>We do not provide transportation, shipping or logistics services. These are arranged by the buyer, with a provider of their own choosing.</p>`}),
    editorial({id: 'trade-partnerships', cls: 'black', label: '05 / Professional &amp; Trade Partnerships', title: 'An extension of your acquisition capabilities.',
      body: `<p>We work with dealers, brokers, auction houses and other specialists as an external sourcing partner. Share the vehicles your clients are asking for. We identify candidates, make the first approach to the seller, qualify the opportunity and, where required, document the vehicle on site.</p>
<p>Your client relationships remain your own. We do not compete for them, and we do not refer publicly to work carried out on your behalf.</p>${link('Discuss a Partnership', '/private-enquiries?type=partnership')}`}),
    enquire(),
  ].join('\n'),
};

const STEPS = [
  ['Private Enquiry', 'You describe the vehicle you are seeking, or the one you are considering selling. The conversation is confidential from the outset.'],
  ['Engagement', 'Scope, requirements and commercial terms are agreed in writing before work begins.'],
  ['Global Sourcing', 'We search internationally, supported by our proprietary automotive database, and approach owners and specialists discreetly.'],
  ['Qualification', 'We assess the relevance of each vehicle and the information available.'],
  ['Documentation', 'Visual documentation is arranged where required, with independent inspections agreed separately in advance.'],
  ['Negotiation', 'Preliminary negotiations can be conducted without disclosing your identity. The decision is always yours.'],
  ['Completion', 'Buyer and seller settle directly with one another. Only then does our brokerage fee become payable.'],
];

const approach = {
  path: '/our-approach', title: 'Our Approach to Private Brokerage',
  description: 'How we conduct private acquisitions and sales: client confidentiality, international research, written mandates and direct settlement between buyer and seller.',
  body: () => [
    `<section class="masthead black"><div class="wrap split"><div class="split-a">${eyebrow('Our approach')}<h1><span>A considered</span> <span>process.</span></h1></div><div class="split-b"><p>Every engagement begins with a private conversation and follows a clear sequence, from the client’s individual requirements to direct settlement between buyer and seller.</p></div></div></section>`,
    `<section class="steps" aria-labelledby="steps-h"><div class="wrap"><h2 class="vh" id="steps-h">Seven stages of an engagement</h2><ol>${STEPS.map(([t, s], i) => `<li><p class="eyebrow" aria-hidden="true">0${i + 1} /</p><h3>${t}</h3><div><p class="step-lead">${s}</p></div></li>`).join('')}</ol><p class="steps-note"><a href="/discretion">Discretion and confidentiality</a> apply at every stage.</p></div></section>`,
    editorial({cls: 'black independence', id: 'independence-by-design', label: 'Independence by design', title: 'An independent approach to exceptional acquisitions.',
      body: `<p>Our business is built on discretion and clearly defined mandates. We are an intermediary, not a conventional dealership.</p>
<p>We do not hold stock, so there is no vehicle we need to place. Our attention stays with the brief we have been given and with the merits of each opportunity.</p>`}),
    `<section class="terms-of-work"><div class="wrap">
<article class="split" id="research"><div class="split-a">${eyebrow('Our research')}<h2 class="h3" data-rise>Knowledge before enquiry.</h2></div><div class="split-b"><p>Our searches are supported by a proprietary automotive database, which we compile and maintain ourselves. It brings together publicly available information about vehicles of interest, and helps us to establish which examples may correspond to a client’s brief.</p><p>It informs our judgement and does not replace it. Every candidate is considered individually before it is presented.</p></div></article>
<article class="split" id="private-owners"><div class="split-a">${eyebrow('Privately owned vehicles')}<h2 class="h3" data-rise>A courteous approach.</h2></div><div class="split-b"><p>Many significant automobiles are never advertised. Where a privately owned vehicle corresponds to a brief, we may approach the owner or the owner’s representative, wherever in the world the vehicle is kept.</p><p>The approach is personal and confidential. We explain who we are and why we are writing, and an owner who does not wish to discuss a sale is left in peace.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('Client confidentiality')}<h2 class="h3" data-rise>Your identity is yours to&nbsp;disclose.</h2></div><div class="split-b"><p>Preliminary enquiries and negotiations can be conducted without disclosing your identity to the other party. We do not publish client names or completed transactions.</p>${link('Discretion', '/discretion')}</div></article>
<article class="split"><div class="split-a">${eyebrow('The mandate')}<h2 class="h3" data-rise>Whom we represent.</h2></div><div class="split-b"><p>We may speak with both buyer and seller, but our mandate is always defined. The written agreement states whom we represent and who pays our fee.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('Our remuneration')}<h2 class="h3" data-rise>Payable only on completion.</h2></div><div class="split-b"><p>Our brokerage fee is agreed in writing before work begins. It is payable only following a successfully completed acquisition.</p><p>Additional travel expenses and independent inspections are not part of the fee. They are agreed separately in advance.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('The purchase price')}<h2 class="h3" data-rise>Settled directly between buyer and seller.</h2></div><div class="split-b"><p>The purchase price never passes through us. We do not receive, hold or forward funds intended for the vehicle itself. Buyer and seller settle with one another directly, on the terms they have agreed.</p><p>The arrangement is deliberate. It keeps our role clear, and it leaves no doubt as to what has been paid for the vehicle and what has been paid for our services.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('Transportation')}<h2 class="h3" data-rise>Outside our mandate.</h2></div><div class="split-b"><p>We do not provide transportation, shipping or logistics services. Once an acquisition has been completed, these are arranged by the buyer with a provider of their own choosing.</p></div></article>
${CLOSING}</div></section>`,
    enquire(),
  ].join('\n'),
};

const discretion = {
  path: '/discretion', title: 'Discretion by Principle',
  description: 'Client confidentiality at The Motorsport Lab: how we protect identities, collections and acquisition interests, and what we never publish.',
  head: preload('garage'),
  body: () => [
    `<section class="discretion black">
<figure class="discretion-image">${depth(picture('garage', 'A long, low sports car beneath a dark cover in an unlit garage, with a line of light under the door', {eager: true}))}<figcaption><a href="/terms#photography">Illustrative imagery</a></figcaption></figure>
<div class="wrap split"><div class="split-a">${eyebrow('Client confidentiality')}<h1><span>Discretion</span> <span>by Principle</span></h1></div>
<div class="split-b"><p class="discretion-lead">The most exceptional automobiles often change hands without the world ever knowing.</p>
<p>At The Motorsport Lab, we believe that the acquisition of an extraordinary automobile is a private matter.</p>
<p>We protect the confidentiality of our clients, their collections and their acquisition interests throughout every stage of our work.</p>
<p>We do not publish client lists, publicly celebrate completed transactions or use our clients’ acquisitions for marketing purposes.</p>
<p>Our philosophy is simple. Trust is earned through personal service, professional integrity and discretion.</p></div></div>
<div class="wrap"><p class="signature"><span data-gleam>Exceptional automobiles.</span> <span data-gleam>Extraordinary discretion.</span></p></div></section>`,
    editorial({id: 'confidentiality', label: 'In practice', title: 'Your identity is yours to&nbsp;disclose.',
      body: `<p>Preliminary enquiries and negotiations can be conducted without disclosing your identity to the other party. It is shared only with your consent, as a rule when buyer and seller are ready to enter into an agreement with one another.</p>
<p>As a matter of principle, we do not publish completed transactions, client names or testimonials. If you notice their absence here, it is deliberate.</p>`,
      after: columns([
        {label: '01 / Identity', title: 'Undisclosed', text: 'We state that we act for a client. We do not state for whom, unless you have asked us to.'},
        {label: '02 / Interests', title: 'Unspoken', text: 'What you own, what you are seeking and what you are prepared to pay are shared only as agreed with you.'},
        {label: '03 / Afterwards', title: 'Unpublished', text: 'Completed acquisitions, their value and photographs from private assignments are never used as marketing material.'},
      ], 'text')}),
    editorial({cls: 'black independence', label: 'Our own affairs', title: 'Private about our clients.<br>Open about ourselves.',
      body: `<p>Discretion protects our clients. It does not excuse us from being clear about who we are, how we work and how we are paid.</p>
<p>The Motorsport Lab is an independent intermediary, based in Sweden. Our brokerage fee is payable only following a successfully completed acquisition, and we never receive or handle vehicle purchase funds.</p>${link('Our Approach', '/our-approach')}`}),
    enquire(),
  ].join('\n'),
};

const about = {
  path: '/about', title: 'An Independent Automotive Brokerage',
  description: 'An independent private brokerage based in Sweden and operating worldwide, specialising in exceptional sports cars, collector cars and competition cars.',
  head: preload('about'),
  body: () => [
    hero({cls: 'inner', label: 'About', title: '<span>Based in Sweden.</span> <span>Engaged worldwide.</span>',
      lead: 'An independent firm for the sourcing and brokerage of exceptional automobiles.',
      image: 'about', credit: true, alt: 'A lone marshal at the edge of a circuit at night, lit by the headlights of an approaching car'}),
    editorial({label: 'The Motorsport Lab', title: 'The right car, not merely an available one.',
      body: `<p>The Motorsport Lab is an independent international sourcing and brokerage firm, founded on a lifelong interest in motorsport and in vehicles of every kind. We specialise in exceptional collector cars, rare classics, hypercars, sports cars and historically significant competition vehicles.</p>
<p>We act for private clients, collectors and family offices, as well as dealers, collections and motorsport teams. We are based in Sweden and accept engagements worldwide.</p>
<p>We hold no stock and have no vehicle to promote. That leaves us free to pursue each search with patience and determination, and to take the time to understand a car before we present it.</p>
<p>A significant car deserves that attention. Its engineering, its competition history and the care it has received are the details on which a good decision rests.</p>
<div class="people">${company.people.map(p => `<p class="signed">${esc(p.name)}<br><span>${esc(p.role)}</span><br><a class="mail" href="mailto:${p.email}">${p.email}</a></p>`).join('')}</div>`,
      after: columns([
        {label: '01 / Discretion', title: 'In confidence', href: '/discretion', text: 'Enquiries, identities and acquisitions are treated privately, during an engagement and after it.'},
        {label: '02 / Commitment', title: 'In person', text: 'Each mandate receives personal attention, from the first conversation through to completion.'},
        {label: '03 / Conduct', title: 'In writing', text: 'Scope and terms are documented, and anything that has not been verified is described as such.'},
      ], 'text')}),
    editorial({cls: 'black independence', label: 'Our principle', title: 'Known by the right people.<br>Discreet by&nbsp;nature.',
      body: `<p>We wish to be known for the quality of our work, not for the names of those we carry it out for. For that reason we publish neither transactions, client lists nor testimonials.</p>
<p>We are open about our own terms. Our brokerage fee is payable only following a successfully completed acquisition, and we never receive or handle vehicle purchase funds.</p>${link('Our Approach', '/our-approach')}`}),
    enquire(),
  ].join('\n'),
};

const field = ({name, label, type = 'text', auto = '', required = false, wide = false, max = 160, area = false, mode = ''}) => `<div class="field${wide ? ' full' : ''}" data-field="${name}"><label for="f-${name}"><span data-label>${label}</span>${required ? '' : ' <span class="opt">(optional)</span>'}</label>
<p class="hint" id="h-${name}" hidden></p>${area ? `<textarea id="f-${name}" name="${name}" rows="6" maxlength="${max}" aria-describedby="h-${name} e-${name}"></textarea>` : `<input id="f-${name}" name="${name}" type="${type}" maxlength="${max}"${auto ? ` autocomplete="${auto}"` : ''}${mode ? ` inputmode="${mode}"` : ''}${required ? ' required' : ''} aria-describedby="h-${name} e-${name}">`}
<p class="error" id="e-${name}" hidden></p></div>`;
const TYPES = [['looking', 'I am looking for a vehicle.'], ['selling', 'I am considering selling a vehicle.'], ['partnership', 'I am interested in a professional partnership.']];

// Shown above the form when a professional partnership has been chosen. It says the same as section 05 on Our Services.
const PARTNER = [
  ['What we do', 'We identify candidates, make the first approach to the seller, qualify the opportunity and, where required, document the vehicle on site.'],
  ['Your clients', 'The relationship remains your own. We do not compete for your clients, and we do not refer publicly to work carried out on your behalf.'],
  ['Terms', 'Scope and commercial terms are agreed in writing before work begins. Our brokerage fee is payable only following a successfully completed acquisition.'],
  ['To begin', 'Tell us about your business and the vehicles you are looking for. A list of wanted vehicles is welcome, but not necessary.'],
];
const partner = () => `<div class="split partner" id="partner" hidden><div class="split-a">${eyebrow('Professional partnership')}<h2 class="h3" data-rise>We carry out the search.<br>Your clients remain&nbsp;yours.</h2></div>
<div class="split-b"><p>We act as an external sourcing partner to dealers, brokers, auction houses and other specialists. You share the vehicles your clients are asking for, and we search for them in confidence.</p>
<dl class="facts">${PARTNER.map(([t, d]) => `<div><dt class="eyebrow">${t}</dt><dd>${d}</dd></div>`).join('')}</dl></div></div>`;

const enquiries = {
  path: '/private-enquiries', title: 'Private Enquiries', scripts: ['/assets/enquiry.js'],
  description: 'Begin a private conversation with The Motorsport Lab about acquiring a vehicle, considering a sale or exploring a professional partnership.',
  body: () => `<section class="masthead black"><div class="wrap split"><div class="split-a">${eyebrow('Private enquiries')}<h1><span>Let us begin</span> <span>a private</span> <span>conversation.</span></h1></div><div class="split-b"><p>Whether you are seeking a particular vehicle, considering a sale or exploring a professional partnership, we welcome your enquiry. If you represent someone else, you need not name them at this stage.</p><p>${mails()}</p></div></div></section>
<section class="enquiry"><div class="wrap">
<noscript><p class="notice">The enquiry form requires JavaScript. You are welcome to write to us directly at ${company.people.map(p => `<a href="mailto:${p.email}">${p.email}</a>`).join(' or ')}.</p></noscript>
<form id="enquiry" class="js-only" novalidate>
<fieldset class="paths"><legend class="eyebrow">Nature of your enquiry</legend><div class="paths-grid">${TYPES.map(([v, t], i) => `<label class="path"><input type="radio" name="type" value="${v}"><span class="path-in"><span class="eyebrow" aria-hidden="true">0${i + 1}</span><span class="path-t">${t}</span></span></label>`).join('')}</div></fieldset>
${partner()}
<div class="split form-body" id="form-body" hidden><div class="split-a"><h2 class="h3" id="form-title">Your requirements</h2><p class="note">Your enquiry is treated in confidence and read personally. Details are shared only as agreed with you.</p></div>
<div class="split-b"><div class="fields">
${field({name: 'name', label: 'Full name', auto: 'name', required: true, max: 100})}
${field({name: 'company', label: 'Company', auto: 'organization', max: 120})}
${field({name: 'email', label: 'Email', type: 'email', auto: 'email', required: true, max: 200, mode: 'email'})}
${field({name: 'phone', label: 'Phone', type: 'tel', auto: 'tel', max: 40, mode: 'tel'})}
${field({name: 'vehicle', label: 'Vehicle make and model', required: true, wide: true})}
${field({name: 'spec', label: 'Preferred year or specification', required: true})}
${field({name: 'price', label: 'Budget range', max: 80})}
${field({name: 'location', label: 'Country / Location', auto: 'country-name', required: true, wide: true})}
${field({name: 'message', label: 'Additional information', area: true, wide: true, max: 4000})}
<fieldset class="field full choice" data-field="contact"><legend>Preferred method of contact</legend><label><input type="radio" name="contact" value="email" checked><span>Email</span></label><label><input type="radio" name="contact" value="phone"><span>Telephone</span></label></fieldset>
<div class="trap" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>
</div>
<p class="note">We use these details only to answer your enquiry, as described in our <a href="/privacy-policy">Privacy Policy</a>.</p>
<button class="btn solid" type="submit"><span>Send enquiry</span>${arrow}</button>
<div class="form-status" id="form-status" role="alert"></div></div></div></form>
<div class="received split" id="received" hidden tabindex="-1"><div class="split-a">${eyebrow('Enquiry received')}<h2 class="h2">Thank you.<br>We will be in touch.</h2></div><div class="split-b"><p id="received-text"></p><p class="note">Reference <span id="received-ref"></span></p></div></div>
</div></section>`,
};

// Legal drafts are plain HTML in content/. {{company}} lists the verified details; anything still missing is marked for review.
// The live website never shows review marks: a line that is not yet confirmed is left out until it is.
const live = process.env.CONTEXT === 'production';
const missing = t => `<mark>[To be confirmed: ${t}]</mark>`;
const details = () => {
  const row = (label, value, what) => value === false ? '' : value ? label + esc(value) : live ? '' : label + missing(what);
  return `<p>${[company.legalName ? `${esc(company.legalName)}, trading as The Motorsport Lab` : live ? 'The Motorsport Lab, Sweden' : `${missing('registered company name')}, trading as The Motorsport Lab`,
    row('Registration number: ', company.registrationNumber, 'registration number'), company.vatNumber && `VAT number: ${esc(company.vatNumber)}`, row('Address: ', company.postalAddress, 'postal address'),
    `Email: <a href="mailto:${company.legalEmail}">${company.legalEmail}</a>`].filter(Boolean).join('<br>')}</p>`;
};
const legal = (file, approved) => readFileSync(new URL(`./content/${file}.html`, import.meta.url), 'utf8').replace(/\{\{company\}\}/g, details).replace(/<li>[^<{]*\{\{confirm:[^}]+\}\}<\/li>\n?/g, m => approved || live ? '' : m).replace(/ ?\{\{confirm:([^}]+)\}\}/g, (m, t) => approved || live ? '' : ' ' + missing(t));
const legalPage = (title, file, approved) => `<section class="legal"><div class="wrap split"><div class="split-a">${eyebrow('The Motorsport Lab')}<h1 class="h2">${title}</h1>${approved || live ? '' : '<p class="notice">Draft for review. Not yet approved for publication.</p>'}</div><div class="split-b prose">${legal(file, approved)}</div></div></section>`;
const privacy = {path: '/privacy-policy', title: 'Privacy Policy', description: 'How The Motorsport Lab handles personal data in connection with enquiries and engagements.', body: () => legalPage('Privacy Policy', 'privacy-policy', company.approved.privacyPolicy)};
const terms = {path: '/terms', title: 'Terms', description: 'Terms for the use of themotorsportlab.com and an outline of how engagements with The Motorsport Lab are agreed.', body: () => legalPage('Terms', 'terms', company.approved.terms)};

// Statutory withdrawal form for purchases made in the former online shop. Linked from Terms and from old order emails only.
const withdraw = {
  path: '/withdraw', title: 'Previous Orders', index: false, scripts: ['/assets/withdraw.js'], description: 'Withdrawal form for purchases made in the former online shop of The Motorsport Lab.',
  body: () => `<section class="legal"><div class="wrap split"><div class="split-a">${eyebrow('Former online shop')}<h1 class="h2">Previous orders</h1></div><div class="split-b prose">${readFileSync(new URL('./content/previous-orders.html', import.meta.url), 'utf8')}
<form id="withdraw" class="fields"><div class="field"><label for="w-name">Your name</label><input id="w-name" name="name" required maxlength="100" autocomplete="name"></div><div class="field"><label for="w-email">Email used for the order</label><input id="w-email" name="email" type="email" required maxlength="200" autocomplete="email"></div><div class="field"><label for="w-order">Order number <span class="opt">(TML-…)</span></label><input id="w-order" name="order" maxlength="30"></div><div class="field"><label for="w-date">Order date</label><input id="w-date" name="date" type="date"></div><div class="field full"><label for="w-what">What you are withdrawing from</label><input id="w-what" name="what" maxlength="200"></div><div class="field full"><label for="w-msg">Message <span class="opt">(optional)</span></label><textarea id="w-msg" name="msg" rows="3" maxlength="1000"></textarea></div><div class="full"><button class="btn solid" type="submit"><span>Withdraw from my purchase</span>${arrow}</button><div class="form-status" role="alert"></div></div></form></div></div></section>`,
};

const notFound = {path: '/404', title: 'Page not found', index: false, description: 'The page you were looking for is no longer available on this website.', body: () => `<section class="masthead black"><div class="wrap split"><div class="split-a">${eyebrow('Page not found')}<h1><span>This page is</span> <span>no longer here.</span></h1></div><div class="split-b"><p>The address may have changed, or the page may have been withdrawn. You are welcome to return to the front page or to contact us directly.</p>${button('Return home', '/', 'on-black')}</div></div></section>`};

export default [home, services, approach, discretion, enquiries, about, privacy, terms, withdraw, notFound];
