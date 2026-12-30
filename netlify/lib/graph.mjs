// Sends mail as one Microsoft 365 mailbox through Microsoft Graph, signed in as a dedicated Entra application (OAuth 2.0 client credentials).
// The application has no Graph permission in Entra. Exchange Online grants it "Application Mail.Send" for the sending mailbox alone (RBAC for Applications).
// The credentials are read from Netlify's environment on the server. Nothing here logs an address, a message, a token or the secret.
import nodemailer from 'nodemailer';

const GUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, ADDRESS = /^[^\s@<>",;/]{1,64}@[^\s@<>",;/]{1,190}\.[a-z]{2,}$/i;
const value = v => String(v ?? '').trim();
const plain = v => String(v ?? '').replace(/[^\w.-]/g, '').slice(0, 60);
const pause = ms => new Promise(r => setTimeout(r, ms));

export function graphConfig(env, sender) {
  const cfg = {tenant: value(env.MS_TENANT_ID), client: value(env.MS_CLIENT_ID), secret: value(env.MS_CLIENT_SECRET), user: value(env.MS_SENDER) || sender};
  return GUID.test(cfg.tenant) && GUID.test(cfg.client) && cfg.secret && ADDRESS.test(cfg.user) ? cfg : null;
}

// What went wrong, reduced to what is safe to log: the step, the HTTP status, Microsoft's error code and the request id used for tracing.
export class MailError extends Error {
  constructor(step, status, code, request) { super([step, status, plain(code), plain(request)].filter(Boolean).join(' ')); Object.assign(this, {step, status, code: plain(code), request: plain(request)}); }
}
export const reason = err => err instanceof MailError ? err.message : plain(err?.name) || 'unknown';

async function call(fetcher, step, url, init, ms) {
  try { return await fetcher(url, {...init, redirect: 'error', signal: AbortSignal.timeout(ms)}); }
  catch (err) { throw new MailError(step, 0, err?.name === 'TimeoutError' ? 'timeout' : 'network'); }
}

let kept = null; // the access token, in this function instance's memory only
async function token(cfg, fetcher, now) {
  const id = [cfg.tenant, cfg.client, cfg.secret].join('\n');
  if (kept?.id === id && kept.until > now) return kept.token;
  kept = null;
  const r = await call(fetcher, 'token', `https://login.microsoftonline.com/${cfg.tenant}/oauth2/v2.0/token`, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: new URLSearchParams({grant_type: 'client_credentials', client_id: cfg.client, client_secret: cfg.secret, scope: 'https://graph.microsoft.com/.default'}).toString()}, 5000);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new MailError('token', r.status, j.error_codes?.[0] ? 'AADSTS' + j.error_codes[0] : j.error, j.trace_id);
  kept = {id, token: j.access_token, until: now + Math.max(0, (Number(j.expires_in) || 0) - 300) * 1000};
  return kept.token;
}

// The complete message is composed here, so that the design, the inline picture, the plain-text part and Reply-To are the same as before.
const composer = nodemailer.createTransport({streamTransport: true, buffer: true, newline: 'windows'});

export const graphTransport = (cfg, fetcher = fetch) => ({
  // Resolves when Exchange Online has accepted the message (202) and rejects in every other case.
  async sendMail(message) {
    const body = (await composer.sendMail(message)).message.toString('base64');
    const post = async () => call(fetcher, 'send', `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(cfg.user)}/sendMail`, {method: 'POST', headers: {Authorization: 'Bearer ' + await token(cfg, fetcher, Date.now()), 'Content-Type': 'text/plain'}, body}, 8000);
    let r = await post();
    // Tried once more only where Microsoft states that the message was not taken, so that no one receives it twice.
    if (r.status === 401) { kept = null; r = await post(); }
    else if (r.status === 429 && Number(r.headers.get('retry-after') ?? 1) <= 3) { await pause(Number(r.headers.get('retry-after') ?? 1) * 1000); r = await post(); }
    if (r.status !== 202) { const j = await r.json().catch(() => ({})); throw new MailError('send', r.status, j.error?.code, r.headers.get('request-id')); }
    return {request: plain(r.headers.get('request-id'))};
  },
});
