// The statistics view in /admin. Uses $, el and api from admin.js.
{
  const names = new Intl.DisplayNames(['sv'], {type: 'region'}), zone = {timeZone: 'Europe/Stockholm'};
  const country = c => { try { return c ? names.of(c) : 'Okänt land'; } catch { return c; } };
  const time = s => s < 60 ? `${s} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}` : `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
  const count = (n, one, many) => `${n.toLocaleString('sv-SE')} ${n === 1 ? one : many}`;
  const date = (at, long) => new Date(at.padEnd(10, '-01') + 'T12:00:00Z').toLocaleDateString('sv-SE', at.length === 7 ? {month: long ? 'long' : 'short', year: 'numeric'} : {day: 'numeric', month: long ? 'long' : 'short', ...(long ? {weekday: 'long'} : {})});
  let period = 7, shown = 10, visits = [], turn = 0;

  function chart(points, days) {
    $('#chart-part').hidden = days === 1; if (days === 1) return;
    const max = Math.max(1, ...points.map(p => p.visitors)), box = $('#chart'), top = points.reduce((a, b) => b.visitors > a.visitors ? b : a);
    const rest = top.visitors ? `Flest: ${count(top.visitors, 'besökare', 'besökare')}, ${date(top.at, true)}` : '';
    const reset = () => { box.classList.remove('touched'); box.querySelectorAll('.on').forEach(b => b.classList.remove('on')); $('#readout').textContent = rest; };
    $('#chart-title').textContent = days > 31 ? 'Besökare per månad' : 'Besökare per dag';
    box.replaceChildren(...points.map(p => { const slot = el('i'), bar = el('b'); bar.style.height = p.visitors ? Math.max(2, p.visitors / max * 100) + '%' : '0'; slot.append(bar); return slot; }));
    box.setAttribute('aria-label', `${$('#chart-title').textContent}. ${rest}. Alla värden finns i tabellen under.`);
    box.onpointermove = box.onpointerdown = e => {
      const r = box.getBoundingClientRect(), i = Math.min(points.length - 1, Math.max(0, Math.floor((e.clientX - r.left) / r.width * points.length)));
      reset(); box.classList.add('touched'); box.children[i].classList.add('on'); $('#readout').textContent = `${count(points[i].visitors, 'besökare', 'besökare')}, ${date(points[i].at, true)}`;
    };
    box.onpointerleave = e => { if (e.pointerType === 'mouse') reset(); };
    $('#chart-from').textContent = date(points[0].at); $('#chart-to').textContent = days > 31 ? date(points.at(-1).at) : 'Idag'; reset();
    $('#chart-table').replaceChildren(...points.map(p => { const row = el('tr'); row.append(el('td', date(p.at, true)), el('td', String(p.visitors))); return row; }));
  }
  function bars(list, items) {
    const max = Math.max(1, ...items.map(i => i.n));
    list.replaceChildren(...items.map(i => { const row = el('li'), bar = el('b'); bar.style.width = i.n / max * 100 + '%'; row.append(el('span', i.name), el('span', i.value), bar, el('small', i.note)); return row; }));
  }
  function latest() {
    $('#visits').replaceChildren(...visits.slice(0, shown).map(v => {
      const row = el('article', undefined, 'visit');
      row.append(el('strong', country(v.country)), el('strong', time(v.seconds)), el('p', new Date(v.at).toLocaleString('sv-SE', {...zone, day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit'})), el('p', v.pages.map(p => `${p.page} ${time(p.seconds)}`).join(' · '), 'where'));
      return row;
    }));
    $('#more').hidden = visits.length <= shown;
  }
  window.loadStats = async () => {
    const mine = ++turn, box = $('#stats'), status = $('#stats-status');
    document.querySelectorAll('.periods button').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.period) === period));
    box.setAttribute('aria-busy', 'true'); status.textContent = box.hidden ? 'Hämtar' : '';
    try {
      const j = await api('stats', {period}); if (mine !== turn) return;
      status.textContent = j.visits ? '' : 'Inga besök under perioden.'; box.hidden = !j.visits; if (!j.visits) return;
      $('#f-visitors').textContent = j.visitors.toLocaleString('sv-SE'); $('#f-visits').textContent = j.visits.toLocaleString('sv-SE'); $('#f-seconds').textContent = time(j.seconds); $('#f-countries').textContent = j.countries.filter(c => c.code).length;
      chart(j.chart, j.period);
      bars($('#countries'), j.countries.map(c => ({n: c.visitors, name: country(c.code), value: count(c.visitors, 'besökare', 'besökare'), note: `${time(c.seconds)} per besök`})));
      bars($('#pages'), j.pages.map(p => ({n: p.views, name: p.page, value: count(p.views, 'visning', 'visningar'), note: `${time(p.seconds)} per visning`})));
      visits = j.latest; shown = 10; latest();
    } catch (err) { if (mine === turn) status.textContent = err.message; }
    finally { if (mine === turn) box.removeAttribute('aria-busy'); }
  };
  document.querySelectorAll('.periods button').forEach(b => { b.onclick = () => { period = Number(b.dataset.period); window.loadStats(); }; });
  $('#more').onclick = () => { shown += 20; latest(); };
}
