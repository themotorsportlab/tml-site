// The visual form of outgoing email: table layout and inline styles for Outlook, Gmail and Apple Mail, with a dark version where it is supported.
import {header, strip} from './email-images.mjs';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const SANS = "'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif", SERIF = "'Bodoni Moda',Didot,'Bodoni 72','Bodoni MT',Georgia,serif", URL = 'https://themotorsportlab.com';
const label = 'font:400 11px/16px ' + SANS + ';letter-spacing:1.6px;text-transform:uppercase';

const IMAGES = {header: {...header, filename: 'the-motorsport-lab.jpg', contentType: 'image/jpeg'}, strip: {...strip, filename: 'the-motorsport-lab.png', contentType: 'image/png'}};
const picture = (name, alt) => `<img src="cid:${name}@themotorsportlab.com" width="600" alt="${esc(alt)}" style="display:block;width:100%;max-width:600px;height:auto;border:0;background:#000000;color:#ffffff;font:400 26px/36px ${SERIF}">`;
export const attachment = name => ({filename: IMAGES[name].filename, content: Buffer.from(IMAGES[name].data, 'base64'), contentType: IMAGES[name].contentType, cid: name + '@themotorsportlab.com', contentDisposition: 'inline'});

const rows = list => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${list.map(([k, v]) => `<tr><td class="line dim" valign="top" width="33%" style="border-top:1px solid #d0d0d0;padding:15px 12px 14px 0;color:#555555;${label}">${esc(k)}</td><td class="line ink" valign="top" style="border-top:1px solid #d0d0d0;padding:13px 0 13px;color:#000000;font:400 16px/22px ${SANS};word-break:break-word">${v}</td></tr>`).join('')}</table>`;
const button = (text, href) => `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td class="btn" style="border:1px solid #000000"><a class="ink" href="${esc(href)}" style="display:block;padding:17px 26px 16px;color:#000000;text-decoration:none;font:400 13px/18px ${SANS};letter-spacing:1px;text-transform:uppercase">${text}</a></td></tr></table>`;

const shell = ({lang, title, preheader, image, alt, body, footer}) => `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(title)}</title>
<style>@font-face{font-family:'Bodoni Moda';src:url(${URL}/assets/fonts/bodoni-moda-400.woff2) format('woff2')}@font-face{font-family:'DM Sans';src:url(${URL}/assets/fonts/dm-sans-400.woff2) format('woff2')}
@media(max-width:600px){.pad{padding-left:26px!important;padding-right:26px!important}}
@media(prefers-color-scheme:dark){.page{background:#000000!important}.sheet{background:#0c0c0c!important}.ink{color:#ffffff!important}.text{color:#d0d0d0!important}.dim{color:#a8a8a8!important}.line{border-color:#333333!important}.btn{border-color:#d0d0d0!important}}</style></head>
<body class="page" style="margin:0;padding:0;background:#ffffff;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(preheader)}${'&#8199;&#847; '.repeat(40)}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#ffffff"><tr><td align="center">
<table role="presentation" class="sheet" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff">
<tr><td style="background:#000000">${picture(image, alt)}</td></tr>
${body}
<tr><td class="pad" style="background:#000000;padding:34px 40px 38px;color:#d0d0d0;font:400 13px/22px ${SANS}">${footer}</td></tr>
</table></td></tr></table></body></html>`;

const NATURE = {looking: 'Acquisition of a vehicle', selling: 'Sale of a vehicle', partnership: 'Professional partnership'};
const NEXT = {
  looking: 'We will read your requirements with care before we answer, so that our reply concerns the vehicle you have in mind.',
  selling: 'We will read what you have told us about the vehicle with care, and any approach to a prospective buyer is made only as agreed with you.',
  partnership: 'We will read what you have told us about your business with care, and consider how we might best complement your work.',
};
// Only a plain name is repeated, never other text from the form, so that the receipt cannot carry someone else's message.
export const salutation = name => /^[\p{L}\p{M}][\p{L}\p{M}'’. -]{1,39}$/u.test(name) && !/\.\p{L}{2,}/u.test(name) && name.split(/\s+/).length <= 4 ? `Dear ${name},` : 'Good day,';

export function receipt(f, ref, at) {
  const by = f.contact === 'phone' ? 'telephone' : 'email', hello = salutation(f.name);
  const day = new Date(at).toLocaleDateString('en-GB', {timeZone: 'Europe/Stockholm', day: 'numeric', month: 'long', year: 'numeric'});
  const facts = [['Regarding', NATURE[f.type]], ['Received', day], ['Our reply', 'Personally, by ' + by], ['Reference', ref]];
  const p = 'margin:0 0 18px;color:#333333;font:400 17px/28px ' + SANS;
  return {
    subject: 'Your private enquiry to The Motorsport Lab',
    text: [hello, '', 'Thank you for your enquiry. It has reached us and will be treated in confidence.', '', NEXT[f.type], '', ...facts.map(r => r.join(': ')), '', 'Should you wish to add anything in the meantime, you are welcome to reply to this email.', '', 'Daniel Jarenmark', 'Founder & Head of Private Clients', '', 'The Motorsport Lab', 'Automotive Sourcing & Brokerage', 'Based in Sweden. Operating worldwide.', URL].join('\n'),
    html: shell({lang: 'en-GB', title: 'Your private enquiry', preheader: 'It has reached us and will be treated in confidence.', image: 'header', alt: 'The Motorsport Lab. Thank you for your enquiry.',
      body: `<tr><td class="pad" style="padding:46px 40px 20px"><p class="text" style="${p}">${esc(hello)}</p><p class="text" style="${p}">Your enquiry has reached us and will be treated in confidence.</p><p class="text" style="${p}">${NEXT[f.type]}</p></td></tr>
<tr><td class="pad" style="padding:16px 40px 14px">${rows(facts.map(([k, v]) => [k, esc(v)]))}</td></tr>
<tr><td class="pad" style="padding:0 40px"><div class="line" style="border-top:1px solid #d0d0d0;font-size:0;line-height:0">&nbsp;</div></td></tr>
<tr><td class="pad" style="padding:34px 40px 0"><p class="ink" style="margin:0;color:#000000;font:400 24px/34px ${SERIF}">Exceptional automobiles.<br>Extraordinary discretion.</p></td></tr>
<tr><td class="pad" style="padding:28px 40px 30px">${button('Our Approach &nbsp;&#8594;', URL + '/our-approach')}</td></tr>
<tr><td class="pad" style="padding:0 40px 50px"><p class="dim" style="margin:0;color:#555555;font:400 14px/23px ${SANS}">Should you wish to add anything in the meantime, you are welcome to reply to this email.</p></td></tr>`,
      footer: `<span style="color:#ffffff;font:400 24px/32px ${SERIF}">Daniel Jarenmark</span><br>Founder &amp; Head of Private Clients
<div style="border-top:1px solid #555555;margin:24px 0 22px;font-size:0;line-height:0">&nbsp;</div>
<span style="color:#ffffff;${label}">The Motorsport Lab</span><br>Automotive Sourcing &amp; Brokerage<br>Based in Sweden. Operating worldwide.<br><br><a href="mailto:daniel@themotorsportlab.com" style="color:#ffffff;text-decoration:none">daniel@themotorsportlab.com</a><br><a href="${URL}" style="color:#ffffff;text-decoration:none">themotorsportlab.com</a>`}),
    attachments: [attachment('header')],
  };
}

// The notification to the company, in Swedish: everything needed to answer, with replies going straight to the sender.
export function notice(f, ref, type, facts) {
  const heading = f.vehicle || f.company || f.name;
  return {
    html: shell({lang: 'sv', title: 'Ny förfrågan', preheader: `${f.name}, ${f.location}`, image: 'strip', alt: 'The Motorsport Lab',
      body: `<tr><td class="pad" style="padding:42px 40px 26px"><p class="dim" style="margin:0 0 12px;color:#555555;${label}">${esc(type)}</p><h1 class="ink" style="margin:0;color:#000000;font:400 36px/43px ${SERIF};word-break:break-word">${esc(heading)}</h1></td></tr>
<tr><td class="pad" style="padding:0 40px">${rows(facts.map(([k, v]) => [k, esc(v)]))}</td></tr>
<tr><td class="pad" style="padding:0 40px 34px"><div class="line" style="border-top:1px solid #d0d0d0;padding-top:20px"><p class="dim" style="margin:0 0 8px;color:#555555;${label}">Övrig information</p><p class="text" style="margin:0;color:#333333;font:400 16px/26px ${SANS};word-break:break-word">${esc(f.message || 'Inget angivet.').replace(/\n/g, '<br>')}</p></div></td></tr>
<tr><td class="pad" style="padding:0 40px 46px">${button('Svara &nbsp;&#8594;', `mailto:${encodeURIComponent(f.email)}?subject=${encodeURIComponent('Your private enquiry to The Motorsport Lab')}`)}</td></tr>`,
      footer: `Svara på mejlet eller tryck på knappen, så går svaret till ${esc(f.name)}.<br>Alla förfrågningar finns på <a href="${URL}/admin" style="color:#ffffff;text-decoration:none">themotorsportlab.com/admin</a>`}),
    attachments: [attachment('strip')],
  };
}
