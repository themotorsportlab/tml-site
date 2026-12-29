const f = document.getElementById('withdraw');
if (f) f.addEventListener('submit', async e => {
  e.preventDefault();
  const out = f.querySelector('.form-status'), b = f.querySelector('button');
  b.disabled = true; out.textContent = 'Sending';
  try {
    const r = await fetch('/api/withdraw', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(Object.fromEntries(new FormData(f)))});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Error(j.error || 'Your notice could not be sent. Please write to daniel@themotorsportlab.com.');
    const when = new Date(j.at).toLocaleString('en-GB', {dateStyle: 'long', timeStyle: 'short'});
    const p = document.createElement('p'); p.className = 'notice'; p.setAttribute('role', 'status');
    p.textContent = `Your withdrawal was received on ${when}. Reference ${j.ref}. ` + (j.mailed ? 'A confirmation has been sent to you by email.' : 'Please keep a copy of this page as your confirmation.');
    f.replaceWith(p); p.scrollIntoView({block: 'center'});
  } catch (err) { out.textContent = err.message; b.disabled = false; }
});
