import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  const content = await deps(context).content();
  return Response.json(content, {headers: {'Cache-Control': 'no-cache'}});
};
export const config = {path: '/api/content'};
