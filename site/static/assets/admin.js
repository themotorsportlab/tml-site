const $ = s => document.querySelector(s);
const TYPE = {looking: 'Söker bil', selling: 'Överväger att sälja', partnership: 'Professionellt samarbete'};
async function api(action, data) {
  const r = await fetch('/api/admin/' + action, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(data || {})});
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && !['login', 'pk-login'].includes(action)) { show(false); throw Error(''); }
  if (!r.ok) throw Error(j.error || 'Något gick fel. Försök igen.');
  return j;
}
const show = signedIn => { $('#app').hidden = !signedIn; $('#login').hidden = signedIn; };
// The two views of the admin page, chosen by the address: /admin and /admin#statistik.
const view = () => { const stats = location.hash === '#statistik'; $('#stats-view').hidden = !stats; $('#inbox-view').hidden = stats; document.querySelectorAll('.tabs a').forEach(t => { if ((t.hash === '#statistik') === stats) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }); if (stats && !$('#app').hidden) window.loadStats?.(); };
addEventListener('hashchange', () => { view(); scrollTo(0, 0); });
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
async function load() {
  const j = await api('inbox'); show(true); view();
  const list = $('#list'); list.replaceChildren();
  if (!j.enquiries.length) list.append(el('p', 'Inga förfrågningar än.', 'notice'));
  for (const e of j.enquiries) {
    const a = el('article');
    a.append(el('p', `${new Date(e.at).toLocaleString('sv-SE', {dateStyle: 'medium', timeStyle: 'short'})} · ${e.ref}`, 'eyebrow'), el('h3', e.vehicle || e.company || e.name));
    const dl = el('dl');
    for (const [k, v] of [['Ärende', TYPE[e.type] || (e.services || []).join(', ')], ['Namn', e.name], ['Företag', e.company], ['E-post', e.email], ['Telefon', e.phone], ['Specifikation', e.spec], ['Pris/budget', e.price || e.budget], ['Plats', e.location], ['Kontakt via', e.contact && (e.contact === 'phone' ? 'Telefon' : 'E-post')], ['Meddelande', e.message || e.description]]) if (v) dl.append(el('dt', k), el('dd', v));
    const row = el('div', undefined, 'row'), re = el('a', undefined, 'btn small'), del = el('button', undefined, 'btn small');
    re.append(el('span', 'Svara')); re.href = `mailto:${encodeURIComponent(e.email)}?subject=${encodeURIComponent('Your enquiry to The Motorsport Lab (' + e.ref + ')')}`;
    del.append(el('span', 'Radera')); del.type = 'button';
    del.onclick = async () => { if (!confirm('Radera förfrågan från ' + e.name + '? Det går inte att ångra.')) return; try { await api('enquiry-delete', {key: e.key}); a.remove(); } catch (err) { $('#status').textContent = err.message; } };
    row.append(re, del); a.append(dl, row); list.append(a);
  }
  $('#subs').textContent = j.subscribers.length ? `${j.subscribers.length} prenumeranter på det tidigare nyhetsbrevet: ${j.subscribers.join(', ')}` : 'Inga prenumeranter på det tidigare nyhetsbrevet.';
}
$('#login form').onsubmit = async e => { e.preventDefault(); const f = e.target; $('#login-status').textContent = ''; try { await api('login', {password: f.password.value}); f.reset(); await load(); } catch (err) { $('#login-status').textContent = err.message; } };
const WA = window.SimpleWebAuthnBrowser;
if (window.PublicKeyCredential && WA) $('#pk').hidden = false;
$('#pk').onclick = async () => { try { const o = await api('pk-options'); await api('pk-login', {cid: o.cid, response: await WA.startAuthentication({optionsJSON: o.options})}); await load(); } catch (err) { $('#login-status').textContent = err.name === 'NotAllowedError' ? 'Inloggningen avbröts.' : err.message; } };
$('#send').onclick = async e => { e.currentTarget.disabled = true; try { const j = await api('send-link'); $('#login-status').textContent = `Länken är skickad till ${j.to} och gäller i 15 minuter.`; } catch (err) { $('#login-status').textContent = err.message; $('#send').disabled = false; } };
$('#test').onclick = async () => { $('#status').textContent = 'Skickar'; try { const j = await api('testmail'); $('#status').textContent = `Testmejl skickat till ${j.to}.`; } catch (err) { $('#status').textContent = err.message; } };
$('#out').onclick = async () => { await api('logout'); show(false); };
if (new URLSearchParams(location.search).get('link') === 'expired') { $('#login-status').textContent = 'Länken har redan använts eller gått ut. Skicka en ny.'; history.replaceState(null, '', '/admin'); }
load().catch(err => { show(false); if (err.message) $('#login-status').textContent = err.message; });
