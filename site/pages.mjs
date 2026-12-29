// The public pages. Text is edited here; structure and styling live in lib.mjs and static/assets/site.css.
import {readFileSync} from 'node:fs';
import {hero, editorial, columns, enquire, button, link, eyebrow, preload, company, SITE, esc, arrow} from './lib.mjs';

const CLOSING = '<p class="closing"><span>A considered process.</span> <span>A transparent arrangement.</span> <span>A personal commitment to every acquisition.</span></p>';

const home = {
  path: '/', cls: 'is-home', opening: true, title: 'The Motorsport Lab | Automotive Sourcing & Brokerage',
  description: 'Independent international sourcing and brokerage of distinguished collector, sports and competition vehicles. Based in Sweden, operating worldwide.',
  head: preload('hero'),
  schema: {'@context': 'https://schema.org', '@graph': [{'@type': 'WebSite', name: 'The Motorsport Lab', alternateName: ['TML', 'themotorsportlab.com'], url: SITE + '/'}, {'@type': 'Organization', name: 'The Motorsport Lab', url: SITE + '/', email: company.email, logo: SITE + '/assets/brand/icon-512.png',
    description: 'Independent international specialist in automotive sourcing and brokerage, based in Sweden.', address: {'@type': 'PostalAddress', addressCountry: 'SE'}, areaServed: 'Worldwide'}]},
  body: () => [
    hero({label: 'Independent automotive advisory', title: '<span>Exceptional</span> <span>vehicles.</span> <span class="fit">Discreetly sourced.</span>',
      lead: 'International sourcing and brokerage of distinguished collector, sports and competition vehicles.', cta: button('Private Enquiry', '/private-enquiries', 'on-black'),
      image: 'hero', credit: true, alt: 'Headlamp, chrome bumper and bonnet of a classic Ferrari, seen from above'}),
    `<div class="trust"><p>Independent <i>·</i> Confidential <i>·</i> International</p><p>Based in Sweden <i>·</i> Operating worldwide</p></div>`,
    // The narrow layout carries the shorter wording of the mobile reference.
    `<section class="considered"><div class="wrap split"><div class="split-a">${eyebrow('A considered approach')}<h2 class="h2">For those who value the&nbsp;exceptional.</h2></div>
<div class="split-b"><p>We <span class="wide">work with private collectors and automotive specialists to </span>identify opportunities, approach owners discreetly and facilitate transactions with care.</p><p>The purchase price is <span class="wide">always </span>settled directly between buyer and seller.</p></div></div>
${columns([
    {label: '01 / Acquisition', title: 'Vehicle sourcing', href: '/our-services#vehicle-sourcing', text: 'Tailored searches for specific models, rare examples and off-market opportunities.'},
    {label: '02 / Representation', title: 'Private brokerage', href: '/our-services#private-brokerage', text: 'Discreet introductions, negotiations and assistance throughout the transaction.'},
    {label: '03 / Due diligence', title: 'Vehicle documentation', href: '/our-services#vehicle-documentation', text: 'Visual documentation and independent inspections by arrangement.'},
  ], 'services')}</section>`,
    editorial({cls: 'black independence', label: 'Independence by design', title: 'An independent approach to exceptional acquisitions.',
      body: `<p>At The Motorsport Lab, every engagement begins with a client’s individual requirements. We identify compelling opportunities, approach owners discreetly and coordinate the process from initial enquiry through to completion.</p>
<p>Our business is built on expertise, discretion and clearly defined mandates. Rather than operating as a conventional dealership, we represent the interests of our clients through an independent sourcing and brokerage model.</p>
<p>Our remuneration is agreed individually, either as a fixed fee or on a success-based basis upon completion of the transaction. We never receive or hold vehicle purchase funds. The purchase price is always settled directly between buyer and seller.</p>${CLOSING}${link('Our Approach', '/our-approach')}`}),
    enquire(),
  ].join('\n'),
};

