// Visitor statistics: which page was read and for how long. No cookie is set and nothing is stored on the device. See netlify/lib/visits.mjs.
{
  const IDLE = 120e3, AWAY = 30 * 60e3;
  let id, start, seconds, sent, active, left = 0;
  const begin = () => { id = [...crypto.getRandomValues(new Uint8Array(6))].map(n => n.toString(16).padStart(2, '0')).join(''); start = active = Date.now(); seconds = 0; sent = -1; };
  const send = () => { if (seconds === sent) return; sent = seconds; navigator.sendBeacon?.('/api/visit', JSON.stringify({id, page: location.pathname, seconds, age: Math.round((Date.now() - start) / 1000)})); };
  begin();
  // Time counts only while the page is in view and the reader has been active within the last two minutes. It is reported along the way, in case the last report is lost.
  setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - active < IDLE && (++seconds === 3 || seconds % 15 === 0)) send(); }, 1000);
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchmove']) addEventListener(e, () => { active = Date.now(); }, {passive: true});
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { left = Date.now(); send(); }
    else { if (left && Date.now() - left > AWAY) begin(); active = Date.now(); }
  });
  addEventListener('pagehide', send);
  addEventListener('pageshow', e => { if (e.persisted) begin(); });
}
