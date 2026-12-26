// V8 · the ride: V7's cabin (../v7/ride.js), with a way down to it.
//
//   fold 1       the hero, over its own sky.
//   fold 2       the camera sinks: the hero leaves upwards, "worked with" goes by over a sea of cloud, then it's all blue and the text
//                lights up letter by letter with the scroll. (story)
//   fold 3       the blue clears, and the camera pulls back from it: it was the view from a cabin window. The
//                case studies come in there, one window after another. (POSES)
//
//   The camera, the baked light, the see-through canvas and the shades work as described in V7.
import { ring, rise, inside, BAKE } from '../v7/window.js';
import { sheetView } from '../v7/sheet.js';
import { clouds } from './clouds.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const glide = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const LENS = 1.6;                    // focal length in screen heights
const GLASS = -.15, OUT = -.27;      // how far behind the wall the pane is, and the things outside it
const UP = .665, TOP = .29;          // how far a shade travels, and where its edge rests when it's up

// the scroll, in screens. The clouds got a bit more (EXTRA) for "worked with", so what comes after them is timed
// as before and moved along by it: late(p)
const EXTRA = .6, SCREENS = 10.5 + EXTRA, at = (screens) => screens / SCREENS, late = (p) => (p * 10.5 + EXTRA) / SCREENS;

// p, which window it's level with, how far back it is (0 the glass fills the screen, 1 sat in the seat)
const POSES = [
  [0, 0, 0], [.325, 0, 0], [.445, 0, 1], [.505, 0, 1],                                          // folds 1 and 2; pull back from NIFT's window
  [.585, 1, 1], [.635, 1, 1], [.715, 2, 1], [.765, 2, 1], [.845, 3, 1], [.895, 3, 1],          // Zee5, Zepto, INDmoney
  [.95, 4, 1], [.955, 4, 1], [1, 4, 0],                                                        // an empty seat; out through the glass
].map(([p, ...pose]) => [p && late(p), ...pose]);
const SEATS = 5;
export const RIDE = { screens: SCREENS, first: late(.475), intro: late(.165) };

// a value along the scroll: smooth through its points, never past them (Fritsch–Carlson)
const track = (P) => {
  const n = P.length, D = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), M = P.map((_, i) => (i === 0 || i === n - 1 ? 0 : D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i])));
  return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * M[i + 1]; };
};
// fold 2, in screen heights: where the hero, "worked with", and the text are
const HERO = track([[0, 0], [at(1.2), -1.35]]), WITH = track([[at(.12), .66], [at(.78), 0], [at(1.45), -.05], [at(2.2), -.80]]);
// the clouds hold still behind it all; what changes is how much blue lies over them
const TINT = track([[0, .62], [at(1.45), .62], [late(.155), 1], [late(.285), 1], [late(.385), 0]]);
const TEXT = track([[late(.075), .80], [late(.16), 0], [late(.28), 0], [late(.355), -.85]]), LIT = [late(.16), late(.274)];

