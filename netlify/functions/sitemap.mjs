import {sitemap} from '../lib/seo.mjs';
import {deps} from '../lib/deps.mjs';
export default async (req, context) => new Response(sitemap(await deps(context).content()), {headers: {'Content-Type': 'application/xml; charset=utf-8', 'Netlify-CDN-Cache-Control': 'public, max-age=3600'}});
export const config = {path: '/sitemap.xml'};
