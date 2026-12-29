// Outgoing email through the company mailbox. SMTP_USER and SMTP_PASS are set in Netlify and never reach the browser.
import nodemailer from 'nodemailer';

export const CONTACT = 'daniel@themotorsportlab.com';
export function mailConfig(env) {
  const user = (env.SMTP_USER || '').trim(), pass = env.SMTP_PASS || '';
  if (!user || !pass) return null;
  return {host: (env.SMTP_HOST || 'smtp.porkbun.com').trim(), port: Number(env.SMTP_PORT || 587), user, pass, replyTo: CONTACT, notify: (env.ENQUIRY_NOTIFY || CONTACT).trim()};
}
export const transportFor = (cfg, given) => given || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, requireTLS: cfg.port !== 465, auth: {user: cfg.user, pass: cfg.pass}, connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 8000});
const FROM = cfg => ({name: 'The Motorsport Lab', address: cfg.user});

const TYPE = {looking: 'Söker bil', selling: 'Överväger att sälja', partnership: 'Professionellt samarbete'};
// The enquiry to the company mailbox, then a short receipt to the sender. True only when the enquiry itself has been accepted for delivery.
// The receipt repeats no free text, so the form cannot be used to send messages to strangers.
export async function enquiryMails(f, ref, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) { console.warn('enquiry mail skipped: SMTP not configured'); return false; }
  const t = transportFor(cfg, transport);
  const rows = [['Referens', ref], ['Ärende', TYPE[f.type]], ['Namn', f.name], ['Företag', f.company], ['E-post', f.email], ['Telefon', f.phone], ['Bil', f.vehicle], ['Årsmodell/specifikation', f.spec], [f.type === 'selling' ? 'Förväntat pris' : 'Budget', f.price], ['Land/plats', f.location], ['Vill bli kontaktad via', f.contact === 'phone' ? 'Telefon' : 'E-post']].filter(r => r[1]);
  try {
    await t.sendMail({from: FROM(cfg), to: cfg.notify, replyTo: f.email, subject: `${TYPE[f.type]}: ${f.vehicle || f.company || f.name} (${ref})`,
      text: ['Ny förfrågan från themotorsportlab.com', '', ...rows.map(r => r.join(': ')), '', 'Övrig information:', f.message || '-', '', 'Svara på det här mejlet för att kontakta avsändaren. Förfrågan finns också på themotorsportlab.com/admin.'].join('\n')});
  } catch (err) { console.error('enquiry mail failed:', err?.message); return false; }
  try {
    await t.sendMail({from: FROM(cfg), to: f.email, replyTo: cfg.replyTo, subject: `Your enquiry to The Motorsport Lab (${ref})`,
      text: ['Thank you for contacting The Motorsport Lab.', '', 'Your enquiry has reached us and will be treated in confidence. We will reply personally.', '', `Reference: ${ref}`, '', 'Should you wish to add anything in the meantime, you are welcome to reply to this email.', '', 'The Motorsport Lab', 'Automotive Sourcing & Brokerage', 'https://themotorsportlab.com'].join('\n')});
  } catch (err) { console.error('enquiry receipt failed:', err?.message); }
  return true;
}

// Acknowledges a withdrawal from a former shop order on a durable medium, and notifies the company.
export async function withdrawMails(f, ref, at, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) { console.warn('withdraw mail skipped: SMTP not configured'); return false; }
  const when = new Date(at).toLocaleString('en-GB', {timeZone: 'Europe/Stockholm', dateStyle: 'long', timeStyle: 'short'}) + ' (Stockholm time)';
  const lines = [`Reference: ${ref}`, `Received: ${when}`, `Name: ${f.name}`, `Email: ${f.email}`, f.order && `Order: ${f.order}`, f.date && `Order date: ${f.date}`, f.what && `Withdrawing from: ${f.what}`, f.msg && `Message: ${f.msg}`].filter(Boolean);
  try {
    const t = transportFor(cfg, transport);
    await t.sendMail({from: FROM(cfg), to: f.email, replyTo: cfg.replyTo, subject: `We have received your withdrawal (${ref})`, text: ['We have received your notice of withdrawal. This email is your confirmation.', '', ...lines, '', 'Any refund due is made within 14 days, to the payment method you used.', '', 'The Motorsport Lab'].join('\n')});
    await t.sendMail({from: FROM(cfg), to: cfg.notify, replyTo: f.email, subject: `Ånger mottagen ${ref}${f.order ? ', order ' + f.order : ''}`, text: ['En kund från den tidigare webbshoppen har använt ångerformuläret. Kunden har fått en bekräftelse.', '', ...lines, '', 'Att göra: återbetala inom 14 dagar i Stripe. Hade arbetet påbörjats får en skälig del dras av.'].join('\n')});
    return true;
  } catch (err) { console.error('withdraw mail failed:', err?.message); return false; }
}

export async function testMail(env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) return {ok: false, error: 'SMTP_USER eller SMTP_PASS saknas i Netlify.'};
  try {
    await transportFor(cfg, transport).sendMail({from: FROM(cfg), to: cfg.notify, subject: 'Testmejl från hemsidan', text: `Det här är ett testmejl från adminsidan. Förfrågningar från webbplatsen skickas till ${cfg.notify}.`});
    return {ok: true, to: cfg.notify};
  } catch (err) {
    const auth = /auth|535|credential|password|login/i.test(String(err?.message) + String(err?.code));
    return {ok: false, error: auth ? `Fel lösenord eller användarnamn för ${cfg.user}. Kontrollera SMTP_PASS i Netlify.` : 'Mejlet kunde inte skickas: ' + String(err?.message || err).slice(0, 160)};
  }
}
