// Server-rendered film pages (/film/<id>) and sitemap.xml, built from the live content so new films appear without a redeploy.
import {DIVISIONS} from '../../site/data.mjs';
const SITE = 'https://themotorsportlab.com';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const thumb = f => f.cover ? SITE + f.cover : `https://i.ytimg.com/vi/${f.yt}/hqdefault.jpg`;
export const describe = f => `${f.title} — ${/^[aeiou]/i.test(f.cat) ? 'an' : 'a'} ${f.cat} ${f.short ? 'short' : 'film'} from The Motorsport Lab. Independent motorsport analysis of strategy, engineering and the people behind the racing.`;
const card = f => `<a class="card" href="/film/${esc(f.id)}" data-film="${esc(f.id)}"><span class="still${f.short ? ' short' : ''}"><span class="fb"></span><img loading="lazy" src="${esc(thumb(f))}" alt=""><span class="pl"></span>${f.time ? `<em class="t">${esc(f.time)}</em>` : ''}</span><span class="sweep"></span><b>${esc(f.cat)}</b><strong>${esc(f.title)}</strong></a>`;

export function filmPage(shell, content, id) {
  const films = (content.films || []).filter(f => f.yt);
  const f = films.find(x => x.id === id);
  if (!f) return null;
  const url = `${SITE}/film/${f.id}`, desc = describe(f), img = thumb(f);
  const more = [...films.filter(x => x.id !== f.id && x.cat === f.cat), ...films.filter(x => x.id !== f.id && x.cat !== f.cat)].slice(0, 6);
  const ld = JSON.stringify({'@context': 'https://schema.org', '@type': 'VideoObject', name: f.title, description: desc, thumbnailUrl: [img], embedUrl: `https://www.youtube-nocookie.com/embed/${f.yt}`, contentUrl: `https://www.youtube.com/watch?v=${f.yt}`, url,
    ...(f.time ? {duration: 'PT' + f.time.split(':').reverse().map((v, i) => +v + ['S', 'M', 'H'][i]).reverse().join('')} : {}),
    publisher: {'@type': 'Organization', name: 'The Motorsport Lab', logo: {'@type': 'ImageObject', url: SITE + '/assets/tml-logo.png'}}}).replace(/</g, '\\u003c');
  const map = {TITLE: esc(f.title), DESC: esc(desc), URL: url, IMG: esc(img), LD: `<script type="application/ld+json">${ld}</script>`, CAT: esc(f.cat), TIME: f.time ? ' · ' + esc(f.time) : '',
    TITLEHTML: esc(f.title), TITLEATTR: esc(f.title), YT: esc(f.yt), SHORT: f.short ? ' short' : '', SHORT01: f.short ? '1' : '0', YTPATH: f.short ? 'shorts/' + esc(f.yt) : 'watch?v=' + esc(f.yt), MORE: more.map(card).join('')};
  return shell.replace(/\{\{([A-Z0-9]+)\}\}/g, (m, k) => k in map ? map[k] : m);
}

export function sitemap(content) {
  const pages = ['/', ...DIVISIONS.map(d => `/${d.id}.html`), '/work.html', '/insights.html', '/about.html', '/contact.html', '/shop.html', '/book.html', '/terms.html', '/refunds.html', '/privacy.html'];
  const day = (content.savedAt || new Date().toISOString()).slice(0, 10);
  const urls = [...pages.map(p => ({loc: SITE + p, pr: p === '/' ? '1.0' : p.match(/terms|refunds|privacy/) ? '0.3' : '0.9'})),
    ...(content.films || []).filter(f => f.yt).map(f => ({loc: `${SITE}/film/${f.id}`, pr: '0.7'}))];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(u.loc)}</loc><lastmod>${day}</lastmod><priority>${u.pr}</priority></url>`).join('\n')}\n</urlset>\n`;
}
