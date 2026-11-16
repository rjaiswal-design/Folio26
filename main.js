import { startHero } from './hero.js';
import { startFooterPaper } from './footer-paper.js';
import Lenis from 'lenis';

/* ───────── Smooth scroll (after atulkhola.com) ─────────
   The whole page eases toward the wheel's target (Lenis, lerp 0.1), so every scroll-driven
   scene, the journey's sideways walk above all, glides instead of stepping with each notch.
   It still moves the real window scroll, so every scroll listener keeps working. Touch keeps
   the native scroll; reduced motion skips it. */
const lenis = matchMedia('(prefers-reduced-motion: reduce)').matches ? null : new Lenis({ lerp: 0.1, syncTouch: false });
if (lenis) {
  window.lenis = lenis;   // handy from the console
  const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
  requestAnimationFrame(raf);
}

const canvas = document.querySelector('.hero__gl');
const hero = document.querySelector('.hero');
const topBar = document.querySelector('.bar--top');

/* ───────── Text scramble for mono labels ───────── */
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>';
function scramble(el, duration = 650) {
  const final = el.dataset.text ?? (el.dataset.text = el.textContent);
  const start = performance.now();
  cancelAnimationFrame(el._raf);
  const tick = (now) => {
    const p = Math.min(1, (now - start) / duration);
    const reveal = Math.floor(p * final.length);
    let out = '';
    for (let i = 0; i < final.length; i++) {
      const c = final[i];
      out += i < reveal || c === ' ' || c === '.' || c === '@' || c === ':'
        ? c
        : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    }
    el.textContent = out;
    if (p < 1) el._raf = requestAnimationFrame(tick);
  };
  el._raf = requestAnimationFrame(tick);
}
const scrambleEls = [...document.querySelectorAll('[data-scramble]')];
scrambleEls.forEach((el) => {
  el.dataset.text = el.textContent;
  el.addEventListener('mouseenter', () => scramble(el, 420));
});

/* ───────── In-page links: one click, smooth glide ─────────
   The browser's own smooth scroll (CSS scroll-behavior) was getting cancelled on the first
   click, so links needed two. This drives the scroll directly instead: distance-based
   duration, ease-in-out (it's on-screen movement), lands just under the fixed nav, and
   hands control back the moment the user wheels, touches or presses a key. */
{
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  let anim = null;
  const cancel = () => { if (anim) { cancelAnimationFrame(anim); anim = null; } };
  ['wheel', 'touchstart', 'keydown'].forEach((t) => addEventListener(t, cancel, { passive: true }));

  const glideTo = (y) => {
    cancel();
    if (lenis) { lenis.scrollTo(y, { duration: Math.min(1.2, Math.max(0.5, Math.abs(y - scrollY) * 0.00035)), easing: easeInOut }); return; }
    const start = scrollY, dist = y - start;
    if (reduce || Math.abs(dist) < 2) { window.scrollTo(0, y); return; }
    const dur = Math.min(1200, Math.max(500, Math.abs(dist) * 0.35));
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, start + dist * easeInOut(p));
      anim = p < 1 ? requestAnimationFrame(step) : null;
    };
    anim = requestAnimationFrame(step);
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = a.getAttribute('href').slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    const navH = document.querySelector('.bar--top')?.offsetHeight || 0;
    // the footer is fixed behind the page, so 'Contact' means: scroll to the very end
    const y = id === 'top' ? 0 : id === 'contact' ? document.documentElement.scrollHeight - innerHeight
      : target.getBoundingClientRect().top + scrollY - navH;
    glideTo(Math.max(0, y));
    history.pushState(null, '', `#${id}`);
  });
}

/* ───────── Live Bangalore clock ───────── */
const clockEl = document.querySelector('.clock');
const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
function tickClock() {
  clockEl.dataset.text = `Bangalore · ${timeFmt.format(new Date())} IST`;
  if (!clockEl._raf) clockEl.textContent = clockEl.dataset.text;
}
tickClock();
setInterval(tickClock, 15000);