export function ride({ reduce, fine, sound, next }) {
  const sec = document.querySelector('.ride'), phones = [...sec.querySelectorAll('.ride__phone')];
  const hero = sec.querySelector('.hero'), photo = sec.querySelector('.ride__photo');
  const blue = sec.querySelector('.story__blue'), text = sec.querySelector('.story'), worked = sec.querySelector('.with--fold'), letters = [];
  const marks = []; let puffy = null;
  {   // each letter on its own, kept together in words; screen readers get the sentence. A company (<b>) also gets
      // its puffy icon in front of it (puffs.js)
    const say = text.textContent, all = document.createElement('span'), span = (cls, t) => { const e = document.createElement('span'); if (cls) e.className = cls; if (t) e.textContent = t; return e; };
    all.setAttribute('aria-hidden', 'true');
    let word = null;
    const put = (t, into) => { for (const ch of t) { const s = span('', ch); into.append(s); letters.push({ s, o: -1 }); } };
    text.childNodes.forEach((n) => {
      if (n.nodeName === 'B') {
        const from = letters.length, puff = document.createElement('canvas'); puff.className = 'story__puff'; word = span('story__word'); word.append(puff);
        n.textContent.split(/( )/).forEach((t) => (t === ' ' ? word.append('\u00a0') : put(t, word))); all.append(word); marks.push({ puff, from, on: -1 }); return;
      }
      n.textContent.split(/( )/).forEach((t) => { if (t === ' ') { all.append(' '); word = null; } else if (t) { if (!word) all.append(word = span('story__word')); put(t, word); } });
    });
    text.replaceChildren(span('sr-only', say), all);
  }
  // the loader: about a second for each name. When it's done, and nobody is scrolling, it moves on by itself, once;
  // it's ready again from the top of the page
  const names = [...worked.querySelectorAll('.with__wheel b')], TURN = 1.05, FULL = TURN * names.length;
  const load = { t: 0, ready: true, idle: 0, far: 0, was: -1 };
  const showNames = (turned, go) => {
    names.forEach((el, i) => { const y = i - turned, d = Math.abs(y); el.style.transform = `translateY(${(y * 100).toFixed(2)}%)`; el.style.opacity = (d < 1 ? 1 - .68 * d : .32 - .12 * (d - 1)).toFixed(3); });
    worked.style.setProperty('--go', go.toFixed(4));
  };
  if (reduce) { showNames(1, .5); names.forEach((el) => { el.style.opacity = 1; }); } else showNames(0, 0);
  function loader(dt, moved, up) {
    const s = P * SCREENS; load.idle = moved ? 0 : load.idle + dt; load.far = Math.max(load.far, s);
    if (s < .1) { load.t = 0; load.ready = true; load.far = 0; }
    if (s > 1.6 || s < load.far - .2) load.ready = false;
    if (up < .3 && up > -.4) load.t = Math.min(FULL + .3, load.t + dt);
    if (load.t !== load.was) { load.was = load.t; let turned = 0; for (let i = 1; i < names.length; i++) turned += 1 - (1 - clamp((load.t - i * TURN) / .6)) ** 4; showNames(turned, smooth(clamp(load.t / FULL))); }
    if (load.ready && load.t >= FULL + .3 && load.idle > .2 && s > .4) { load.ready = false; next?.(); }
  }
  import('./puffs.js').then(({ puffs }) => { puffy = puffs(marks.map((m) => m.puff)); marks.forEach((_, i) => puffy.draw(i, 0, { x: 0, y: 0 })); }).catch(() => marks.forEach((m) => m.puff.remove()));
  const view = sheetView({ reduce });
  let W = 1, H = 1, F = 1, S = 1, gl = null, P = 0;             // F: focal length in px; S: px per unit at the wall, seated
  const fit = { d0: 1, d1: 1, pitch: 1, y: 0 };

  const wins = [...sec.querySelectorAll('.pane')].map((el, i) => {
    const hit = document.createElement('div'); hit.className = 'pane__hit'; el.prepend(hit);
    return { i, n: i, X: 0, el, hit, phone: phones[i], btn: el.querySelector('[data-shade]'), hasCase: !!el.dataset.case, data: el.dataset, p: i ? 0 : 1, v: 0, goal: null, held: false, notch: 0, touched: !i, dwell: 0, k: 1, ph: 1 };
  });
  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; F = H * LENS;
    // seated: the whole window and some of the wall; on a tall screen it moves up to leave room for the words
    const tall = W / H < 1.15, tallView = Math.max(.80 / (W / H), 1.55);
    const seen = tall ? tallView : 1.07;
    fit.d1 = seen * LENS; fit.y = tall ? -seen * .13 : 0; S = F / fit.d1;
    fit.pitch = Math.max(1.02, seen * W / H * 1.03, seen * W / H / 2 + .43);      // so only one is in view, and the joints stay out of it
    // at the glass: as far back as it can be with nothing but sky in the corners
    let far = 1; const clear = (d) => { const k = (d - GLASS) / F, x = W / 2 * k + .006, y = H / 2 * k + .006; return y < TOP - .02 && inside(x, y, ring(0)) < 0; };
    while (far > .02 && !clear(far)) far -= .002;
    fit.d0 = far;
    for (const w of wins) {
      w.X = w.n * fit.pitch;
      const o = ring(.24), gw = o.a * 2 * S * .93, gh = o.b * 2 * S * .93;
      Object.assign(w.hit.style, { left: `${-gw / 2}px`, top: `${-gh / 2}px`, width: `${gw}px`, height: `${gh}px` });
      w.phone.style.height = `${.44 * F / (fit.d1 - OUT)}px`; w.travel = UP * S; w.ph0 = w.phone.offsetHeight;
    }
    sec.classList.toggle('is-tall', tall);
    sec.style.setProperty('--u', `${S}px`);
    gl?.resize();
  }

  /* ───────── the shades (as in V6) ───────── */
  const say = (w) => {
    const up = (w.goal ?? w.p) > .5;
    w.btn.textContent = up ? 'Close shade ↓' : 'Open shade ↑'; w.btn.setAttribute('aria-expanded', up);
    w.hit.classList.toggle('is-clear', w.p > .6 && w.hasCase);
  };
  const go = (w, to) => { w.goal = to; if (reduce) { w.p = to; w.goal = null; w.v = 0; } say(w); };
  const toggle = (w) => { w.touched = true; go(w, (w.goal ?? w.p) > .5 ? 0 : 1); };
  let chimed = false;
  function shade(w, dt) {
    if (w.held) return;
    if (w.goal !== null) {
      w.v += ((w.goal - w.p) * 38 - w.v * 10.5) * dt; w.p += w.v * dt;
      if (Math.abs(w.goal - w.p) < .0006 && Math.abs(w.v) < .004) { w.p = w.goal; w.v = 0; w.goal = null; }
    } else if (w.v) { w.v *= Math.exp(-dt * 7); w.p += w.v * dt; if (Math.abs(w.v) < .01) w.v = 0; }
    if (w.p > 1) { if (w.v > .9) sound.thud(); w.p = 1; w.v *= -.22; } else if (w.p < 0) { if (w.v < -.9) sound.thud(); w.p = 0; w.v *= -.22; }
  }
  const ratchet = (w) => {
    const n = Math.floor(w.p * 15);
    if (n !== w.notch) { w.notch = n; if (w.touched) { sound.tick(Math.abs(w.v)); if (w.held) navigator.vibrate?.(4); } say(w); }
    if (!chimed && wins.every((o) => o.p > .9) && wins.some((o) => o.touched)) { chimed = true; sound.chime(); }
  };
  const onGlass = (w) => w.p > .6;
  for (const w of wins) {
    let y0 = 0, p0 = 0, moved = false, lt = 0;
    w.hit.addEventListener('pointerdown', (e) => {
      if (e.button || e.pointerType === 'touch') return;
      e.preventDefault(); w.hit.setPointerCapture(e.pointerId); w.hit.classList.add('is-held');
      y0 = e.clientY; p0 = w.p; moved = false; lt = performance.now(); w.held = true; w.goal = null; w.v = 0; w.touched = true;
    });
    w.hit.addEventListener('pointermove', (e) => {
      if (!w.held) return;
      if (Math.abs(e.clientY - y0) > 5) moved = true;
      if (!moved) return;
      const now = performance.now(), dt = Math.max(4, now - lt) / 1000, np = clamp(p0 - (e.clientY - y0) / (w.travel * w.k));
      w.v = mix(w.v, clamp((np - w.p) / dt, -7, 7), .5); w.p = np; lt = now;
    });
    const up = (e) => {
      if (!w.held) return;
      w.held = false; w.hit.classList.remove('is-held');
      if (e.type === 'pointercancel') { say(w); return; }
      if (!moved) { w.v = 0; if (onGlass(w) && w.hasCase) open(w); else toggle(w); return; }
      if (performance.now() - lt > 90) w.v = 0;
      // flicked, it runs to the end; let go gently, it stays (unless it's nearly there anyway)
      if (w.v > 1.1 || (w.p > .8 && w.v > -1.1)) go(w, 1); else if (w.v < -1.1 || w.p < .08) go(w, 0); else { w.v = 0; say(w); }
    };
    w.hit.addEventListener('pointerup', up); w.hit.addEventListener('pointercancel', up);
    w.hit.addEventListener('click', (e) => { if (e.pointerType === 'touch') { if (onGlass(w) && w.hasCase) open(w); else toggle(w); } });
    w.btn.addEventListener('click', () => toggle(w));
    w.el.querySelector('[data-read]')?.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;      // new-tab clicks go to the full case study
      e.preventDefault(); w.from = e.currentTarget; open(w);
    });
  }

  /* ───────── out through the glass, into a case study ───────── */
  const dive = { t: 0, from: 0, to: 0, at: 0, w: null };
  const fly = (w, to, delay = 0) => { dive.w = w; dive.from = dive.t; dive.to = to; dive.at = performance.now() + delay; };
  function open(w) {
    if (view.busy() || dive.t) return;
    w.touched = true; const wait = w.p < .85 && !reduce ? 420 : 0; go(w, 1);
    setTimeout(() => view.open(w, {
      rect: () => w.phone.getBoundingClientRect(),
      start: () => fly(w, 1), end: () => fly(w, 0, 330),
      hide: (on) => { w.hidden = on; w.phone.style.opacity = on ? 0 : ''; },
      done: () => { dive.t = 0; dive.w = null; last = 0; },
    }), wait);
  }

  /* ───────── the camera ───────── */
  const cam = { seat: 0, back: 0 };
  function aim(p) {
    let i = 0; while (i < POSES.length - 2 && p > POSES[i + 1][0]) i++;
    const a = POSES[i], b = POSES[i + 1], t = glide(clamp((p - a[0]) / (b[0] - a[0])));
    cam.seat = mix(a[1], b[1], t); cam.back = mix(a[2], b[2], t);
    // it leans back a little between seats
    cam.lean = a[1] !== b[1] ? Math.sin(t * Math.PI) * .1 : 0;
  }

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine && !reduce) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });
  let on = false, last = 0, clock = 20, speed = 0, p0 = 0;
  const px = (v) => v.toFixed(2);
  function tick(t) {
    if (!on) return;
    requestAnimationFrame(tick);
    if (view.covers()) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t; if (!reduce) clock += dt;
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    speed = mix(speed, clamp(Math.abs(P - p0) / dt * 3.2), .06); const moved = Math.abs(P - p0) > 2e-6; p0 = P;
    aim(P);
    if (dive.w && dive.at <= performance.now()) dive.t = mix(dive.from, dive.to, ease(clamp((performance.now() - dive.at) / 900)));
    const q = dive.t, back = cam.back * (1 - q), sway = back * back;
    // distances to the pane multiply, so the pull back feels even all the way
    const g0 = fit.d0 - GLASS, g1 = fit.d1 - GLASS, ez = GLASS + g0 * (g1 / g0) ** back * (1 + cam.lean);
    const ex = (dive.w ? mix(cam.seat * fit.pitch, dive.w.X, q) : cam.seat * fit.pitch) + (ptr.x * .055 + (reduce ? 0 : Math.sin(clock * .61) * .0022)) * sway;
    const ey = fit.y * smooth(back) + (-ptr.y * .03 + (reduce ? 0 : Math.sin(clock * .83) * .003 + Math.sin(clock * 2.3) * .0008)) * sway;
    // where a point lands on the screen: px per unit at depth z, and its place
    const K = (z) => F / (ez - z), X = (x, z) => W / 2 + (x - ex) * K(z), Y = (y, z) => H / 2 + (ey - y) * K(z);

    // folds 1 and 2: everything goes up past the camera as it sinks
    const hy = HERO(P), ty = TEXT(P), early = hy > -1.34;
    hero.style.visibility = photo.style.visibility = early ? 'visible' : 'hidden';
    if (early) { hero.style.transform = `translateY(${px(hy * H * 1.06)}px)`; photo.style.transform = `translateY(${px(hy * H)}px)`; }
    blue.style.opacity = TINT(P).toFixed(3);
    const wy = WITH(P), shown = wy < .655 && wy > -.79; worked.style.visibility = shown ? 'visible' : 'hidden'; if (shown) worked.style.transform = `translateY(${px(wy * H)}px)`;
    if (!reduce) loader(dt, moved, wy);
    const reading = ty < .79 && ty > -.84; text.style.visibility = reading ? 'visible' : 'hidden';
    if (reading) {
      text.style.transform = `translateY(calc(-50% + ${px(ty * H)}px))`;
      const head = clamp((P - LIT[0]) / (LIT[1] - LIT[0])) * (letters.length + 12);
      letters.forEach((l, i) => { const o = +mix(.16, 1, clamp((head - i) / 12)).toFixed(2); if (o !== l.o) l.s.style.opacity = l.o = o; });
      marks.forEach((m, i) => {      // the icon springs up as the light gets to it
        const k = clamp((head - m.from + 2) / 13), on = +(1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2).toFixed(3);
        if (on !== m.on) { m.on = on; m.puff.style.transform = `scale(${mix(.62, 1, on).toFixed(3)}) rotate(${((1 - on) * -14).toFixed(1)}deg)`; m.puff.style.opacity = mix(.14, 1, clamp(k * 1.8)).toFixed(3); }
        puffy?.draw(i, clock, ptr);
      });
    }
    for (const w of wins) {
      for (let i = 0; i < 4; i++) shade(w, dt / 4);
      ratchet(w);
      // level with a window for a moment, its shade goes up by itself; the next one along is left ajar
      const off = Math.abs(w.n - cam.seat);
      if (back > .97 && !w.touched && !reduce) {
        if (off < .2) { w.dwell += dt; if (w.dwell > .12 && w.goal !== 1 && w.p < 1) go(w, 1); }
        else if (off < .8 && w.p === 0 && w.goal === null) go(w, .1);
      }
      if (reduce && back > .5 && !w.touched) w.p = 1;
      const show = off < 1.2 && (back > .12 || dive.w) && P < late(.953);
      w.el.style.visibility = w.phone.style.visibility = show ? 'visible' : 'hidden';
      if (!show) continue;
      w.k = K(0) / S;
      w.el.style.transform = `translate(${px(X(w.X, 0))}px, ${px(Y(0, 0))}px) scale(${w.k.toFixed(4)})`;
      w.el.style.setProperty('--near', (smooth(clamp(1.35 - off * 2.6)) * smooth(clamp((back - .72) / .26))).toFixed(3));
      w.el.style.pointerEvents = off < .3 && back > .9 ? 'auto' : 'none';
      const k = K(OUT) / (F / (fit.d1 - OUT)); w.ph = w.ph0 * k;
      if (!w.hidden) {
        const bx = Math.sin(clock * .5 + w.i * 2.1) * .006, by = Math.sin(clock * .72 + w.i * 1.3) * .008 - .012 - (w.i || dive.w ? 0 : (1 - smooth(clamp((back - .35) / .6))) * .62);      // the first one floats up into view
        w.phone.style.transform = `translate(${px(X(w.X + bx, OUT))}px, ${px(Y(by, OUT))}px) scale(${k.toFixed(4)}) perspective(1100px) rotateY(${(Math.sin(clock * .37 + w.i * 2) * 7 + ptr.x * 8).toFixed(2)}deg) rotate(${(-2 + Math.sin(clock * .43 + w.i) * 1.6).toFixed(2)}deg) translate(-50%, -50%)`;
      }
    }
    sound.follow(.55, speed, back * .85);
    document.documentElement.classList.toggle('is-under', P > at(.58) && P < late(.985));
    document.documentElement.classList.toggle('is-up', P >= late(.985));
    const box = sec.getBoundingClientRect();
    document.documentElement.classList.toggle('is-seated', back > .32 && box.top < 60 && box.bottom > 60);
    gl?.render({ dt, clock, ex, ey, ez, ptr, back, q });
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) { on = false; document.documentElement.classList.remove('is-seated', 'is-under'); }
  }, { rootMargin: '30% 0px' }).observe(sec);

  layout();
  addEventListener('resize', layout);
  scene({ sec, wins, fit, size: () => [W, H, F] })
    .then((g) => { gl = g; layout(); g.warm(); })
    .catch((e) => { console.warn('V8: no WebGL', e); sec.classList.add('is-flat'); wins.forEach((w) => { w.touched = true; go(w, 1); }); });
  return { progress(p) { P = p; } };
}

