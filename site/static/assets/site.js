// Mobile menu. Everything else on the site works without JavaScript, except the enquiry form.
document.documentElement.classList.add('js');
const btn = document.querySelector('button.menu-btn'), menu = document.getElementById('menu');
if (btn && menu) {
  const rest = [document.getElementById('main'), document.querySelector('.footer')];
  let open = false, timer;
  // The menu comes down like a curtain. On its way up it stays in place until it is gone, unless it has to disappear at once.
  const set = (next, {now = false} = {}) => {
    const was = open; open = next;
    clearTimeout(timer);
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
    document.documentElement.classList.toggle('menu-open', open);
    rest.forEach(el => { if (el) el.inert = open; });
    menu.classList.remove('closing');
    if (open) menu.hidden = false;
    else if (!was || now || matchMedia('(prefers-reduced-motion: reduce)').matches) menu.hidden = true;
    else { menu.classList.add('closing'); timer = setTimeout(() => { menu.hidden = true; menu.classList.remove('closing'); }, 420); }
  };
  btn.addEventListener('click', () => set(!open));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) { set(false); btn.focus(); } });
  // A link to another page leaves the curtain down, so that the next page comes straight out of it.
  menu.addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.pathname === location.pathname && a.hash) set(false); });
  matchMedia('(min-width:1000px)').addEventListener('change', e => { if (e.matches) set(false, {now: true}); });
  addEventListener('pageshow', () => set(false, {now: true}));
}