/* ───────── Pointer, shared with the hero scene ───────── */
const pointer = { x: 0, y: 0, nx: 0, ny: 0, active: false };
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect();
  pointer.x = e.clientX - r.left;
  pointer.y = e.clientY - r.top;
  pointer.nx = (pointer.x / r.width) * 2 - 1;
  pointer.ny = -(pointer.y / r.height) * 2 + 1;
  pointer.active = true;
});
hero.addEventListener('pointerleave', () => { pointer.active = false; });

/* ───────── Hero: photo + glass "hello" + fluid (see hero.js) ───────── */
startHero({
  canvas, hero, pointer,
  onReady() {
    hero.classList.add('is-ready');
    document.body.classList.add('is-ready');
    scrambleEls.filter((el) => hero.contains(el) || topBar.contains(el))
      .forEach((el, i) => setTimeout(() => scramble(el, 700), 400 + i * 40));
  },
});

/* ───────── Selected work: cards ─────────
   A soft glow follows the pointer across each card (eased, so it trails a little). On top of it,
   the glint from v1's work previews, ported as-is (sjfolio26.vercel.app, main.js): each frame the
   horizontal mouse speed (0–100px/frame) drives
     rotation   = speed mapped onto ±60° over 0–175, its sign set by the direction of travel and
                  whether the card sits in the top or bottom half of the screen
     brightness = speed mapped 1 → 8
   both eased toward their targets by 8% a frame (the wobble), so a flick swings the card and
   flashes it bright, and it settles back as the cursor slows. Only once the card has landed, and
   only on devices that really hover; touch gets the static card. */
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = { x: 0, y: 0 };
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
  const lerp = (a, b, n) => a + (b - a) * n;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const map = (v, a, b, c, d) => c + ((v - a) * (d - c)) / (b - a);

  document.querySelectorAll('.card').forEach((card) => {
    let raf = 0, tx = 0.7, ty = 0.4, x = 0.7, y = 0.4;
    let over = false, first = true, area = 'down', prev = { x: 0, y: 0 };
    const anim = { rot: 0, bri: 1 };
    const tick = () => {
      // the soft glow
      x += (tx - x) * 0.16; y += (ty - y) * 0.16;
      card.style.setProperty('--gx', `${(x * 100).toFixed(2)}%`);
      card.style.setProperty('--gy', `${(y * 100).toFixed(2)}%`);
      // the glint (v1)
      const landed = !card.style.transform && card.style.visibility !== 'hidden';
      let rot = 0, bri = 1;
      if (over && landed) {
        const b = card.getBoundingClientRect();
        if (first) area = b.top + b.height / 2 <= innerHeight / 2 ? 'up' : 'down';
        const dx = mouse.x - prev.x;
        const speed = clamp(Math.abs(dx), 0, 100);
        const swing = dx < 0 ? (area === 'up' ? 60 : -60) : (area === 'up' ? -60 : 60);
        rot = first || still ? 0 : map(speed, 0, 175, 0, swing);
        bri = first || still ? 1 : map(speed, 0, 100, 1, 8);
        first = false;
      }
      prev = { x: mouse.x, y: mouse.y };
      anim.rot = lerp(anim.rot, rot, 0.08); anim.bri = lerp(anim.bri, bri, 0.08);
      const idle = Math.abs(anim.rot) < 0.01 && Math.abs(anim.bri - 1) < 0.002;
      card.style.rotate = idle ? '' : `${anim.rot.toFixed(2)}deg`;
      card.style.filter = idle ? '' : `brightness(${anim.bri.toFixed(3)})`;
      const gliding = Math.abs(tx - x) + Math.abs(ty - y) > 0.001;
      raf = over || gliding || !idle ? requestAnimationFrame(tick) : 0;
    };
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    card.addEventListener('pointerenter', (e) => {
      over = true; first = true; prev = { x: e.clientX, y: e.clientY }; mouse.x = e.clientX; mouse.y = e.clientY;
      if (!raf) raf = requestAnimationFrame(tick);
    });
    card.addEventListener('pointerleave', () => { over = false; if (!raf) raf = requestAnimationFrame(tick); });
  });
}

