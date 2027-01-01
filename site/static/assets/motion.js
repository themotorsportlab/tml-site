// Motion on the public pages. Loaded before the first paint, so that nothing is seen before it is meant to be.
// Without JavaScript, or when the visitor has asked for reduced motion, the class is never set and every page stands still and complete.
(() => {
  const root = document.documentElement;
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.classList.add('motion');

  // Headlines rise line by line. The lines are found when the headline is reached, and the original text is put back afterwards.
  const LINE = 1100, STEP = 110;
  const rise = el => {
    const spans = [...el.children], own = spans.filter(c => c.tagName === 'SPAN'), original = el.innerHTML;
    let lines = own, restore = false;
    if (!own.length && spans.some(c => c.tagName !== 'BR')) lines = [el]; // a headline that is a link moves as one
    else if (!own.length) {
      const words = [];
      for (const node of [...el.childNodes]) {
        if (node.nodeType !== 3) { words.push(null); continue; }
        const parts = node.textContent.split(/[ \n\t]+/).filter(Boolean).map(w => { const s = document.createElement('span'); s.textContent = w; words.push(s); return s; });
        node.replaceWith(...parts.flatMap(s => [s, ' ']));
      }
      const rows = []; let top = null;
      for (const w of words) {
        if (!w) { top = null; continue; }
        if (top === null || Math.abs(w.offsetTop - top) > 4) { rows.push([]); top = w.offsetTop; }
        rows[rows.length - 1].push(w.textContent);
      }
      lines = rows.map(r => { const s = document.createElement('span'); s.className = 'row'; s.textContent = r.join(' ') + ' '; return s; });
      el.replaceChildren(...lines);
      restore = true;
    }
    lines.forEach((l, i) => { l.style.setProperty('--n', i); l.classList.add('line'); });
    el.classList.add('in');
    setTimeout(() => {
      if (restore) el.innerHTML = original;
      else lines.forEach(l => { l.classList.remove('line'); l.style.removeProperty('--n'); });
    }, LINE + STEP * lines.length + 500);
  };

  // The seven stages: a line that follows the reader down the page, and lights each stage as it arrives.
  const stages = ol => {
    const items = [...ol.children]; let now = 0, goal = 0, at = [], start = 0, length = 1, frame = 0;
    const measure = () => {
      const box = ol.getBoundingClientRect(); if (!box.height) return false;
      at = items.map(li => { const r = li.firstElementChild.getBoundingClientRect(); return r.top + r.height / 2 - box.top; });
      start = at[0]; length = box.height - start;
      goal = Math.min(1, Math.max(0, (innerHeight * .74 - box.top - start) / length));
      return true;
    };
    const draw = () => {
      now += (goal - now) * .13;
      if (Math.abs(goal - now) < .0008) now = goal;
      ol.style.setProperty('--p', now.toFixed(4));
      items.forEach((li, i) => li.classList.toggle('lit', !i || start + now * length >= at[i] - 2));
      frame = now === goal ? 0 : requestAnimationFrame(draw);
    };
    const follow = () => { if (measure()) frame ||= requestAnimationFrame(draw); };
    addEventListener('scroll', follow, {passive: true}); addEventListener('resize', follow); follow();
  };

  const start = () => {
    // Everything above the lower edge counts as reached, also what a link or a quick scroll has passed.
    const reach = new IntersectionObserver(all => all.forEach(e => {
      if (!e.isIntersecting) return;
      reach.unobserve(e.target);
      try { if (e.target.hasAttribute('data-rise')) rise(e.target); } finally { e.target.classList.add('in'); }
    }), {rootMargin: '100000px 0px -11% 0px'});
    document.querySelectorAll('[data-rise], .editorial.ruled, .contact, .columns, .column, .steps li, .steps-note, .terms-of-work article, .people, .facts > div').forEach(el => reach.observe(el));
    // The last line of the page sits too close to the lower edge for the rule above.
    const foot = new IntersectionObserver(all => all.forEach(e => { if (e.isIntersecting) { foot.unobserve(e.target); e.target.classList.add('in'); } }));
    document.querySelectorAll('.footer-base').forEach(el => foot.observe(el));

    // The light passes over the signature each time it comes into view.
    const gleam = new IntersectionObserver(all => all.forEach(e => {
      if (e.intersectionRatio >= .6) e.target.classList.add('in'); else if (!e.isIntersecting) e.target.classList.remove('in');
    }), {threshold: [0, .6]});
    document.querySelectorAll('[data-gleam]').forEach(el => gleam.observe(el));

    document.querySelectorAll('.steps ol').forEach(stages);

    // On a touch screen there is no pointer to rest on a button, so the press itself fills it.
    const press = e => { const b = e.target.closest?.('.btn, .nav-btn, .textlink'); if (!b) return; b.classList.add('pressed'); setTimeout(() => b.classList.remove('pressed'), 900); };
    addEventListener('click', press, true);
    addEventListener('pageshow', () => document.querySelectorAll('.pressed').forEach(b => b.classList.remove('pressed')));
  };
  addEventListener('DOMContentLoaded', () => Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 800))]).then(start).catch(() => root.classList.remove('motion')));
})();
