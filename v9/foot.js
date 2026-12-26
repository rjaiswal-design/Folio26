// V9 · the footer: the plane from the loader comes by once more and leaves "Let's talk" behind it. After that it flies
// past every so often, further away, behind the words. It starts over each time you come back up.
import { split, land, trail, place, sized } from './flyby.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const FLY = 1.5, FAR = 5.5, EVERY = 8.5, SMALL = .38, RED = '#e5342a';      // seconds: the first flight, the later ones, and between them

export function foot({ el, reduce }) {
  const title = el.querySelector('.foot__title'), puffs = el.querySelector('.foot__trail'), craft = el.querySelector('.foot__plane');
  if (reduce) return;
  title.setAttribute('aria-label', title.textContent); const inner = document.createElement('span'); inner.setAttribute('aria-hidden', 'true'); inner.textContent = title.textContent; title.replaceChildren(inner);
  const letters = split(inner), ctx = puffs.getContext('2d'), pen = craft.getContext('2d');
  let W = 1, H = 1, em = 1, size = 1, jet = null, t = -1, last = 0, on = false, near = null;
  function layout() {
    W = puffs.clientWidth; H = puffs.clientHeight; em = parseFloat(getComputedStyle(title).fontSize); size = em * 1.9;
    puffs.width = Math.round(W); puffs.height = Math.round(H); sized(craft, size);
    const left = (W - title.offsetWidth) / 2; for (const l of letters) l.x = left + l.s.offsetLeft + l.s.offsetWidth / 2;
  }
  const show = () => {
    letters.forEach((l, k) => land(l, k, t - (l.x + size * .6) / (W + size * 1.2) * FLY));
    const n = t < EVERY * .6 ? 0 : Math.floor((t + EVERY * .4) / EVERY), first = n === 0, start = first ? 0 : n * EVERY - EVERY * .4, fly = first ? FLY : FAR, p = (t - start) / fly;
    const s = size * (first ? 1 : SMALL), high = first ? 0 : [-.30, -.29, -.31][n % 3];
    const at = (q) => ({ x: mix(-s * .6, W + s * .6, q), y: H * (.5 + high) + ((first ? .16 : .05) * (.5 - q) + (first ? .04 : .012) * Math.sin(q * Math.PI * 2)) * Math.min(W, H) });
    if (near !== first) { near = first; el.classList.toggle('is-far', !first); }
    ctx.clearRect(0, 0, W, H); trail(ctx, { at, t: t - start, fly, size: s, em: em * (first ? 1 : .32), seed: n, life: first ? 1.3 : 1.7 });
    const flying = p > 0 && p < 1; craft.style.visibility = flying && jet ? 'visible' : 'hidden';
    if (flying && jet) {
      const a = at(p), b = at(p + .01); place(craft, a, size); if (!first) craft.style.transform += ` scale(${SMALL})`;
      jet.draw(pen, RED, .5 + Math.sin(p * Math.PI * 2 + n) * .25, Math.atan2(a.y - b.y, b.x - a.x), -.42 + .3 * p);
    }
  };
  function tick(now) {
    if (!on) return; requestAnimationFrame(tick);
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    if (t < 0) { const r = title.getBoundingClientRect(); if (r.top + r.height / 2 < innerHeight * .12 || !jet) return; t = 0; }      // the page comes down into view
    t += dt; show();
  }
  const clear = () => { t = -1; near = null; letters.forEach((l, k) => land(l, k, -1)); ctx.clearRect(0, 0, W, H); craft.style.visibility = 'hidden'; };
  import('./plane.js').then(({ plane }) => { jet = plane(); }).catch(() => { jet = null; craft.remove(); puffs.remove(); letters.forEach((l, k) => land(l, k, 9)); on = false; });
  layout(); clear(); addEventListener('resize', layout); document.fonts?.ready.then(layout);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) { on = false; clear(); } }).observe(el);
}
