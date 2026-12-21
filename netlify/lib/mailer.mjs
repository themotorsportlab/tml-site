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
    'Daniel', 'The Motorsport Lab', 'https://themotorsportlab.com',
  ].join('\n');
  const html = `<!doctype html><html><body style="margin:0;background:#f3ede3;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#151517">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3ede3;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:6px;overflow:hidden">
<tr><td style="background:#09090a;padding:22px 28px;font:italic 800 26px/1 Arial,sans-serif;color:#f3ede3;letter-spacing:-.5px">TML<span style="color:#ff6a2b">/</span></td></tr>
<tr><td style="padding:28px">
<p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#ff6a2b;font-weight:700">Order confirmed</p>
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.2">Thank you${first ? ', ' + esc(first) : ''}!</h1>
<p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#444">Your payment has been received. Here’s what you ordered and what happens next.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e6e0d6;border-bottom:1px solid #e6e0d6;margin-bottom:24px">
<tr><td colspan="2" style="padding:12px 0 6px;font-size:12px;color:#888">Order ${esc(ref)}</td></tr>
${rows.map(r => `<tr><td style="padding:6px 0;font-size:15px">${r.qty} × ${esc(r.name)}</td><td align="right" style="padding:6px 0;font-size:15px">${esc(r.total)}</td></tr>`).join('')}
<tr><td style="padding:10px 0 12px;font-size:15px;font-weight:700">Total paid</td><td align="right" style="padding:10px 0 12px;font-size:15px;font-weight:700">${esc(total)}</td></tr>
</table>
<p style="margin:0 0 12px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#888;font-weight:700">What happens now</p>
${steps.map((s, i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:14px"><tr><td valign="top" width="34" style="font:700 13px monospace;color:#ff6a2b;padding-top:2px">0${i + 1}</td><td style="font-size:15px;line-height:1.5"><b>${esc(s[0])}</b><br><span style="color:#555">${esc(s[1])}</span></td></tr></table>`).join('')}
<p style="margin:20px 0 0;font-size:15px;line-height:1.6;color:#444">Questions? Just reply to this email or write to <a href="mailto:${esc(cfg.replyTo)}" style="color:#ff6a2b">${esc(cfg.replyTo)}</a>.</p>
<p style="margin:20px 0 0;font-size:15px;line-height:1.5">Daniel<br><span style="color:#888">The Motorsport Lab</span></p>
</td></tr>
<tr><td style="background:#09090a;padding:16px 28px;font-size:12px;color:#9d978d"><a href="https://themotorsportlab.com" style="color:#9d978d">themotorsportlab.com</a></td></tr>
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