const services = {
  path: '/our-services', title: 'Our Services',
  description: 'Vehicle sourcing, private brokerage, vehicle documentation and trade partnerships for collectors, dealers and specialists worldwide.',
  head: preload('services'),
  body: () => [
    hero({cls: 'inner', label: 'Our services', title: '<span>From first search</span> <span>to completion.</span>',
      lead: 'We act for private collectors, dealers and specialists, and can manage the entire process on their behalf.',
      image: 'services', credit: true, alt: 'An endurance racing prototype leaving a corner, seen from behind, with tyre barriers beyond'}),
    editorial({id: 'vehicle-sourcing', label: '01 / Vehicle Sourcing', title: 'A pursuit defined by your requirements.',
      body: `<p>Every search begins with a brief: the model, the specification, the history that matters and the terms on which you would wish to buy. From there we search internationally: within our own private database, across the open market and through discreet approaches to owners.</p>
<p>When a relevant vehicle is identified, we contact the owner or seller, gather the information available and assess it against your requirements. You are presented with the opportunities that merit your attention, together with any questions that remain open.</p>`}),
    editorial({id: 'private-brokerage', cls: 'ruled', label: '02 / Private Brokerage', title: 'Discretion throughout the transaction.',
      body: `<p>We help buyers and sellers reach the right counterparty. For an owner, this may mean a small number of considered introductions in place of a public listing. For a buyer, it may mean an approach made on their behalf.</p>
<p>We coordinate the dialogue, assist with negotiations and facilitate the transaction through to completion. Information about clients and vehicles is handled with discretion and shared only as agreed.</p>`}),
    editorial({id: 'vehicle-documentation', cls: 'ruled', label: '03 / Vehicle Documentation', title: 'Clarity before commitment.',
      body: `<p>By arrangement, we visit the vehicle in person and record its visible condition in detailed photographs, video and written observations. For a client on another continent, this gives a considered view of the car before travelling or proceeding further.</p>
<p>Visual documentation and technical inspection answer different questions, and we keep the two apart.</p>`,
      after: columns([
        {label: 'Carried out by us', title: 'Visual documentation', text: 'A record of visible condition on the day of the visit, in photographs, video and written observations.'},
        {label: 'Carried out by a specialist', title: 'Technical inspection', text: 'An independent examination by a separate specialist. We coordinate the appointment, which is quoted separately.'},
        {label: 'Stated with care', title: 'Condition and provenance', text: 'We make no representation as to condition, authenticity or history that has not been verified.'},
      ], 'text')}),
    editorial({id: 'trade-partnerships', cls: 'black', label: '04 / Professional &amp; Trade Partnerships', title: 'An extension of your acquisition capabilities.',
      body: `<p>We also work with dealers, brokers and other specialists as an external sourcing partner. We locate the vehicles your clients are asking for, open the conversation with the seller and document the car on site where required.</p>
<p>Your client relationships remain your own. We respect them, and agree from the outset how introductions and communication are to be handled.</p>${link('Discuss a partnership', '/private-enquiries?type=partnership')}`}),
    enquire(),
  ].join('\n'),
};

const STEPS = [
  ['Private Enquiry', 'Defining your requirements.', 'A conversation about the vehicle you are seeking, or the one you are considering parting with, and what matters most to you.'],
  ['Engagement', 'Agreeing the scope, specifications and commercial terms.', 'The mandate is set out in writing before any work begins.'],
  ['Global Sourcing', 'Identifying relevant opportunities and approaching owners.', 'We search the open market and make discreet approaches where a vehicle is not publicly offered.'],
  ['Qualification', 'Reviewing available information and establishing the suitability of each opportunity.', 'Documentation, history and specification are considered against your brief.'],
  ['Documentation &amp; Negotiation', 'Arranging visual documentation, independent inspections where agreed, and supporting negotiations.', 'You decide how to proceed, with the available facts in front of you.'],
  ['Completion', 'Direct settlement between buyer and seller.', 'We remain on hand until the transaction has been concluded.'],
];

const approach = {
  path: '/our-approach', title: 'Our Approach',
  description: 'How The Motorsport Lab works: individual mandates, written terms, agreed remuneration and direct settlement between buyer and seller.',
  body: () => [
    `<section class="masthead black"><div class="wrap split"><div class="split-a">${eyebrow('Our approach')}<h1><span>A considered</span> <span>process.</span></h1></div><div class="split-b"><p>Every engagement begins with a client’s individual requirements and follows a clear sequence, from the first conversation to direct settlement between buyer and seller.</p></div></div></section>`,
    `<section class="steps" aria-labelledby="steps-h"><div class="wrap"><h2 class="vh" id="steps-h">Six stages of an engagement</h2><ol>${STEPS.map(([t, s, d], i) => `<li><p class="eyebrow" aria-hidden="true">0${i + 1} /</p><h3>${t}</h3><div><p class="step-lead">${s}</p><p>${d}</p></div></li>`).join('')}</ol></div></section>`,
    editorial({cls: 'black independence', id: 'independence-by-design', label: 'Independence by design', title: 'An independent approach to exceptional acquisitions.',
      body: `<p>Our business is built on expertise, discretion and clearly defined mandates. Rather than operating as a conventional dealership, we represent the interests of our clients through an independent sourcing and brokerage model.</p>
<p>We do not hold stock, so there is no vehicle we need to place. Our attention stays with the brief we have been given and with the merits of each opportunity.</p>`}),
    `<section class="terms-of-work"><div class="wrap">
<article class="split"><div class="split-a">${eyebrow('The mandate')}<h2 class="h3">Agreed in writing, individually.</h2></div><div class="split-b"><p>No two engagements are alike. The scope, the specification and the commercial terms are set out in writing for each one, so that it is clear from the beginning what we have been asked to do and whom we represent.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('Our remuneration')}<h2 class="h3">A fixed fee, or one that follows success.</h2></div><div class="split-b"><p>Our remuneration is agreed for the individual engagement, either as a fixed fee or on a success-based basis upon completion of the transaction. It reflects the scope of the work and is always stated separately from the price of the vehicle.</p><p>Where travel is required, the cost is agreed beforehand and paid in advance. Independent inspections are quoted separately.</p></div></article>
<article class="split"><div class="split-a">${eyebrow('The purchase price')}<h2 class="h3">Settled directly between buyer and seller.</h2></div><div class="split-b"><p>The purchase price never passes through us. We do not receive, hold or forward funds intended for the vehicle itself. Buyer and seller settle with one another directly, on the terms they have agreed.</p><p>The arrangement is deliberate. It keeps our role clear, and it leaves no doubt as to what has been paid for the vehicle and what has been paid for our services.</p></div></article>
${CLOSING}</div></section>`,
    enquire(),
  ].join('\n'),
};

