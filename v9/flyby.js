// V9 · the loader: "Worked with", and one big name at a time. A plane flies across for each: the letters of the last name
// lift off as it reaches them, and the next name lands in the cloud it leaves behind. Everything follows from one clock (t).
// When it's done, and nobody is scrolling, it moves on by itself, once; it's ready again from the top of the page.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const back = (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2;      // a little past, then home

const TURN = 1.5, FLY = 1.25, HOLD = .55;      // seconds: from plane to plane, across the screen, and on the last name
const COLOR = ['#0fa35e', '#6428dc', '#f26a1b'];      // as their icons in the intro
const RISE = [.16, .10, .20];      // how much each flight climbs, in screen heights

// what the loader and the footer (foot.js) share
export const split = (el) => { const say = el.textContent; el.textContent = ''; return [...say].map((c) => { const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00a0' : c; el.append(s); return { s, x: 0, was: '' }; }); };
const put = (l, y, r, z, o) => { const key = [y, r, z, o].map((v) => v.toFixed(3)).join(); if (key === l.was) return; l.was = key; l.s.style.transform = `translateY(${y.toFixed(3)}em) rotate(${r.toFixed(2)}deg) scale(${z.toFixed(3)})`; l.s.style.opacity = o.toFixed(3); };
// a letter, by the seconds since the plane went over it
export const land = (l, k, over) => { const u = clamp((over - .05) / .5), e = back(u); put(l, mix(.55, 0, e), mix(k % 2 ? 16 : -16, 0, e), mix(.5, 1, e), clamp(u * 3)); };
export const lift = (l, k, over) => { const u = clamp((over + .24) / .3), e = u * u; put(l, -.6 * e, (k % 2 ? -22 : 22) * e, 1 - .3 * e, 1 - smooth(u)); };
// the trail: balls of cloud, each growing and thinning from the moment the plane drops it. at(q): where the plane was at q
let ball = null;
export function trail(ctx, { at, t, fly, size, em, seed = 0, life = 1.15 }) {
  if (!ball) {
    ball = document.createElement('canvas'); ball.width = ball.height = 128;
    const c = ball.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, .9], [.35, .62], [.7, .16], [1, 0]].forEach(([o, a]) => g.addColorStop(o, `rgba(255, 255, 255, ${a})`)); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  }
  for (let k = 0; k < 90; k++) {
    const q = k / 90, age = t - q * fly; if (age < .02 || age > life) continue;
    const a = at(q), n = Math.sin(k * 12.99 + seed * 7.1) * 43758.5, r = n - Math.floor(n), g = age / life, d = em * mix(.3, .5 + r * .5, 1 - (1 - g) ** 2);
    ctx.globalAlpha = .4 * (1 - g) ** 1.5 * clamp(age / .12); ctx.drawImage(ball, a.x - size * .28 - d / 2, a.y + size * .03 + (r - .5) * em * (.1 + .24 * g) - d / 2, d, d);
  }
  ctx.globalAlpha = 1;
}
export const place = (craft, a, size) => { craft.style.transform = `translate(${(a.x - size / 2).toFixed(2)}px, ${(a.y - size / 2).toFixed(2)}px)`; };
export const sized = (craft, size) => { craft.style.width = craft.style.height = `${size}px`; craft.width = craft.height = Math.round(Math.min(900, size * Math.min(2, devicePixelRatio))); };

export function flyby({ el, reduce, next }) {
  const names = [...el.querySelectorAll('.flyby__names b')].map((b) => ({ b, letters: split(b) }));
  if (reduce) return { layout() {}, step() {} };
  const END = TURN * (names.length - 1) + FLY + HOLD, puffs = el.querySelector('.flyby__trail'), craft = el.querySelector('.flyby__plane'), ctx = puffs.getContext('2d'), pen = craft.getContext('2d');
  const load = { t: 0, ready: true, idle: 0, far: 0, was: -1 };
  let W = 1, H = 1, size = 1, em = 1, jet = null;
  import('./plane.js').then(({ plane }) => { jet = plane(); layout(); }).catch(() => craft.remove());

  function layout() {
    W = el.clientWidth; H = el.clientHeight; if (!W) return;
    em = parseFloat(getComputedStyle(names[0].b).fontSize); size = em * 2.1;
    puffs.width = Math.round(W); puffs.height = Math.round(H);
    sized(craft, size);
    for (const n of names) { const left = n.b.offsetLeft - n.b.offsetWidth / 2; for (const l of n.letters) l.x = left + l.s.offsetLeft + l.s.offsetWidth / 2; }
    load.was = -1;
  }
  // flight i at p (0 → 1): off one side of the screen to off the other
  const path = (i, p) => ({ x: mix(-size * .6, W + size * .6, p), y: H * .5 + (RISE[i] * (.5 - p) + .045 * Math.sin(p * Math.PI * 2)) * Math.min(H, W) });
  const when = (x) => (x + size * .6) / (W + size * 1.2);      // the p at which it's over x

  function show(t) {
    const now = Math.min(names.length - 1, Math.floor(t / TURN)), p = (t - now * TURN) / FLY;
    names.forEach(({ b, letters }, i) => {
      if (i !== now && i !== now - 1) { b.style.visibility = 'hidden'; return; }
      b.style.visibility = 'visible';
      letters.forEach((l, k) => {
        const over = (p - when(l.x)) * FLY;      // seconds since the plane went over it
        (i === now ? land : lift)(l, k, over);
      });
    });
    ctx.clearRect(0, 0, W, H);
    for (let i = Math.max(0, now - 1); i <= now; i++) trail(ctx, { at: (q) => path(i, q), t: t - i * TURN, fly: FLY, size, em, seed: i });
    // the plane
    const flying = p > 0 && p < 1; craft.style.visibility = flying ? 'visible' : 'hidden';
    if (flying && jet) {
      const a = path(now, p), b = path(now, p + .01), up = Math.atan2(a.y - b.y, b.x - a.x);
      place(craft, a, size);
      jet.draw(pen, COLOR[now], .5 + Math.sin(p * Math.PI * 2 + now) * .3, up, -.42 + .3 * p);
    }
  }

  return {
    layout,
    // up: how far the section is from the middle, in screens. s: the scroll, in screens
    step(dt, moved, up, s) {
      load.idle = moved ? 0 : load.idle + dt; load.far = Math.max(load.far, s);
      if (s < .1) { load.t = 0; load.ready = true; load.far = 0; }
      if (s > 1.6 || s < load.far - .2) load.ready = false;
      if (up < .16 && up > -.4) load.t = Math.min(END, load.t + dt);
      if (load.t !== load.was && up < .66 && up > -.9) { load.was = load.t; show(load.t); }
      if (load.ready && load.t >= END && load.idle > .2 && s > .4) { load.ready = false; next?.(); }
    },
  };
}
