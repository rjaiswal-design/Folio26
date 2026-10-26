// Wealth Tracking highlight reel: one scroll loop drives every scene. Each [data-scene] gets
// --p (0..1, how far you are through it); pinned strips get --x; the stack cards dim as the
// next one covers them; words light up; numbers count once.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const scenes = [...document.querySelectorAll('[data-scene]')];
// the hero aurora only needs to move while the hero is on screen
const heroBg = document.querySelector('.hero__bg');
if (heroBg) new IntersectionObserver(([e]) => {
  heroBg.querySelectorAll('i').forEach((i) => { i.style.animationPlayState = e.isIntersecting ? 'running' : 'paused'; });
}).observe(heroBg);
const bar = document.querySelector('.progress');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* numbers count up from 0 once, keeping their own format (₹, commas, k, %, decimals, arrows) */
function countUp(el) {
  if (el.dataset.done) return;
  el.dataset.done = '1';
  const final = el.textContent;
  const parts = final.split(/(\d[\d,]*\.?\d*)/);
  if (reduce || parts.length < 2) return;
  const fmt = (v, src) => {
    const dec = (src.split('.')[1] || '').length;
    let s = v.toFixed(dec);
    if (!src.includes(',')) return s;
    const [int, frac] = s.split('.');
    const indian = /^\d{1,2}(,\d{2})+,\d{3}$/.test(src.split('.')[0]);
    s = indian ? int.replace(/(\d)(?=(\d\d)+\d$)/g, '$1,') : int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return frac ? `${s}.${frac}` : s;
  };
  const t0 = performance.now(), dur = 1400;
  const step = (now) => {
    const k = clamp((now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = parts.map((p) => (/^\d/.test(p) ? fmt(parseFloat(p.replace(/,/g, '')) * e, p) : p)).join('');
    if (k < 1) requestAnimationFrame(step); else el.textContent = final;
  };
  requestAnimationFrame(step);
}

/* bands reveal once; numbers inside them count when they arrive */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
    io.unobserve(e.target);
  }
}, { threshold: 0.25 });
document.querySelectorAll('[data-reveal], .deck-card').forEach((el) => io.observe(el));

/* the objective line: wrap every word so it can light up in reading order */
const line = document.querySelector('[data-words]');
const words = [];
if (line) {
  const wrap = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === 3) {
        const frag = document.createDocumentFragment();
        child.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) { frag.append(t); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = t; words.push(s); frag.append(s);
        });
        child.replaceWith(frag);
      } else wrap(child);
    }
  };
  wrap(line);
}

const tracks = scenes.filter((s) => s.hasAttribute('data-track')).map((s) => ({
  scene: s, inner: s.querySelector('[data-track-inner]'),
  notes: [...s.querySelectorAll('.shot')], steps: [...s.querySelectorAll('[data-step]')],
  metrics: s.querySelector('[data-metrics]'),
}));
const cards = [...document.querySelectorAll('.deck-card')];
const drift = document.querySelector('[data-drift]');

function frame() {
  const vh = innerHeight;
  for (const s of scenes) {
    const r = s.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    s.style.setProperty('--p', p.toFixed(4));
    s._p = p;
  }
  for (const t of tracks) {
    // slide the strip so its last phone ends at the right edge as the scene finishes
    const win = t.inner.parentElement;
    const travel = Math.max(0, t.inner.scrollWidth - (win.clientWidth - t.inner.offsetLeft) + 48);
    const p = reduce ? 0 : t.scene._p;
    t.inner.style.setProperty('--x', `${(-travel * p).toFixed(1)}px`);
    t.notes.forEach((shot, i) => {
      const b = shot.getBoundingClientRect();
      shot.style.setProperty('--note', clamp((innerWidth * 0.86 - b.left) / (innerWidth * 0.25)).toFixed(3));
    });
    t.steps.forEach((li, i) => li.classList.toggle('is-on', t.scene._p >= i / t.steps.length - 0.02 || reduce));
    if (t.metrics && (t.scene._p > 0.15 || reduce) && !t.metrics.classList.contains('is-on')) {
      t.metrics.classList.add('is-on');
      t.metrics.querySelectorAll('[data-count]').forEach(countUp);
    }
  }
  if (words.length) {
    const shift = line.closest('[data-scene]')._p;
    const lit = reduce ? words.length : Math.round(clamp(shift / 0.8) * words.length);
    words.forEach((w, i) => w.classList.toggle('is-on', i < lit));
  }
  // a stacked card dims and shrinks a little as the next one slides over it
  cards.forEach((c, i) => {
    const next = cards[i + 1];
    if (!next || reduce) return;
    const k = clamp(1 - (next.getBoundingClientRect().top - c.getBoundingClientRect().top - 28) / (vh * 0.7));
    c.style.setProperty('--under', k.toFixed(3));
  });
  if (drift && !reduce) {
    const r = drift.getBoundingClientRect();
    drift.style.setProperty('--d', `${(((r.top + r.height / 2) / vh - 0.5) * 220).toFixed(1)}px`);
  }
  const max = document.documentElement.scrollHeight - vh;
  bar.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
}

let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
addEventListener('scroll', queue, { passive: true });
addEventListener('resize', queue);
frame();
addEventListener('load', frame);

