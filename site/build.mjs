// Builds the public website into dist/. Run with `npm run build`.
import {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {page, trimmed, company, SITE} from './lib.mjs';
import pages from './pages.mjs';
import {outstanding} from './check.mjs';

const root = new URL('../', import.meta.url).pathname, out = root + 'dist/';
// Production is only built once every item has been confirmed, or once the owner has decided to publish with items still open
// (publishedWithOpenItems, a date). Previews always build, and mark what is missing.
const open = outstanding(company);
if (open.length) {
  console.log('Awaiting review before publication:\n' + open.map(o => '  - ' + o).join('\n'));
  if (process.env.CONTEXT === 'production' && !company.publishedWithOpenItems) { console.error('Production build stopped. See site/company.json.'); process.exit(1); }
}

rmSync(out, {recursive: true, force: true});
mkdirSync(out, {recursive: true});
cpSync(root + 'site/static', out, {recursive: true});
for (const [tone, file] of [['black', 'TML-Black-Wordmark.svg'], ['white', 'TML-White-Wordmark.svg']]) writeFileSync(`${out}assets/brand/wordmark-${tone}.svg`, trimmed(readFileSync(`${root}site/static/assets/brand/${file}`, 'utf8')));
for (const p of pages) writeFileSync(out + (p.path === '/' ? 'index' : p.path.slice(1)) + '.html', page({...p, body: p.body()}));

const today = new Date().toISOString().slice(0, 10);
const urls = pages.filter(p => p.index !== false).map(p => `<url><loc>${SITE}${p.path}</loc><lastmod>${today}</lastmod></url>`);
writeFileSync(out + 'sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
writeFileSync(out + 'robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`);
writeFileSync(out + 'site.webmanifest', JSON.stringify({name: 'The Motorsport Lab', short_name: 'The Motorsport Lab', start_url: '/', display: 'browser', background_color: '#ffffff', theme_color: '#ffffff', icons: [{src: '/assets/brand/icon-512.png', sizes: '512x512', type: 'image/png'}]}, null, 1));
console.log(`Built ${pages.length} pages into dist/`);