// scramble labels in the work section the first time they scroll into view
const revealIO = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (!e.isIntersecting) return;
    scramble(e.target, 650);
    revealIO.unobserve(e.target);
  });
}, { threshold: 0.6 });
document.querySelectorAll('.work [data-scramble]').forEach((el) => revealIO.observe(el));

/* ───────── About: the journey (see journey.js) ───────── */
import('./journey.js');
import('./work.js');

/* ───────── Contact: "Let's [face] Talk" comes together once, on the way in ───────── */
const contact = document.querySelector('.contact');


// the face drifts a little with the pointer, like the About collage
const stage = contact.querySelector('.contact__stage');
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  contact.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect();
    stage.style.setProperty('--mx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    stage.style.setProperty('--my', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  });
  contact.addEventListener('pointerleave', () => { stage.style.setProperty('--mx', 0); stage.style.setProperty('--my', 0); });
}

// touch screens have no hover, so a tap flips between the two frames of the face
const face = contact.querySelector('.contact__face');
if (!matchMedia('(hover: hover) and (pointer: fine)').matches) {
  face.addEventListener('click', () => face.classList.toggle('is-alt'));
}

/* ───────── Contact: slowly flowing folds, stirred by the pointer like the hero ───────── */
const fluid = startFooterPaper({ host: contact.querySelector('.contact__bg'), events: contact });