const about = {
  path: '/about', title: 'About',
  description: 'The Motorsport Lab is an independent automotive sourcing and brokerage specialist, based in Sweden and working internationally.',
  head: preload('about'),
  body: () => [
    hero({cls: 'inner', label: 'About', title: '<span>Based in Sweden.</span> <span>Engaged worldwide.</span>',
      lead: 'The Motorsport Lab is an independent specialist in automotive sourcing and brokerage.',
      image: 'about', credit: true, alt: 'A lone marshal at the edge of a circuit at night, lit by the headlights of an approaching car'}),
    editorial({label: 'The Motorsport Lab', title: 'A personal and professional undertaking.',
      body: `<p>We work with private collectors, dealers, established collections and other professionals in the search for rare and sought-after vehicles: historically significant collector cars, sports cars, hypercars and competition cars.</p>
<p>A significant car deserves to be understood before it changes hands. We take an interest in its engineering, its competition history and the care it has received, because these are the details on which a good decision rests.</p>
<p>Our business is one of representation, search and introduction. We work to individual mandates and do not trade from stock.</p>`,
      after: columns([
        {label: '01 / Discretion', title: 'In confidence', text: 'Enquiries, identities and vehicles are treated privately. Information is shared only as agreed.'},
        {label: '02 / Commitment', title: 'In person', text: 'Each mandate receives personal attention, from the first conversation through to completion.'},
        {label: '03 / Conduct', title: 'In writing', text: 'Scope and terms are documented, and anything that has not been verified is described as such.'},
      ], 'text')}),
    editorial({cls: 'black independence', label: 'Independence by design', title: 'A transparent arrangement.',
      body: `<p>Our remuneration is agreed individually and kept separate from the price of the vehicle. We never receive or hold vehicle purchase funds. The purchase price is always settled directly between buyer and seller.</p>${link('Our Approach', '/our-approach')}`}),
    enquire(),
  ].join('\n'),
};

const field = ({name, label, type = 'text', auto = '', required = false, wide = false, max = 160, area = false, mode = ''}) => `<div class="field${wide ? ' full' : ''}" data-field="${name}"><label for="f-${name}"><span data-label>${label}</span>${required ? '' : ' <span class="opt">(optional)</span>'}</label>
<p class="hint" id="h-${name}" hidden></p>${area ? `<textarea id="f-${name}" name="${name}" rows="6" maxlength="${max}" aria-describedby="h-${name} e-${name}"></textarea>` : `<input id="f-${name}" name="${name}" type="${type}" maxlength="${max}"${auto ? ` autocomplete="${auto}"` : ''}${mode ? ` inputmode="${mode}"` : ''}${required ? ' required' : ''} aria-describedby="h-${name} e-${name}">`}
<p class="error" id="e-${name}" hidden></p></div>`;
const TYPES = [['looking', 'I am looking for a vehicle.'], ['selling', 'I am considering selling a vehicle.'], ['partnership', 'I am interested in a professional partnership.']];

const enquiries = {
  path: '/private-enquiries', title: 'Private Enquiries', scripts: ['/assets/enquiry.js'],
  description: 'Begin a private conversation with The Motorsport Lab about acquiring a vehicle, considering a sale or exploring a professional partnership.',
  body: () => `<section class="masthead black"><div class="wrap split"><div class="split-a">${eyebrow('Private enquiries')}<h1><span>Let us begin</span> <span>a private</span> <span>conversation.</span></h1></div><div class="split-b"><p>Whether you are seeking a particular vehicle, considering a sale or exploring a professional partnership, we welcome your enquiry.</p><p><a class="mail" href="mailto:${company.email}">${company.email}</a></p></div></div></section>
<section class="enquiry"><div class="wrap">
<noscript><p class="notice">The enquiry form requires JavaScript. You are welcome to write to us directly at <a href="mailto:${company.email}">${company.email}</a>.</p></noscript>
<form id="enquiry" class="js-only" novalidate>
<fieldset class="paths"><legend class="eyebrow">Nature of your enquiry</legend><div class="paths-grid">${TYPES.map(([v, t], i) => `<label class="path"><input type="radio" name="type" value="${v}"><span class="path-in"><span class="eyebrow" aria-hidden="true">0${i + 1}</span><span class="path-t">${t}</span></span></label>`).join('')}</div></fieldset>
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

export default [home, services, approach, enquiries, about, privacy, terms, withdraw, notFound];
