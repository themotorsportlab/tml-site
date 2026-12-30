// Easier admin sign-in: passkeys (Face ID / Touch ID) and a one-time email link to the company mailbox.
import {randomBytes} from 'node:crypto';
import {generateAuthenticationOptions, verifyAuthenticationResponse} from '@simplewebauthn/server';
import {mailConfig, transportFor, FROM} from './mailer.mjs';
import {reason} from './graph.mjs';

const KEYS = 'passkeys', TTL = 5 * 60 * 1000, LINK_TTL = 15 * 60 * 1000;
const u8 = s => new Uint8Array(Buffer.from(s, 'base64url'));
export const listKeys = async store => (await store.get(KEYS, {type: 'json'})) || [];
const saveKeys = (store, keys) => store.setJSON(KEYS, keys);

async function challenge(store, value, kind) {
  const id = randomBytes(16).toString('hex');
  await store.setJSON('chal-' + id, {value, kind, exp: Date.now() + TTL});
  return id;
}
async function takeChallenge(store, id, kind) {
  if (!/^[a-f0-9]{32}$/.test(id || '')) return null;
  const c = await store.get('chal-' + id, {type: 'json'});
  await store.delete('chal-' + id);
  return c && c.kind === kind && c.exp > Date.now() ? c.value : null;
}

export async function loginOptions(store, url) {
  const opts = await generateAuthenticationOptions({rpID: url.hostname, userVerification: 'required', allowCredentials: []});
  return {options: opts, cid: await challenge(store, opts.challenge, 'auth')};
}
export async function login(store, url, body) {
  const expected = await takeChallenge(store, body.cid, 'auth');
  if (!expected) return {error: 'Tiden gick ut. Försök igen.'};
  const keys = await listKeys(store), k = keys.find(x => x.id === body.response?.id);
  if (!k) return {error: 'Den här enheten är inte tillagd. Logga in med lösenord eller länk i stället.'};
  let v;
  try { v = await verifyAuthenticationResponse({response: body.response, expectedChallenge: expected, expectedOrigin: url.origin, expectedRPID: url.hostname, requireUserVerification: true,
    credential: {id: k.id, publicKey: u8(k.publicKey), counter: k.counter, transports: k.transports}}); }
  catch { return {error: 'Inloggningen kunde inte verifieras.'}; }
  if (!v.verified) return {error: 'Inloggningen kunde inte verifieras.'};
  k.counter = v.authenticationInfo.newCounter; k.used = new Date().toISOString();
  await saveKeys(store, keys);
  return {ok: true};
}

// One-time sign-in link, always sent to the company's own address (never to an address from the request).
export async function sendLink(store, url, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) return {error: 'Mejl är inte inställt i Netlify.'};
  const t = randomBytes(24).toString('hex');
  await store.setJSON('link-' + t, {exp: Date.now() + LINK_TTL});
  const link = `${url.origin}/api/admin/link?t=${t}`;
  try {
    await transportFor(cfg, transport)
      .sendMail({from: FROM(cfg), to: cfg.notify, subject: 'Inloggningslänk till adminpanelen',
        text: `Tryck på länken för att logga in i adminpanelen. Den fungerar en gång och i 15 minuter:\n\n${link}\n\nHar du inte bett om den här länken kan du strunta i mejlet. Ingen kommer in utan att trycka på länken.`});
  } catch (err) { console.error(`mail failed: sign-in-link ${reason(err)}`); return {error: 'Kunde inte skicka mejlet.'}; }
  return {ok: true, to: cfg.notify.replace(/^(.).*(@.*)$/, '$1…$2')};
}
export async function useLink(store, t) {
  if (!/^[a-f0-9]{48}$/.test(t || '')) return false;
  const r = await store.get('link-' + t, {type: 'json'});
  await store.delete('link-' + t);
  return !!r && r.exp > Date.now();
}
