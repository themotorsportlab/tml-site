// Shared building blocks: every page is assembled from these components.
import {readFileSync} from 'node:fs';

export const SITE = 'https://themotorsportlab.com';
export const company = JSON.parse(readFileSync(new URL('./company.json', import.meta.url), 'utf8'));
// The addresses of the people behind the firm, one per line. They are listed in company.json.
export const mails = () => `<span class="mails">${company.people.map(p => `<a class="mail" href="mailto:${p.email}">${p.email}</a>`).join('')}</span>`;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

// The supplied wordmarks are used as delivered. Only the empty margin around them is trimmed, through the viewBox; every path is untouched.
const INK = '375.75 291.5 848.5 186';
export const trimmed = svg => svg.replace(/width="1000" height="300" viewBox="[^"]+"/, `width="848.5" height="186" viewBox="${INK}"`);
export const logo = (tone, cls = 'logo') => `<img class="${cls}" src="/assets/brand/wordmark-${tone}.svg" width="279" height="61" alt="The Motorsport Lab, Automotive Sourcing &amp; Brokerage">`;

export const arrow = '<svg class="arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false"><path d="M.7 11.3 11 1M.5 1H11v10.6" fill="none" stroke="currentColor" stroke-width="1.35"/></svg>';
export const button = (label, href, cls = '') => `<a class="btn ${cls}" href="${href}"><span>${label}</span>${arrow}</a>`;
export const link = (label, href) => `<a class="textlink" href="${href}"><span>${label}</span>${arrow}</a>`;
export const eyebrow = (text, tag = 'p') => `<${tag} class="eyebrow">${text}</${tag}>`;

// Widths, height of the largest, and the width shown. The home photograph is wider than its frame, so it is drawn wider than the column.
const COLUMN = '(min-width:1000px) 58vw, 100vw';
const SIZES = {garage: [[640, 960, 1280, 1920, 2560], 1280, '(min-width:1000px) 100vw, 133vw'],
  hero: [[640, 960, 1280, 1920, 2560], 1440, '(min-width:1000px) 71vw, 122vw'], services: [[640, 960, 1280, 2000], 1317, COLUMN], about: [[640, 960, 1280, 2000], 1159, COLUMN]};
export function picture(name, alt, {eager = false, sizes = SIZES[name][2]} = {}) {
  const [widths, h] = SIZES[name], max = widths.at(-1);
  const set = ext => widths.map(w => `/assets/img/${name}-${w}.${ext} ${w}w`).join(', ');
  return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="/assets/img/${name}-${max}.jpg" width="${max}" height="${h}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></picture>`;
}
export const preload = name => `<link rel="preload" as="image" type="image/avif" imagesrcset="${SIZES[name][0].map(w => `/assets/img/${name}-${w}.avif ${w}w`).join(', ')}" imagesizes="${SIZES[name][2]}" fetchpriority="high">`;

// The photograph sits on a layer of its own, which moves a little slower than the page. On the front page that layer also carries the headlamp:
// darkness, the beam on the floor, the bloom and the lens.
const LAMP = '<div class="lamp" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
export const depth = (photo, lamp = false) => `<div class="depth">${photo}${lamp ? LAMP : ''}</div>`;

// Black panel and photograph, the opening composition of the design reference.
export const hero = ({label, title, lead, cta = '', image, alt, credit = '', cls = '', lamp = false}) => `<section class="hero ${cls}">
<div class="hero-panel"><div class="hero-text">${eyebrow(label)}
<h1>${title}</h1>
<p class="lead">${lead}</p>${cta}</div></div>
<figure class="hero-image">${depth(picture(image, alt, {eager: true}), lamp)}<figcaption>${credit ? `<a href="/terms#photography">Illustrative imagery</a>` : 'Illustrative imagery'}</figcaption></figure>
</section>`;

// Eyebrow and headline to the left, running text to the right.
export const editorial = ({label, title, body, id = '', cls = '', tag = 'h2', after = '', motion = 'data-rise'}) => `<section class="editorial ${cls}"${id ? ` id="${id}"` : ''}><div class="wrap split">
<div class="split-a">${label ? eyebrow(label) : ''}<${tag} class="h2" ${motion}>${title}</${tag}></div>
<div class="split-b">${body}</div>
</div>${after}</section>`;

// Three ruled columns, as in the services row of the reference.
export const columns = (items, cls = '') => `<div class="wrap"><div class="columns ${cls}">${items.map(i => `<div class="column">${i.label ? eyebrow(i.label) : ''}<h3 data-rise>${i.href ? `<a href="${i.href}">${i.title}</a>` : i.title}</h3><p>${i.text}</p></div>`).join('')}</div></div>`;

