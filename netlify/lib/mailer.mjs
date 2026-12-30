// Outgoing email from the company mailbox in Microsoft 365. See graph.mjs for the sending itself and for the settings in Netlify.
import {receipt, notice} from './email.mjs';
import {graphConfig, graphTransport, reason} from './graph.mjs';

export const CONTACT = 'daniel@themotorsportlab.com';
// Notifications always go to the company address. MS_SENDER names the mailbox that sends, by default the same one.
export function mailConfig(env) {
  const cfg = graphConfig(env, CONTACT);
  return cfg && {...cfg, replyTo: CONTACT, notify: CONTACT};
}
export const transportFor = (cfg, given) => given || graphTransport(cfg);
export const FROM = cfg => ({name: 'The Motorsport Lab', address: cfg.user});

// Sends one message and logs the outcome with the reference alone. True only when Exchange Online has accepted the message.
async function deliver(t, kind, ref, message) {
  try { const r = await t.sendMail(message); console.log(`mail accepted: ${kind} ${ref} ${r?.request || ''}`.trim()); return true; }
  catch (err) { console.error(`mail failed: ${kind} ${ref} ${reason(err)}`); return false; }
}

const TYPE = {looking: 'Söker bil', selling: 'Överväger att sälja', partnership: 'Professionellt samarbete'};
// The enquiry to the company mailbox, then a short receipt to the sender. Each is true only when that message has been accepted for delivery.
export async function enquiryMails(f, ref, env, transport, at = Date.now()) {
  const cfg = mailConfig(env);
  if (!cfg) { console.error(`mail failed: notification ${ref} not configured`); return {mailed: false, confirmed: false}; }
  const t = transportFor(cfg, transport);
  const rows = [['Referens', ref], ['Ärende', TYPE[f.type]], ['Namn', f.name], ['Företag', f.company], ['E-post', f.email], ['Telefon', f.phone], ['Bil', f.vehicle], ['Specifikation', f.spec], [f.type === 'selling' ? 'Förväntat pris' : 'Budget', f.price], ['Land/plats', f.location], ['Kontakt via', f.contact === 'phone' ? 'Telefon' : 'E-post']].filter(r => r[1]);
  const mailed = await deliver(t, 'notification', ref, {from: FROM(cfg), to: cfg.notify, replyTo: f.email, subject: `${TYPE[f.type]}: ${f.vehicle || f.company || f.name} (${ref})`, ...notice(f, ref, TYPE[f.type], rows.filter(r => !['Ärende', 'Bil'].includes(r[0]))),
      text: ['Ny förfrågan från themotorsportlab.com', '', ...rows.map(r => r.join(': ')), '', 'Övrig information:', f.message || '-', '', 'Svara på det här mejlet för att kontakta avsändaren. Förfrågan finns också på themotorsportlab.com/admin.'].join('\n')});
  if (!mailed) return {mailed, confirmed: false};
  return {mailed, confirmed: await deliver(t, 'confirmation', ref, {from: FROM(cfg), to: f.email, replyTo: cfg.replyTo, ...receipt(f, ref, at)})};
}

// Acknowledges a withdrawal from a former shop order on a durable medium, and notifies the company. The two are independent of one another.
// True only when the customer's own confirmation has been accepted for delivery.
export async function withdrawMails(f, ref, at, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) { console.error(`mail failed: withdrawal ${ref} not configured`); return false; }
  const when = new Date(at).toLocaleString('en-GB', {timeZone: 'Europe/Stockholm', dateStyle: 'long', timeStyle: 'short'}) + ' (Stockholm time)';
  const lines = [`Reference: ${ref}`, `Received: ${when}`, `Name: ${f.name}`, `Email: ${f.email}`, f.order && `Order: ${f.order}`, f.date && `Order date: ${f.date}`, f.what && `Withdrawing from: ${f.what}`, f.msg && `Message: ${f.msg}`].filter(Boolean);
  const t = transportFor(cfg, transport);
  const confirmed = await deliver(t, 'withdrawal-confirmation', ref, {from: FROM(cfg), to: f.email, replyTo: cfg.replyTo, subject: `We have received your withdrawal (${ref})`, text: ['We have received your notice of withdrawal. This email is your confirmation.', '', ...lines, '', 'Any refund due is made within 14 days, to the payment method you used.', '', 'The Motorsport Lab'].join('\n')});
  await deliver(t, 'withdrawal-notification', ref, {from: FROM(cfg), to: cfg.notify, replyTo: f.email, subject: `Ånger mottagen ${ref}${f.order ? ', order ' + f.order : ''}`, text: [`En kund från den tidigare webbshoppen har använt ångerformuläret. ${confirmed ? 'Kunden har fått en bekräftelse.' : 'Bekräftelsen till kunden kunde inte skickas, så skicka den själv.'}`, '', ...lines, '', 'Att göra: återbetala inom 14 dagar i Stripe. Hade arbetet påbörjats får en skälig del dras av.'].join('\n')});
  return confirmed;
}

// What the owner can do about the most likely faults, in the language of the admin page.
const ADVICE = {
  AADSTS7000222: 'Klienthemligheten har gått ut. Skapa en ny i Entra och byt MS_CLIENT_SECRET i Netlify.', AADSTS7000215: 'Fel klienthemlighet. Kontrollera MS_CLIENT_SECRET i Netlify.',
  AADSTS700016: 'Appen finns inte i er Microsoft 365. Kontrollera MS_CLIENT_ID.', AADSTS90002: 'Okänd organisation. Kontrollera MS_TENANT_ID.',
  ErrorAccessDenied: 'Appen får inte skicka från den här postlådan. Kontrollera att Mail.Send är beviljad i Entra.', ErrorInvalidUser: 'Postlådan finns inte. Kontrollera MS_SENDER.',
};
export async function testMail(env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) return {ok: false, error: 'Microsoft 365 är inte inställt. Kontrollera MS_TENANT_ID, MS_CLIENT_ID och MS_CLIENT_SECRET i Netlify.'};
  try {
    await transportFor(cfg, transport).sendMail({from: FROM(cfg), to: cfg.notify, subject: 'Testmejl från hemsidan', text: `Det här är ett testmejl från adminsidan. Förfrågningar från webbplatsen skickas till ${cfg.notify}.`});
    return {ok: true, to: cfg.notify};
  } catch (err) {
    console.error(`mail failed: test ${reason(err)}`);
    return {ok: false, error: ADVICE[err?.code] || `Mejlet kunde inte skickas (${reason(err)}).`};
  }
}
