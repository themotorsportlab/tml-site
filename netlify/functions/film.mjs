import {filmPage} from '../lib/seo.mjs';
import {deps} from '../lib/deps.mjs';
let shell;
export default async (req, context) => {
  const id = decodeURIComponent(new URL(req.url).pathname.split('/')[2] || '');
  try {
    shell ??= await (await fetch(new URL('/assets/film-shell.html', req.url))).text();
    const html = filmPage(shell, await deps(context).content(), id);
    if (!html) return Response.redirect(new URL('/insights.html', req.url), 302);
    return new Response(html, {headers: {'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=0, must-revalidate', 'Netlify-CDN-Cache-Control': 'public, max-age=300, stale-while-revalidate=86400'}});
  } catch (err) { console.error('film page failed:', err?.message); return Response.redirect(new URL('/insights.html', req.url), 302); }
};
export const config = {path: '/film/*'};
