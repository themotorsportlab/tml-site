// Easier admin sign-in: passkeys (Face ID / Touch ID) and a one-time email link to the studio inbox.
import {randomBytes} from 'node:crypto';
import nodemailer from 'nodemailer';
import {generateRegistrationOptions, verifyRegistrationResponse, generateAuthenticationOptions, verifyAuthenticationResponse} from '@simplewebauthn/server';
import {mailConfig} from './mailer.mjs';

const KEYS = 'passkeys', TTL = 5 * 60 * 1000, LINK_TTL = 15 * 60 * 1000;
const b64 = u8 => Buffer.from(u8).toString('base64url');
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

export async function registerOptions(store, url) {
  const keys = await listKeys(store);
  const opts = await generateRegistrationOptions({rpName: 'The Motorsport Lab admin', rpID: url.hostname, userName: 'admin', userDisplayName: 'TML admin',
    userID: new TextEncoder().encode('tml-admin'), attestationType: 'none',
    excludeCredentials: keys.map(k => ({id: k.id, transports: k.transports})),
    authenticatorSelection: {residentKey: 'required', userVerification: 'required'}});
  return {options: opts, cid: await challenge(store, opts.challenge, 'reg')};
}
export async function register(store, url, body) {
  const expected = await takeChallenge(store, body.cid, 'reg');
  if (!expected) return {error: 'Tiden gick ut. Försök igen.'};
  let v;
  try { v = await verifyRegistrationResponse({response: body.response, expectedChallenge: expected, expectedOrigin: url.origin, expectedRPID: url.hostname, requireUserVerification: true}); }
  catch (err) { return {error: 'Kunde inte spara: ' + String(err?.message || err).slice(0, 120)}; }
  if (!v.verified) return {error: 'Kunde inte verifiera enheten.'};
  const c = v.registrationInfo.credential;
  const keys = await listKeys(store);
  if (keys.length >= 10) return {error: 'Max 10 enheter. Ta bort en först.'};
  keys.push({id: c.id, publicKey: b64(c.publicKey), counter: c.counter, transports: body.response?.response?.transports || [], name: String(body.name || 'Enhet').slice(0, 40), at: new Date().toISOString()});
  await saveKeys(store, keys);
  return {ok: true};
}
export async function loginOptions(store, url) {
  const opts = await generateAuthenticationOptions({rpID: url.hostname, userVerification: 'required', allowCredentials: []});
  return {options: opts, cid: await challenge(store, opts.challenge, 'auth')};
}
export async function login(store, url, body) {
  const expected = await takeChallenge(store, body.cid, 'auth');
  if (!expected) return {error: 'Tiden gick ut. Försök igen.'};
  const keys = await listKeys(store), k = keys.find(x => x.id === body.response?.id);
  if (!k) return {error: 'Den här enheten är inte tillagd. Logga in på annat sätt och lägg till Face ID under Inställningar.'};
  let v;
  try { v = await verifyAuthenticationResponse({response: body.response, expectedChallenge: expected, expectedOrigin: url.origin, expectedRPID: url.hostname, requireUserVerification: true,
    credential: {id: k.id, publicKey: u8(k.publicKey), counter: k.counter, transports: k.transports}}); }
  catch { return {error: 'Inloggningen kunde inte verifieras.'}; }
  if (!v.verified) return {error: 'Inloggningen kunde inte verifieras.'};
  k.counter = v.authenticationInfo.newCounter; k.used = new Date().toISOString();
  await saveKeys(store, keys);
  return {ok: true};
}
export async function removeKey(store, id) {
  await saveKeys(store, (await listKeys(store)).filter(k => k.id !== id));
  return {ok: true};
}

// One-time sign-in link, always sent to the studio's own address (never to an address from the request).
export async function sendLink(store, url, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) return {error: 'Mejl är inte inställt (SMTP saknas).'};
  const t = randomBytes(24).toString('hex');
  await store.setJSON('link-' + t, {exp: Date.now() + LINK_TTL});
  const link = `${url.origin}/api/admin/link?t=${t}`;
  try {
    await (transport || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}}))
      .sendMail({from: {name: 'TML admin', address: cfg.user}, to: cfg.notify, subject: 'Inloggningslänk till adminpanelen',
        text: `Tryck på länken för att logga in i adminpanelen. Den fungerar en gång och i 15 minuter:\n\n${link}\n\nHar du inte bett om den här länken kan du strunta i mejlet. Ingen kommer in utan att trycka på länken.`});
  } catch (err) { console.error('link mail failed', err?.message); return {error: 'Kunde inte skicka mejlet.'}; }
  return {ok: true, to: cfg.notify.replace(/^(.).*(@.*)$/, '$1…$2')};
}
export async function useLink(store, t) {
  if (!/^[a-f0-9]{48}$/.test(t || '')) return false;
  const r = await store.get('link-' + t, {type: 'json'});
  await store.delete('link-' + t);
  return !!r && r.exp > Date.now();
}