/* ───────── Contact: revealed from under the page ─────────
   The footer is fixed to the bottom of the screen; the page above scrolls up off it over a
   spacer of the same height. It is clipped to the area below the page's bottom edge, with
   that edge's two bottom corners rounded, so the page reads as a sheet lifting away. */
{
  const page = document.querySelector('main');
  const R = 44;   // corner radius of the lifting edge
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const navH = () => document.querySelector('.bar--top')?.offsetHeight || 0;

  /* the envelope, as a function of how much of the footer is uncovered (p, 0..1), after the
     storyboard. The whole collage (stickers already on) travels as one sheet inside it.
       0    – .40  the envelope slides in from the bottom edge, closed, tilted 38° → 12° and
                   growing; its top stays just below the lifting page (the bottom may run off
                   the screen), so the page never hides it
       .38  – .55  the flap opens; .45 – .62 the collage peeks out, at the envelope's angle
       .62  – .85  the collage rises out of the pocket, still tilted with the envelope
       .85  – 1    it straightens to 0° and settles at full size; the empty envelope falls away
       .92  – 1    the pixel cursor lands */
  const face = contact.querySelector('.contact__face');
  const letter = face.querySelector('.letter');
  const stickers = [...face.querySelectorAll('.el')].map((el) => ({ el, late: el.matches('.el--arrow') }));
  const span = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
  const smooth = (x) => x * x * (3 - 2 * x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const back = (x) => { const c = 1.9; return x <= 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };   // overshoot
  let lastP = 0;
  function envelope(p) {
    lastP = p;
    const W = face.offsetWidth, H = face.offsetHeight;
    const cy = H * 0.534;                                        // envelope centre at rest (face px)
    const envW = W * 1.54, envH = envW / 1.55;
    const fromTop = face.getBoundingClientRect().top - contact.getBoundingClientRect().top;
    const Hf = contact.offsetHeight;
    const flap = smooth(span(p, 0.38, 0.55));
    const fall = smooth(span(p, 0.86, 1));
    const tilt = lerp(38, 12, smooth(span(p, 0, 0.4)));          // degrees, clockwise
    const tr = (tilt * Math.PI) / 180, cos = Math.cos(tr), sin = Math.sin(tr);
    const es = lerp(0.55, 0.95, smooth(span(p, 0, 0.4))) + 0.13 * smooth(span(p, 0.45, 0.75));
    // the collage: held at ~half size in the envelope, peeking, then rising out of it
    const rise = smooth(span(p, 0.45, 0.62)) * 0.12 + smooth(span(p, 0.62, 0.85)) * 0.36;   // envelope heights
    const held = lerp(0.5, 0.6, smooth(span(p, 0.45, 0.85)));
    // keep the top of everything (envelope corners, open flap, peeking collage) below the page
    const lift = Math.max(0, -Math.cos(flap * Math.PI));         // how far the flap stands up
    const top = Math.max(
      (sin * envW / 2 + cos * envH / 2) * es,
      cos * (0.5 + 0.58 * lift) * envH * es,
      cos * (0.55 * H * held + rise * envH * es),
    );
    const stripTop = (1 - p) * Hf;
    const ey0 = Math.max(0, stripTop + 18 + top - (fromTop + cy));
    face.style.setProperty('--ex', '0px');
    face.style.setProperty('--ey', `${(ey0 + fall * envH * 1.1).toFixed(1)}px`);
    face.style.setProperty('--erot', (tilt + fall * 10).toFixed(2));
    face.style.setProperty('--es', es.toFixed(4));
    face.style.setProperty('--flap', flap.toFixed(4));
    face.style.setProperty('--drop', fall.toFixed(4));
    face.classList.toggle('flap-open', flap > 0.5);
    const rx = sin * rise * envH * es, ry = -cos * rise * envH * es;
    const settle = smooth(span(p, 0.85, 1));
    const lx = lerp(rx, 0, settle), ly = lerp(ey0 + ry, 0, settle);
    const lr = lerp(tilt, 0, settle), ls = lerp(held, 1, settle);
    letter.style.transform = `translate(${lx.toFixed(1)}px, ${ly.toFixed(1)}px) rotate(${lr.toFixed(2)}deg) scale(${ls.toFixed(4)})`;
    face.classList.toggle('letter-out', rise > 0.28);            // out of the pocket: in front of it
    for (const { el, late } of stickers) el.style.setProperty('--s', late ? back(span(p, 0.92, 0.985)).toFixed(4) : '1');
  }
  addEventListener('resize', () => envelope(lastP));
  // hover: each sticker on the face is pushed outwards along its own line from the face's centre
  function measurePush() {
    const W = face.offsetWidth, H = face.offsetHeight, cxF = W * 0.5, cyF = H * 0.5;
    for (const el of face.querySelectorAll('.el--push')) {
      const dx = el.offsetLeft + el.offsetWidth / 2 - cxF, dy = el.offsetTop + el.offsetHeight / 2 - cyF;
      const len = Math.hypot(dx, dy) || 1, push = W * 0.17;
      el.style.setProperty('--ox', `${((dx / len) * push).toFixed(1)}px`);
      // downward pushes are kept short so nothing slides over the links below
      el.style.setProperty('--oy', `${Math.min((dy / len) * push, W * 0.05).toFixed(1)}px`);
    }
  }
  measurePush();
  new ResizeObserver(measurePush).observe(face);


  const update = () => {
    const H = contact.offsetHeight, W = contact.offsetWidth;
    const footTop = innerHeight - H;
    const t = Math.min(Math.max(page.getBoundingClientRect().bottom - footTop, 0), H);   // edge, in footer px
    const shown = t < H - 1;
    contact.classList.toggle('is-shown', shown);
    if (shown) {
      const r = Math.min(R, t);
      contact.style.clipPath = t <= 0 ? 'none'
        : `path('M0 ${t - r} A${r} ${r} 0 0 0 ${r} ${t} L${W - r} ${t} A${r} ${r} 0 0 0 ${W} ${t - r} L${W} ${H} L0 ${H} Z')`;
    }
    fluid?.setActive(shown);
    document.body.classList.toggle('on-paper', t < navH());   // the paper is under the nav
    envelope(reduce ? 1 : 1 - t / H);
    // "Let's ... Talk" comes in once the collage has settled
    if (!contact.classList.contains('is-in') && (reduce || 1 - t / H > 0.94)) {
      contact.classList.add('is-in');
      contact.querySelectorAll('[data-scramble]').forEach((el) => scramble(el, 650));
    }
  };
  // scroll events already arrive at most once a frame, so update straight from them
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
}