export const enquire = ({title = 'Let us begin a private conversation.', text = 'Whether you are seeking a particular vehicle, considering a sale or exploring a professional partnership, we welcome your enquiry.'} = {}) => editorial({
  label: 'Confidential consultation', title, cls: 'contact',
  body: `<p>${text}</p><div class="contact-row">${button('Private Enquiries', '/private-enquiries')}${mails()}</div>`,
});

const NAV = [['Our Services', '/our-services'], ['Our Approach', '/our-approach'], ['Discretion', '/discretion'], ['Private Enquiries', '/private-enquiries']];
const FOOT = [['Our Services', '/our-services'], ['Our Approach', '/our-approach'], ['Discretion', '/discretion'], ['Private Enquiries', '/private-enquiries'], ['About', '/about']];
const cur = (href, path) => href === path ? ' aria-current="page"' : '';

const header = path => `<a class="skip" href="#main">Skip to content</a>
<header class="header"><a class="home" href="/"${cur('/', path)}>${logo('black')}</a>
<nav class="nav" aria-label="Main">${NAV.map(([t, h], i) => i < NAV.length - 1 ? `<a href="${h}"${cur(h, path)}>${t}</a>` : `<a class="nav-btn" href="${h}"${cur(h, path)}><span>${t}</span>${arrow}</a>`).join('')}</nav>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
<noscript><a class="menu-btn" href="#footer-nav">Menu</a></noscript></header>
<div class="menu" id="menu" hidden><nav aria-label="Mobile">${[...NAV, ['About', '/about']].map(([t, h]) => `<a href="${h}"${cur(h, path)}><span>${t}</span></a>`).join('')}</nav>
<p class="menu-mails">${company.people.map(p => `<a href="mailto:${p.email}">${p.email}</a>`).join('')}</p></div>`;

const footer = path => `<footer class="footer"><div class="wrap footer-grid">
<div class="footer-brand"><a href="/" aria-label="The Motorsport Lab, home">${logo('white')}</a>
<p>The Motorsport Lab<br>Automotive Sourcing &amp; Brokerage<br>Based in Sweden. Operating worldwide.</p></div>
<nav id="footer-nav" class="footer-nav" aria-label="Footer">${FOOT.map(([t, h]) => `<a href="${h}"${cur(h, path)}>${t}</a>`).join('')}</nav>
<div class="footer-contact">${mails()}</div>
</div><div class="wrap footer-base"><p>&copy; ${new Date().getUTCFullYear()} The Motorsport Lab</p><p><a href="/privacy-policy"${cur('/privacy-policy', path)}>Privacy Policy</a><a href="/terms"${cur('/terms', path)}>Terms</a></p></div></footer>`;

// The opening of the front page: a garage door with the wordmark, light beneath it, that lifts to show the car.
const door = `<div class="door" aria-hidden="true"><i></i><i></i><i></i><i></i>${logo('white')}</div>\n`;

export function page({path, title, description, body, head = '', scripts = [], opening = false, index = true, cls = '', image = '/assets/brand/og.jpg', schema = null}) {
  const url = SITE + (path === '/' ? '/' : path), full = path === '/' ? title : `${title} | The Motorsport Lab`;
  return `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">${index ? `
<link rel="canonical" href="${url}"><meta name="robots" content="index,follow,max-image-preview:large">` : '<meta name="robots" content="noindex,follow">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="The Motorsport Lab"><meta property="og:locale" content="en_GB">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}${image}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="The Motorsport Lab, Automotive Sourcing &amp; Brokerage">
${path === '/' ? '<meta name="google-site-verification" content="cnLcVUgSWdFfi4ozC17R41ygVlaj3bo21MYXZpDQkn8">' : ''}<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(full)}"><meta name="twitter:description" content="${esc(description)}"><meta name="twitter:image" content="${SITE}${image}"><meta name="twitter:image:alt" content="The Motorsport Lab, Automotive Sourcing &amp; Brokerage">
<meta name="theme-color" content="#ffffff"><meta name="color-scheme" content="light">
<link rel="icon" href="/assets/brand/icon-192.png" type="image/png" sizes="192x192"><link rel="icon" href="/favicon.ico" sizes="48x48"><link rel="icon" href="/assets/brand/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/assets/brand/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
<link rel="preload" href="/assets/fonts/bodoni-moda-400.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/assets/fonts/dm-sans-400.woff2" as="font" type="font/woff2" crossorigin>
${head}<script src="/assets/motion.js"></script>${opening ? '<script src="/assets/intro.js"></script>' : ''}<link rel="stylesheet" href="/assets/site.css">${schema ? `
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>` : ''}
<script src="/assets/site.js" defer></script><script src="/assets/visit.js" defer></script>${scripts.map(s => `<script src="${s}" defer></script>`).join('')}
</head><body class="${cls}">
${opening ? door : ''}${header(path)}
<main id="main" tabindex="-1">
${body}
</main>
${footer(path)}
</body></html>
`;
}
