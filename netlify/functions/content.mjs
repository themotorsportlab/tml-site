import {deps} from '../lib/deps.mjs';
export default async (req, context) => {
  // Discount codes stay private: the cart checks them through /api/code and the admin reads them after login.
  const {codes, ...content} = await deps(context).content();
  return Response.json(content, {headers: {'Cache-Control': 'no-cache'}});
};
export const config = {path: '/api/content'};
