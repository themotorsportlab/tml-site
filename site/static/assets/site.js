// Mobile menu. Everything else on the site works without JavaScript, except the enquiry form.
document.documentElement.classList.add('js');
const btn = document.querySelector('button.menu-btn'), menu = document.getElementById('menu');
if (btn && menu) {
  const rest = [document.getElementById('main'), document.querySelector('.footer')];
  const set = open => {
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
    menu.hidden = !open;
    document.documentElement.classList.toggle('menu-open', open);
    rest.forEach(el => { if (el) el.inert = open; });
  };
  btn.addEventListener('click', () => set(menu.hidden));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { set(false); btn.focus(); } });
  menu.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  matchMedia('(min-width:1000px)').addEventListener('change', e => { if (e.matches) set(false); });
  addEventListener('pageshow', () => set(false));
}
