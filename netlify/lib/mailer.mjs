// Order confirmation e-mails, sent once per paid checkout through the studio's own
// mailbox (Porkbun SMTP). Needs SMTP_USER and SMTP_PASS in Netlify; without them it does nothing.
import nodemailer from 'nodemailer';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const money = (minor, cur) => { const c = String(cur).toUpperCase(), d = minor % 100 ? 2 : 0; return new Intl.NumberFormat('en-GB', {style: 'currency', currency: c, currencyDisplay: ['SEK', 'NOK', 'DKK'].includes(c) ? 'code' : 'symbol', minimumFractionDigits: d, maximumFractionDigits: d}).format(minor / 100); };
export const orderRef = id => 'TML-' + String(id).slice(-8).toUpperCase();

export function mailConfig(env) {
  const user = (env.SMTP_USER || '').trim(), pass = env.SMTP_PASS || '';
  if (!user || !pass) return null;
  return {
    host: (env.SMTP_HOST || 'smtp.porkbun.com').trim(), port: Number(env.SMTP_PORT || 587), user, pass,
    replyTo: (env.MAIL_REPLY_TO || 'info@themotorsportlab.com').trim(),
    notify: (env.MAIL_NOTIFY || 'info@themotorsportlab.com').trim(),
  };
}

// Builds the customer e-mail (subject, text, html) from a paid Checkout Session and its line items.
export function confirmation(session, items, cfg) {
  const ref = orderRef(session.id);
  const first = String(session.customer_details?.name || '').trim().split(/\s+/)[0];
  const rows = items.map(i => ({name: String(i.description || '').replace(/\s*\(−\d+%\)$/, ''), qty: i.quantity, total: money(i.amount_total, session.currency)}));
  const total = money(session.amount_total, session.currency);
  const subject = `Order confirmed – ${ref} · The Motorsport Lab`;
  const steps = [
    ['We’ll be in touch within 24 hours', 'You’ll get a personal email from us to agree the brief: your race or series, dates, style and deadline.'],
    ['Send us your material', 'Reply to this email with your footage, photos, results and approved logos — or a link to them (WeTransfer, Google Drive, Dropbox).'],
    ['We create, you approve', 'We get to work as soon as the brief is agreed and we have your material. Nothing is published before you’ve approved it.'],
  ];
  const text = [
    `Hi${first ? ' ' + first : ''},`, '',
    'Thank you for your order — payment received.', '',
    `Order ${ref}`, ...rows.map(r => `  ${r.qty} × ${r.name} — ${r.total}`), `  Total paid: ${total}`, '',
    'What happens now', ...steps.map((s, i) => `${i + 1}. ${s[0]}. ${s[1]}`), '',
    `Questions? Just reply to this email or write to ${cfg.replyTo}.`, '',
    'Terms: https://themotorsportlab.com/terms.html', 'Refund & withdrawal policy: https://themotorsportlab.com/refunds.html', 'Withdraw from this purchase: https://themotorsportlab.com/withdraw.html', 'You asked us to start right away: your 14-day right of withdrawal ends once the service is fully delivered, and if you withdraw before that you pay for the work done so far.', '',
    'Daniel', 'The Motorsport Lab', 'https://themotorsportlab.com',
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#fff1de;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#1f191a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff1de;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:6px;overflow:hidden">
<tr><td style="background:#130f10;padding:22px 28px;font:italic 800 26px/1 Arial,sans-serif;color:#fff1de;letter-spacing:-.5px">TML<span style="color:#ff925e">/</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#b84a1a;font-weight:700">Order confirmed</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2">Thank you${first ? ', ' + esc(first) : ''}!</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#444">Your payment has been received. Here’s what you ordered and what happens next.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e0d6;border-bottom:1px solid #e6e0d6;margin-bottom:24px">
<tr><td colspan="2" style="padding:12px 0 6px;font-size:12px;color:#888">Order ${esc(ref)}</td></tr>
${rows.map(r => `<tr><td style="padding:6px 0;font-size:15px">${r.qty} × ${esc(r.name)}</td><td align="right" style="padding:6px 0;font-size:15px">${esc(r.total)}</td></tr>`).join('')}
<tr><td style="padding:10px 0 12px;font-size:15px;font-weight:700">Total paid</td><td align="right" style="padding:10px 0 12px;font-size:15px;font-weight:700">${esc(total)}</td></tr>
</table>
<p style="margin:0 0 12px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#888;font-weight:700">What happens now</p>
${steps.map((s, i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px"><tr><td valign="top" width="34" style="font:700 13px monospace;color:#b84a1a;padding-top:2px">0${i + 1}</td><td style="font-size:15px;line-height:1.5"><b>${esc(s[0])}</b><br><span style="color:#555">${esc(s[1])}</span></td></tr></table>`).join('')}
<p style="margin:20px 0 0;font-size:15px;line-height:1.6;color:#444">Questions? Just reply to this email or write to <a href="mailto:${esc(cfg.replyTo)}" style="color:#b84a1a">${esc(cfg.replyTo)}</a>.</p>
<p style="margin:20px 0 0;font-size:15px;line-height:1.5">Daniel<br><span style="color:#888">The Motorsport Lab</span></p>
</td></tr>
<tr><td style="padding:0 28px 24px;font-size:12px;line-height:1.6;color:#888">You asked us to start right away. Your 14-day right of withdrawal ends once the service is fully delivered; if you withdraw before that, you pay for the work done so far. <a href="https://themotorsportlab.com/terms.html" style="color:#888">Terms</a> · <a href="https://themotorsportlab.com/refunds.html" style="color:#888">Refund &amp; withdrawal policy</a> · <a href="https://themotorsportlab.com/withdraw.html" style="color:#888">Withdraw from this purchase</a></td></tr>
<tr><td style="background:#130f10;padding:16px 28px;font-size:12px;color:#b8ab9c"><a href="https://themotorsportlab.com" style="color:#b8ab9c">themotorsportlab.com</a></td></tr>
</table></td></tr></table></body></html>`;
  return {subject, text, html, ref};
}

// Sends the customer confirmation and a short "new order" note to the studio. Never throws.
export async function sendOrderMails(session, {stripe, env, transport, items: known}) {
  const cfg = mailConfig(env);
  const to = session.customer_details?.email;
  if (!cfg || !to) { if (!cfg) console.warn('order mail skipped: SMTP not configured'); return false; }
  try {
    const items = known?.length ? known : (await stripe.checkout.sessions.listLineItems(session.id, {limit: 50})).data;
    const m = confirmation(session, items, cfg);
    const t = transport || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}});
    await t.sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to, replyTo: cfg.replyTo, subject: m.subject, text: m.text, html: m.html});
    await t.sendMail({from: {name: 'TML shop', address: cfg.user}, to: cfg.notify, replyTo: to, subject: `New order ${m.ref} – ${money(session.amount_total, session.currency)}`,
      text: `New paid order ${m.ref}\nCustomer: ${session.customer_details?.name || ''} <${to}>\n\n${m.text.split('\n').slice(4, 4 + items.length + 2).join('\n')}\n\nReply to this email to contact the customer. Confirmation already sent to them.`});
    return true;
  } catch (err) { console.error('order mail failed:', err?.message); return false; }
}

// Admin "send test e-mail": checks the SMTP login and sends a short test to the studio address.
export async function testMail(env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) return {ok: false, error: 'SMTP_USER eller SMTP_PASS saknas i Netlify.'};
  const t = transport || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}});
  try {
    await t.verify?.();
    await t.sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to: cfg.notify, subject: 'Testmejl från hemsidan ✓',
      text: 'Det här är ett testmejl från adminpanelen. Om du läser detta fungerar orderbekräftelserna: hemsidan kan skicka mejl från ' + cfg.user + '.'});
    return {ok: true, to: cfg.notify, from: cfg.user};
  } catch (err) {
    const auth = /auth|535|credential|password|login/i.test(String(err?.message) + String(err?.code));
    return {ok: false, error: auth ? 'Fel lösenord eller användarnamn för ' + cfg.user + '. Kontrollera SMTP_PASS i Netlify.' : 'Kunde inte skicka: ' + String(err?.message || err).slice(0, 160)};
  }
}

// Acknowledges a withdrawal to the customer (required on a durable medium) and notifies the studio. Never throws.
export async function withdrawMails(f, ref, at, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) { console.warn('withdraw mail skipped: SMTP not configured'); return false; }
  const when = new Date(at).toLocaleString('en-GB', {timeZone: 'Europe/Stockholm', dateStyle: 'long', timeStyle: 'short'}) + ' (Stockholm time)';
  const lines = [`Reference: ${ref}`, `Received: ${when}`, `Name: ${f.name}`, `Email: ${f.email}`, f.order && `Order: ${f.order}`, f.date && `Order date: ${f.date}`, f.what && `Withdrawing from: ${f.what}`, f.msg && `Message: ${f.msg}`].filter(Boolean);
  try {
    const t = transport || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}});
    await t.sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to: f.email, replyTo: cfg.replyTo, subject: `We received your withdrawal – ${ref}`,
      text: [`Hi ${f.name.split(/\s+/)[0]},`, '', 'We have received your notice of withdrawal. This email is your confirmation.', '', ...lines, '',
        'We will refund you within 14 days, to the payment method you used. If we had already started the work, we deduct a proportionate amount for the work done, as described in our refund policy: https://themotorsportlab.com/refunds.html', '',
        'Questions? Just reply to this email.', '', 'Daniel', 'The Motorsport Lab'].join('\n')});
    await t.sendMail({from: {name: 'TML shop', address: cfg.user}, to: cfg.notify, replyTo: f.email, subject: `Ånger mottagen ${ref}${f.order ? ' – ' + f.order : ''}`,
      text: ['En kund har använt ångerfunktionen på hemsidan. Kunden har fått en bekräftelse.', '', ...lines, '',
        'Att göra: återbetala inom 14 dagar i Stripe (Payments → välj betalningen → Refund). Om arbetet redan hade påbörjats får du dra av en skälig del för utfört arbete.'].join('\n')});
    return true;
  } catch (err) { console.error('withdraw mail failed:', err?.message); return false; }
}

// Sends a project enquiry to the studio and a short receipt to the sender. Never throws.
// The receipt doesn't repeat free text, so the form can't be used to send messages to strangers.
export async function enquiryMails(f, ref, env, transport) {
  const cfg = mailConfig(env);
  if (!cfg) { console.warn('enquiry mail skipped: SMTP not configured'); return false; }
  const rows = [['Referens', ref], ['Namn', f.name], ['Företag/team', f.company], ['E-post', f.email], ['Mästerskap/event', f.event], ['Plats', f.location], ['Datum', f.date], ['Tjänster', f.services.join(', ')], ['Budget', f.budget]].filter(r => r[1]);
  const t = transport || nodemailer.createTransport({host: cfg.host, port: cfg.port, secure: cfg.port === 465, auth: {user: cfg.user, pass: cfg.pass}});
  try {
    await t.sendMail({from: {name: 'TML hemsida', address: cfg.user}, to: cfg.notify, replyTo: f.email, subject: `Ny projektförfrågan ${ref} – ${f.company || f.name}`,
      text: ['Ny förfrågan från kontaktformuläret.', '', ...rows.map(r => r.join(': ')), '', 'Beskrivning:', f.description, '', 'Svara på det här mejlet för att kontakta avsändaren. Förfrågan finns också i admin under Förfrågningar.'].join('\n')});
  } catch (err) { console.error('enquiry mail failed:', err?.message); return false; }
  try {
    await t.sendMail({from: {name: 'The Motorsport Lab', address: cfg.user}, to: f.email, replyTo: cfg.replyTo, subject: `We received your enquiry – ${ref}`,
      text: ['Hello,', '', 'Thank you for contacting The Motorsport Lab. We have received your project enquiry and will reply by email.', '', `Reference: ${ref}`, `Services: ${f.services.join(', ')}`, '', 'To add dates, documents or other details, just reply to this email.', '', 'The Motorsport Lab', 'Media. Commercial. Operations.', 'https://themotorsportlab.com'].join('\n')});
    return true;
  } catch (err) { console.error('enquiry receipt failed:', err?.message); return false; }
}
