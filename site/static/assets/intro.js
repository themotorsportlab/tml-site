// Decides, before the first paint, whether the opening is shown: once per visit, on the front page, never with reduced motion.
(() => {
  const root = document.documentElement, KEY = 'tml-opening';
  let seen = true;
  try { seen = !!sessionStorage.getItem(KEY); sessionStorage.setItem(KEY, '1'); } catch {}
  if (seen || document.visibilityState === 'hidden' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // .opening shows the door and is removed when it is gone. .first stays: it lets the headline and the headlamp wait for the door.
  root.classList.add('opening', 'first');
  const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'];
  const end = () => { root.classList.remove('opening', 'opening-now'); events.forEach(e => removeEventListener(e, skip)); };
  // Any touch, key or scroll opens the door at once, and what waits behind it follows directly.
  const WAIT = 2000;
  const skip = () => {
    if (root.classList.contains('opening-now')) return;
    root.classList.add('opening-now'); setTimeout(end, 700);
    document.getAnimations?.().forEach(a => { if (a.timeline === document.timeline && a.effect?.target?.closest?.('.hero') && a.currentTime < WAIT) a.currentTime = WAIT; });
  };
  events.forEach(e => addEventListener(e, skip, {passive: true}));
  addEventListener('animationend', e => { if (e.animationName === 'door-lift' || e.animationName === 'door-lift-now') setTimeout(end, 900); });
  setTimeout(end, 5000);
})();
