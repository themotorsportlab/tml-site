// Enquiry form: adapts to the nature of the enquiry, validates, and confirms only what the server has confirmed.
(() => {
  const form = document.getElementById('enquiry');
  if (!form) return;
  const EMAIL_TO = 'daniel@themotorsportlab.com';
  const VARIANTS = {
    looking: {title: 'Your requirements', vehicle: ['Vehicle make and model', true], spec: ['Preferred year or specification', true], price: ['Budget range', false], location: ['Country / Location', true], message: ['Additional information', false, 'Intended use, preferred history or anything else that matters to you.']},
    selling: {title: 'Your vehicle', vehicle: ['Vehicle make and model', true], spec: ['Year and specification', true], price: ['Expected price', false], location: ['Country / Location of the vehicle', true], message: ['Additional information', false, 'Known history and available documentation, if you wish to mention it at this stage.']},
    partnership: {title: 'Your business', vehicle: ['Vehicles of interest', false], spec: null, price: null, location: ['Country / Location', true], message: ['Additional information', true, 'A few words about your business and how we might work together.']},
  };
  const MESSAGES = {name: 'Please enter your full name.', email: 'Please enter a valid email address.', phone: 'Please enter a telephone number, or choose email as your preferred method of contact.', vehicle: 'Please enter the make and model.', spec: 'Please enter a year or specification.', location: 'Please enter a country or location.', message: 'Please add a few words about your enquiry.'};
  const $ = id => document.getElementById(id);
  const box = n => form.querySelector(`[data-field="${n}"]`), input = n => $('f-' + n);
  const required = new Set(['name', 'email']);
  const status = $('form-status'), submit = form.querySelector('[type=submit]');
  const type = () => form.elements.type.value;

  const opt = (n, isRequired) => {
    let o = box(n).querySelector('.opt');
    if (!o) { o = document.createElement('span'); o.className = 'opt'; o.textContent = '(optional)'; box(n).querySelector('label').append(' ', o); }
    o.hidden = isRequired; input(n).required = isRequired;
    if (isRequired) required.add(n); else required.delete(n);
  };
  const fail = (n, text) => {
    const e = $('e-' + n); e.textContent = text || ''; e.hidden = !text;
    if (text) input(n).setAttribute('aria-invalid', 'true'); else input(n).removeAttribute('aria-invalid');
  };
  const shown = n => !box(n).hidden;
  const check = n => {
    if (!shown(n)) return true;
    const v = input(n).value.trim();
    const bad = required.has(n) && !v || n === 'email' && !/^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i.test(v) || n === 'phone' && v && v.replace(/\D/g, '').length < 5;
    fail(n, bad ? MESSAGES[n] : '');
    return !bad;
  };
  const adapt = () => {
    const v = VARIANTS[type()];
    $('form-body').hidden = !v;
    $('partner').hidden = type() !== 'partnership';
    if (!v) return;
    $('form-title').textContent = v.title;
    for (const n of ['vehicle', 'spec', 'price', 'location', 'message']) {
      box(n).hidden = !v[n]; fail(n, '');
      if (!v[n]) { required.delete(n); input(n).required = false; continue; }
      const [label, isRequired, hint] = v[n];
      box(n).querySelector('[data-label]').textContent = label;
      opt(n, isRequired);
      const h = $('h-' + n); h.textContent = hint || ''; h.hidden = !hint;
    }
    status.textContent = '';
  };
  form.querySelectorAll('[name=type]').forEach(r => r.addEventListener('change', adapt));
  form.querySelectorAll('[name=contact]').forEach(r => r.addEventListener('change', () => { opt('phone', form.elements.contact.value === 'phone'); fail('phone', ''); }));
  form.querySelectorAll('.field input:not([type=radio]), .field textarea').forEach(el => {
    el.addEventListener('blur', () => { if (el.getAttribute('aria-invalid') || el.value.trim()) check(el.name); });
    el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el.name); });
  });
  const preset = new URLSearchParams(location.search).get('type');
  if (VARIANTS[preset]) form.querySelector(`[name=type][value=${preset}]`).checked = true;
  opt('phone', false); adapt();
  addEventListener('pageshow', adapt);

  const values = () => {
    const d = {type: type(), contact: form.elements.contact.value, website: form.elements.website.value};
    for (const n of ['name', 'company', 'email', 'phone', 'vehicle', 'spec', 'price', 'location', 'message']) if (shown(n)) d[n] = input(n).value.trim();
    return d;
  };
  // Email as a fallback, with the text already entered.
  const mailto = d => {
    const rows = [['Name', d.name], ['Company', d.company], ['Phone', d.phone], ['Vehicle', d.vehicle], ['Specification', d.spec], ['Price', d.price], ['Location', d.location], ['Preferred contact', d.contact === 'phone' ? 'Telephone' : 'Email']].filter(r => r[1]).map(r => r.join(': '));
    return `mailto:${EMAIL_TO}?subject=${encodeURIComponent('Private enquiry')}&body=${encodeURIComponent([...rows, '', d.message || ''].join('\n'))}`;
  };
  const say = (text, d) => {
    status.textContent = text + ' ';
    if (d) { const a = document.createElement('a'); a.href = mailto(d); a.textContent = 'Send it by email instead'; status.append(a, '.'); }
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.textContent = '';
    const bad = ['name', 'email', 'phone', 'vehicle', 'spec', 'location', 'message'].filter(n => !check(n));
    if (bad.length) { input(bad[0]).focus(); return; }
    const d = values(), label = submit.querySelector('span');
    submit.disabled = true; label.textContent = 'Sending';
    try {
      const r = await fetch('/api/enquiry', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(d)});
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok && j.mailed) {
        $('received-text').textContent = `Your enquiry has reached us. We will reply ${d.contact === 'phone' ? 'by telephone' : 'by email to ' + d.email}.`;
        $('received-ref').textContent = j.ref;
        form.hidden = true; $('received').hidden = false; $('received').focus({preventScroll: true});
        $('received').scrollIntoView({block: 'center'});
        return;
      }
      if (r.ok && j.ok) say(`Your enquiry has been recorded with reference ${j.ref}, but we could not deliver the notification. To be certain that it is read promptly, please also write to us.`, d);
      else if (j.field && input(j.field)) { fail(j.field, j.error); input(j.field).focus(); }
      else say(j.error || 'Your enquiry could not be sent.', d);
    } catch { say('Your enquiry could not be sent. Please check your connection and try again.', d); }
    submit.disabled = false; label.textContent = 'Send enquiry';
  });
})();
