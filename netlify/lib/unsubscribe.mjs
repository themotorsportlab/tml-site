// The newsletter has ended. Links in emails already sent must still let a subscriber remove their address.
export async function unsubscribe(req, {stores}) {
  const u = new URL(req.url), k = u.searchParams.get('k') || '', t = u.searchParams.get('t') || '';
  if (req.method !== 'GET') return new Response(null, {status: 410});
  if (u.searchParams.get('a') === 'out' && /^sub-[a-f0-9]{32}$/.test(k) && /^[a-f0-9]{32}$/.test(t)) {
    const sub = await stores.subs.get(k, {type: 'json'});
    if (sub?.token === t) await stores.subs.delete(k);
    return new Response('Your address has been removed. You will not receive further emails from The Motorsport Lab.', {headers: {'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store'}});
  }
  return new Response(null, {status: 303, headers: {Location: '/', 'Cache-Control': 'no-store'}});
}