/* ───────── drawing ───────── */
async function scene({ sec, wins, fit, size }) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const canvas = (cls) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); sec.append(c); return c; };
  const make = (cls, o) => new THREE.WebGLRenderer({ canvas: canvas(cls), alpha: true, ...o });
  const light = await new THREE.TextureLoader().loadAsync('../v7/assets/light.png'); light.generateMipmaps = true; light.anisotropy = 8;

  const out = make('ride__sky', { antialias: false }), air = clouds(THREE, out), U = air.U;
  const cab = make('ride__cabin', { antialias: true }); cab.setClearColor(0, 0); cab.sortObjects = true;
  const world = new THREE.Scene(), eye = new THREE.PerspectiveCamera(2 * Math.atan(.5 / LENS) * 180 / Math.PI, 1, .01, 30);

  /* ── the shell: rings from the glass out to the edge of the panel, all one surface ── */
  const N = 40;
  const outline = ({ a, b, r }) => { const p = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], c) => { for (let i = 0; i <= N; i++) { const t = (c + i / N) * Math.PI / 2; p.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]); } }); return p; };
  const shell = () => {
    const ss = []; for (let i = 0; i <= 200; i++) ss.push(-.012 + 1.092 * i / 200);
    const rings = ss.map((s) => [outline(ring(s)), rise(s), s]);
    // then flat wall, out to the joint with the next panel
    const edge = outline({ a: fit.pitch / 2, b: 2.4, r: .001 }), from = outline(ring(1.08));
    for (const t of [.03, .1, .25, .5, 1]) rings.push([from.map((p, i) => [mix(p[0], edge[i][0], t), mix(p[1], edge[i][1], t)]), 0, 1.08 + t]);
    const pos = [], s = [], idx = [], n = rings[0][0].length;
    rings.forEach(([p, z, k]) => p.forEach(([x, y]) => { pos.push(x, y, z); s.push(k); }));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; idx.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const o1 = ring(1), common = `
    float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    vec3 film(vec3 x){ x = max(x,0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    vec4 print(vec3 c){ c = pow(film(c), vec3(1./2.2)); c += (hash(gl_FragCoord.xy*.731)-.5)/110.; return vec4(c, 1.); }`;
  const wallU = { light: { value: light }, half0: { value: .5 } };
  const shellMat = (open, day) => new THREE.ShaderMaterial({
    uniforms: { ...wallU, open: { value: open }, day: { value: new THREE.Color(...day) } },
    vertexShader: `attribute float s; varying float S; varying vec3 O, V, Nn; void main(){ S = s; O = position; Nn = normal; vec4 w = modelMatrix*vec4(position,1.); V = cameraPosition - w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying float S; varying vec3 O, V, Nn; uniform sampler2D light; uniform float open, half0; uniform vec3 day; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float band(float a, float b){ float f = fwidth(S)*1.2+.002; return smoothstep(a-f,a+f,S)*(1.-smoothstep(b-f,b+f,S)); }
      void main(){
        vec3 N = normalize(Nn), E = normalize(V); if (N.z < 0.) N = -N;
        vec2 uv = clamp(O.xy/vec2(${BAKE.x},${BAKE.y})*.5+.5, vec2(.0835), vec2(.9165)); vec2 L = texture2D(light, uv).rg; L *= L*2.;
        { float sum = L.x, wt = 1., R0 = .016*smoothstep(.30,.42,S); for (int i = 0; i < 12; i++) { float a = float(i)*2.4, q = R0*sqrt(float(i)+.5)*.5; float v = texture2D(light, clamp(uv+vec2(cos(a),sin(a))*q, vec2(.0835), vec2(.9165))).r; sum += v*v*2.; wt += 1.; } L.x = sum/wt; }   // the edge of the daylight, softened
        float px = fwidth(O.x)+1e-6, out1 = rr(O.xy, vec2(${o1.a},${o1.b}), ${o1.r}), wall = smoothstep(1.02,1.05,S), frame = 1.-smoothstep(.285,.31,S);
        float seal = max(band(.09,.112), band(.232,.256));
        // the shade's own shadow, and how much daylight it lets past
        float edge = mix(-.375,.29,open), lit = open*(.62+.38*smoothstep(-.1,.5,edge-O.y)) + .035;
        float hood = 1.-.55*smoothstep(edge-.075,edge+.01,O.y)*frame;
        // ── what it's made of
        float grain = vn(O.xy*900.)*.6+vn(O.xy*1900.)*.4, fine = 1.-smoothstep(.0006,.0022,px);
        vec3 plastic = vec3(.250,.250,.254), pale = vec3(.44,.50,.555), hide = vec3(.060,.049,.043);
        vec3 alb = mix(plastic, pale, frame); alb = mix(alb, vec3(.018,.022,.028), seal);
        // the wall: a fine matt panel, with a joint halfway to the next window
        float pore = vn(O.xy*210.)*.5+vn(O.xy*430.+7.)*.35+vn(O.xy*70.)*.15; float jx = half0-abs(O.x);
        alb = mix(alb, hide*(.95+.10*pore*fine), wall);
        vec2 e = vec2(.0012,0.); float p1 = vn((O.xy+e.xy)*430.+7.)+vn((O.xy+e.xy)*210.), p2 = vn((O.xy+e.yx)*430.+7.)+vn((O.xy+e.yx)*210.), pc = vn(O.xy*430.+7.)+vn(O.xy*210.);
        N = normalize(N - vec3(p1-pc,p2-pc,0.)*.045*wall*fine - vec3(vn(O.xy*900.+3.)-.5, vn(O.yx*900.+9.)-.5, 0.)*.035*(1.-wall)*fine);
        float roll = smoothstep(.012,.0,jx)*wall; N = normalize(N + vec3(sign(O.x)*roll*.9,0.,0.));     // it rolls into the joint
        // ── light: daylight through the pane (baked), the cabin's own (baked), and what's washing the wall
        float below = smoothstep(.75,-.75,O.y), ao = clamp(L.y*1.15,0.,1.);
        vec3 cabin = mix(vec3(1.0,.93,.86), vec3(.80,.72,.68), below)*L.y*mix(.80,.50,frame);
        // the panel curves away overhead and at the floor
        float form = mix(1.12, .36, smoothstep(.10,.56,abs(O.y+.03))) * mix(1.12, .50, smoothstep(.52,1.0,S)) * mix(1., .72, smoothstep(.46,.30,S));
        float spill = open*exp(-max(S-.30,0.)/.24)*.34*(1.-.75*smoothstep(.12,.42,O.y));               // daylight wrapping round onto the frame
        vec3 c = alb*(day*(L.x*lit*hood*mix(1.02,1.0,frame) + spill*(1.-frame)) + cabin*mix(form,.8,frame));
        // the wall catches a warm glow from the lamp behind the bezel
        float gl0 = exp(-max(out1,0.)/.06)*1.0 + exp(-max(out1,0.)/.20)*.95 + .05; gl0 *= mix(.55,1.,smoothstep(.45,-.05,abs(O.y)-.1));
        vec3 wash = vec3(1.,.93,.86)*gl0*(.55+.45*open)*(.94+.12*N.x*sign(O.x));
        vec3 wc = alb*(cabin*.16 + wash*3.3)*mix(1.,.12,smoothstep(.0032,.0012,jx));
        wc *= mix(.05,1.,smoothstep(-.001,.013,out1));                                                    // the gap at the bezel's edge
        c = mix(c, wc, wall);
        // ── shine: the pane, and a long soft light overhead, seen in a satin finish
        vec3 R = reflect(-E,N); float fr = .04+.96*pow(1.-max(dot(N,E),0.),5.);
        float tz = (O.z+.15)/max(-R.z,.001); vec2 hit = O.xy+R.xy*tz; float soft = .08+.45*tz, win = smoothstep(soft,-soft,rr(hit,vec2(.25,.325),.235))*smoothstep(.02,.5,-R.z);
        float strip = smoothstep(.10,.62,R.y)*smoothstep(1.02,.60,R.y)*smoothstep(-.3,.5,R.z), side = smoothstep(.35,.95,abs(R.x))*smoothstep(-.2,.4,R.z);
        c += (day*win*lit*2.4*fr*3. + vec3(1.,.90,.80)*(strip*.62+side*.30)*(fr*1.9+.012))*ao*(1.-wall*.72)*(1.-seal*.5);
        // a hair of light along the very edge of the pane
        c += day*band(-.012,.012)*.35*lit;
        gl_FragColor = print(c*1.12);
      }`,
  });

  /* ── the shades ── */
  const Fn = '"GT America Extended", Archivo, Arial, sans-serif';
  await Promise.race([document.fonts.load('500 40px Archivo', 'AIR 18 ₹+%'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const face = (w) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1324; const x = c.getContext('2d');
    x.fillStyle = '#e9e5dd'; x.fillRect(0, 0, 1024, 1324);
    for (let y = 0; y < 1324; y += 33.1) { const g = x.createLinearGradient(0, y, 0, y + 33.1); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.14, 'rgba(255,255,255,0)'); g.addColorStop(.84, 'rgba(70,55,40,0)'); g.addColorStop(1, 'rgba(70,55,40,.24)'); x.fillStyle = g; x.fillRect(0, y, 1024, 33.1); }
    if (w) {
      x.textAlign = 'center'; x.fillStyle = '#d8241a'; if ('fontStretch' in x) x.fontStretch = 'expanded'; try { x.letterSpacing = '-12px'; } catch { /* older browsers */ }
      let s = 270; do { s -= 6; x.font = `500 ${s}px ${Fn}`; } while (x.measureText(w.data.metric).width > 690); x.fillText(w.data.metric, 506, 690);
      try { x.letterSpacing = '-1px'; } catch { /* same */ }
      x.fillStyle = '#4a4541'; x.font = `500 46px ${Fn}`; x.fillText(w.data.label, 512, 775);
    }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  };
  const SH = .775, SW = .60, shadeMat = (map) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, y0: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 u; varying vec3 O; void main(){ u = uv; vec4 w = modelMatrix*vec4(position,1.); O = (modelMatrix*vec4(position,1.)).xyz - (modelMatrix*vec4(0.,0.,0.,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec2 u; varying vec3 O; uniform sampler2D map; uniform float y0, open; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ vec3 a = pow(texture2D(map,u).rgb, vec3(2.2)); vec2 p = vec2(O.x, O.y+y0);
        float d = -rr(p, vec2(.283,.369), .265), sh = mix(.22,1.,smoothstep(-.012,.075,d))*mix(.5,1.,smoothstep(.40,.14,p.y));     // it sits back in the frame
        float glow = smoothstep(.0,.22,d);                                                                              // daylight behind it
        vec3 c = a*(vec3(.95,.88,.80)*.42*sh + vec3(1.,.97,.93)*.30*glow*(1.-open*.6));
        gl_FragColor = print(c); }`,
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#d9d6d0', roughness: .42 });
  const lamp = new THREE.DirectionalLight(0xfff2e4, 2.0); lamp.position.set(-.4, 1.4, 1.6); world.add(lamp, new THREE.HemisphereLight(0xffffff, 0x8a94a8, 1.3));

  const pane = new THREE.ShaderMaterial({      // the pane: a faint sheen, thicker at the rim, and the little breather hole
    transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { on: { value: 1 }, slide: { value: 0 } },
    vertexShader: 'varying vec2 O; void main(){ O = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 O; uniform float on, slide; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ float d = -rr(O, vec2(.25,.325), .235), x = O.x*.9 + O.y*.42 + slide;
        float sheen = (smoothstep(-.30,-.19,x)*(1.-smoothstep(-.19,-.165,x))*.11 + smoothstep(-.13,-.10,x)*(1.-smoothstep(-.06,-.045,x))*.06)*smoothstep(-.34,.30,O.y);
        float rim = exp(-max(d,0.)/.010)*.30 + exp(-max(d,0.)/.05)*.10, dark = exp(-max(d,0.)/.028)*.20;
        float r = length(O-vec2(0.,-.272)), f = fwidth(r), hole = 1.-smoothstep(.0024-f,.0024+f,r), halo = smoothstep(.0052+f,.0040,r)*(1.-hole);
        float w = sheen + rim*.5 + halo*.35; float a = clamp(w + dark*.55 + hole*.6, 0., 1.);
        gl_FragColor = vec4(vec3(.96,.98,1.)*w*(1.-hole), a)*on; }`,
  });

  const seats = [], group = new THREE.Group(); world.add(group);
  for (let n = -1; n <= SEATS; n++) {
    const g = new THREE.Group(), w = wins.find((o) => o.n === n), mat = shellMat(w ? 0 : 1, [.90, .97, 1.06]);
    const body = new THREE.Mesh(new THREE.BufferGeometry(), mat), sh = new THREE.Group(), sm = shadeMat(face(w));
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).translate(0, SH / 2, 0), sm);
    const rail = new THREE.Mesh(new RoundedBoxGeometry(SW, .024, .010, 4, .004), gripMat), grip = new THREE.Mesh(new RoundedBoxGeometry(.17, .017, .022, 5, .007), gripMat);
    rail.position.set(0, .012, .003); grip.position.set(0, .013, .010); sh.add(sheet, rail, grip); sh.position.z = -.104;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(.52, .67), pane); glass.position.z = GLASS + .002; glass.renderOrder = 5;
    g.add(body, sh, glass); group.add(g); seats.push({ n, g, w, body, mat, sh, sm });
  }

  let W = 1, H = 1, F = 1, pitch = 0, scale = .5, slow = .01;
  const ratio = () => Math.min(devicePixelRatio, 2), skySize = () => { out.setPixelRatio(scale * ratio()); out.setSize(W, Math.round(H * 1.5), false); };
  return {
    resize() {
      [W, H, F] = size(); cab.setPixelRatio(ratio()); cab.setSize(W, H, false); skySize();
      U.res.value.set(W, H * 1.5); U.mid.value.set(W / 2, H * .72); U.unit.value = H * .8; eye.aspect = W / H; eye.updateProjectionMatrix();
      if (pitch !== fit.pitch) { pitch = fit.pitch; wallU.half0.value = pitch / 2; const g = shell(); seats.forEach((s) => { s.body.geometry.dispose(); s.body.geometry = g; s.g.position.x = s.n * pitch; }); }
    },
    // draw everything once while the page is still loading in, so nothing has to be prepared mid-scroll
    warm() { seats.forEach((o) => { o.g.visible = true; o.g.traverse((m) => { m.frustumCulled = false; }); }); eye.position.set(0, 0, 2); cab.render(world, eye); seats.forEach((o) => o.g.traverse((m) => { m.frustumCulled = true; })); air.draw(); },
    render({ dt, clock, ex, ey, ez, ptr, back, q }) {
      slow = mix(slow, dt, .05); if (slow > .026 && scale > .22) { scale -= .07; slow = .012; skySize(); }
      U.T.value = clock * 1.3 + ex * .5; U.look.value.set(ptr.x, -ptr.y); U.bank.value = Math.sin(clock * .23) * .014; air.draw();
      const hide = back < .004 || q > .99; cab.domElement.style.visibility = hide ? 'hidden' : '';
      if (hide) return;
      pane.uniforms.on.value = smooth(clamp(back * 4)); pane.uniforms.slide.value = ptr.x * .03;
      for (const s of seats) {
        s.g.visible = Math.abs(s.g.position.x - ex) < pitch * 1.6; if (!s.g.visible) continue;
        const p = s.w ? s.w.p : 1, y = TOP - UP * (1 - p); s.sh.position.y = y; s.mat.uniforms.open.value = clamp(p); s.sm.uniforms.y0.value = y; s.sm.uniforms.open.value = clamp(p);
      }
      eye.position.set(ex, ey, ez); cab.render(world, eye);
    },
  };
}
