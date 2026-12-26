// V8 · three folds. As in V7 the page is one fixed column (.world) moved against the scroll, read bottom-up, and its
// lowest section is the ride (ride.js), which holds still while the scroll plays the folds: the hero, the text on
// blue, then the case studies from a window seat. After that it climbs to the footer.
import Lenis from 'lenis';
import { ride, RIDE } from './ride.js';
import { captainsHat } from '../v6/hat.js';
import { cabinSound } from '../v6/sound.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const world = document.querySelector('.world');
const spacer = document.querySelector('.spacer');
const sky = document.querySelector('.sky');
const hero = document.querySelector('.hero');
const stage = hero.querySelector('.stage');
const face = stage.querySelector('.stage__face');

/* ───────── depths ───────── */
const depth = (sel, d, root = document) => root.querySelectorAll(sel).forEach((el) => { el.dataset.depth = d; });
depth('.band i:nth-child(1)', -0.25);
depth('.band i:nth-child(2)', 0.35);
depth('.band i:nth-child(3)', 1.4);    // the near cloud: sweeps past in front
depth('.work__head', 0.12);
depth('.foot__body', -0.2);
depth('.foot__clouds .c1', 0.25);     // the bank below the footer drops away as you rise above it
depth('.foot__clouds .c2', -0.1);
depth('.foot__clouds .c3', -0.08);
depth('.foot__clouds .c4', -0.2);

/* The climb starts from the cabin: for PIN pixels of scroll the world holds still at PIN_AT, and that
   scroll drives the ride instead (0 → 1). Everything above it comes PIN later. */
const plane = document.querySelector('.ride');
let PIN = 0, PIN_AT = 0;
const lift = (y) => (y < PIN_AT ? y : y < PIN_AT + PIN ? PIN_AT : y - PIN);   // scroll → how far the world has moved

let H = 1, vh = innerHeight, layers = [];
function measure() {
  vh = innerHeight;
  // fit the hero composition (as in V2)
  stage.style.setProperty('--s', Math.min(hero.clientWidth / 1920, hero.clientHeight / 1080).toFixed(4));
  H = world.offsetHeight;
  PIN = reduce ? vh * 6 : vh * RIDE.screens;
  PIN_AT = H - vh - plane.offsetTop;
  spacer.style.height = `${H + PIN}px`;
  // each layer's resting centre within the world (measured without its own shift)
  layers = [...document.querySelectorAll('[data-depth]')].map((el) => {
    el.style.translate = '';
    const r = el.getBoundingClientRect(), w = world.getBoundingClientRect();
    return { el, d: +el.dataset.depth, c: r.top - w.top + r.height / 2, x: el.style.translate };
  });
}

/* ───────── scroll: reversed ───────── */
const lenis = reduce ? null : new Lenis({ lerp: 0.085, syncTouch: false });
if (lenis) window.lenis = lenis;
const yFor = (el) => {   // the scroll that brings an element's top to the top of the screen
  const w = world.getBoundingClientRect(), r = el.getBoundingClientRect();
  const y = clamp(H - vh - (r.top - w.top), 0, H - vh);
  if (el === plane) return PIN_AT + PIN * RIDE.first;            // "Work" goes straight to the first window
  return y > PIN_AT ? y + PIN : y;
};
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const el = document.querySelector(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  const y = el === hero ? 0 : yFor(el);
  if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}));

const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
if (fine && !reduce) addEventListener('pointermove', (e) => {
  ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1;
});

function frame(t) {
  lenis?.raf(t);
  const y = lift(scrollY);
  flight.progress(clamp((scrollY - PIN_AT) / PIN));
  const wy = -(H - vh) + y;                       // the world's offset: its bottom at the bottom at y = 0
  world.style.transform = `translate3d(0, ${wy.toFixed(2)}px, 0)`;
  sky.style.setProperty('--alt', clamp(y / Math.max(1, H - vh)).toFixed(4));
  if (!reduce) {
    for (const L of layers) {
      const off = (L.c + wy - vh / 2) * L.d;       // distance from the screen's centre, scaled by depth
      if (Math.abs(L.c + wy - vh / 2) > vh * 2.5) continue;
      L.el.style.translate = `0 ${off.toFixed(2)}px`;
    }
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    face.style.transform = hat.style.transform = `translate3d(${(ptr.x * 18).toFixed(2)}px, ${(ptr.y * 12).toFixed(2)}px, 0)`;
  }
  requestAnimationFrame(frame);
}

const sound = cabinSound(document.querySelector('.top__sound'));
const flight = ride({ reduce, fine, sound });
const hat = document.querySelector('.stage__hat');
captainsHat(hat, { reduce, ptr });
// "let me take you on a ride": the engines come up and it flies you to the first window
document.querySelector('.hero__ride').addEventListener('click', () => {
  sound.start();
  const y = yFor(plane);
  if (lenis) lenis.scrollTo(y, { duration: 9, easing: (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) }); else scrollTo(0, y);
});

measure();
scrollTo(0, 0);
addEventListener('resize', () => { measure(); });
document.fonts?.ready.then(measure);
addEventListener('load', measure);
requestAnimationFrame(frame);

/* ───────── worked with: the names go round, one row at a time ───────── */
{
  const box = hero.querySelector('.with'), wheel = box.querySelector('.with__wheel'), names = [...wheel.children], n = names.length;
  if (reduce) names.forEach((el, i) => { el.style.transform = `translateY(${(i - (n - 1) / 2) * 100}%)`; });      // all of them, standing still
  else {
    const rows = [...names, ...names.map((el) => wheel.appendChild(el.cloneNode(true)))], all = rows.length;
    const place = (at) => rows.forEach((el, i) => {
      const y = ((i - at + all / 2) % all + all) % all - all / 2, d = Math.abs(y);      // rows from the middle, wrapping round
      el.style.transform = `translateY(${(y * 100).toFixed(2)}%)`;
      el.style.opacity = (d < 1 ? 1 - .72 * d : Math.max(0, .28 - .19 * (d - 1))).toFixed(3);
    });
    let at = 0; place(0);
    setInterval(() => {
      if (document.hidden || hero.style.visibility === 'hidden') return;
      const from = at++, t0 = performance.now();
      const turn = (t) => { const k = clamp((t - t0) / 800); place(from + 1 - (1 - k) ** 4); if (k < 1) requestAnimationFrame(turn); };
      requestAnimationFrame(turn);
      box.querySelector('svg').animate([{ transform: 'none' }, { transform: 'translateX(.3em)', offset: .35 }, { transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(.4, 0, .2, 1)' });
    }, 2000);
  }
}

// the load-in (as in V2): the sky settles, the face drops in, then the name and ring
if (!reduce) {
  const ease = 'cubic-bezier(.23, 1, .32, 1)';
  const inn = (el, frames, delay, dur = 1400) => el && el.animate(frames, { duration: dur, delay, easing: ease, fill: 'backwards' });
  inn(document.querySelector('.ride__photo'), [{ opacity: 0 }, { opacity: 1 }], 0, 1800);
  inn(face, [{ opacity: 0, scale: .96, marginTop: '-60px' }, { opacity: 1, scale: 1, marginTop: '0px' }], 450, 1300);
  hat.animate([{ opacity: 0, marginTop: '-260px', rotate: '-9deg' }, { opacity: 1, offset: .3 }, { marginTop: '7px', rotate: '1.5deg', offset: .72 }, { opacity: 1, marginTop: '0px', rotate: '0deg' }], { duration: 900, delay: 1350, easing: 'cubic-bezier(.4, 0, .3, 1)', fill: 'backwards' });
  inn(document.querySelector('.with'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 2200, 900);
  inn(document.querySelector('.hero__ride'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 2000, 900);
  stage.querySelectorAll('.stage__name, .stage__front').forEach((el, i) =>
    inn(el, [{ opacity: 0, filter: 'blur(14px)', transform: 'translateY(30px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], 850 + (i % 2) * 120, 1200));
  inn(stage.querySelector('.stage__hi'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 1100, 900);
  document.querySelectorAll('.top, .hero__role').forEach((el, i) => inn(el, [{ opacity: 0 }, { opacity: 1 }], 1200 + i * 80, 900));
}

/* ───────── work: the cases open as they come down into view ───────── */
if (!reduce) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.querySelector('.case__scene').animate([{ clipPath: 'inset(0 6% 14% 6% round 28px)', opacity: .4 }, { clipPath: 'inset(0 0 0 0 round 0px)', opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(.77, 0, .175, 1)' });
    e.target.querySelector('.case__phone')?.animate([{ transform: 'translateY(40%)' }, { transform: 'none' }], { duration: 1500, delay: 250, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
  }), { threshold: 0.2 });
  document.querySelectorAll('.case').forEach((c) => io.observe(c));
}

/* ───────── the mockups (from V1) ───────── */
function odometer(el) {
  const target = el.dataset.odometer;
  const reels = [];
  for (const ch of target) {
    if (/\d/.test(ch)) {
      const reel = document.createElement('span');
      reel.className = 'reel';
      const strip = document.createElement('span');
      // three runs of 0–9: spin-up lands in the third, live ticks move within the second
      strip.innerHTML = '<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>'.repeat(3);
      reel.append(strip);
      el.append(reel);
      reels.push({ strip, d: +ch });
    } else {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch;
      el.append(s);
    }
  }
  const set = (r, i) => r.strip.style.setProperty('--i', i);
  reels.forEach((r) => set(r, reduce ? r.d : 0));
  if (reduce) return { start() {}, stop() {}, resume() {}, running: true };

  let value = parseInt(target.replace(/\D/g, ''), 10);
  const n = reels.length;
  const show = (v, base) => {
    const digits = String(v).padStart(n, '0').slice(-n);
    reels.forEach((r, k) => { r.d = +digits[k]; set(r, base + r.d); });
  };
  const tick = () => {
    // a small market move: a few hundred rupees either way
    const next = value + Math.round((Math.random() - 0.45) * 900);
    // re-seat every reel in the middle run without animating, then roll to the new digits
    el.classList.remove('is-rolling');
    reels.forEach((r) => set(r, 10 + r.d));
    void el.offsetWidth;
    el.classList.add('is-rolling');
    reels.forEach((r, k) => { r.strip.style.setProperty('--delay', `${(n - 1 - k) * 40}ms`); r.strip.style.setProperty('--dur', '900ms'); });
    value = next; show(value, 10);
  };
  let timer = 0;
  return {
    start() {
      el.classList.add('is-rolling');
      // the big spin: left to right, each reel a beat later and a little longer
      reels.forEach((r, k) => {
        r.strip.style.setProperty('--delay', `${k * 70}ms`);
        r.strip.style.setProperty('--dur', `${1500 + k * 120}ms`);
        set(r, 20 + r.d);
      });
      timer = setInterval(tick, 3200);
    },
    stop() { clearInterval(timer); timer = 0; },
    resume() { if (!timer) timer = setInterval(tick, 3200); },
    get running() { return !!timer; },
  };
}

document.querySelectorAll('[data-odometer]').forEach((el) => {
  const o = odometer(el);
  let started = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) { started = true; setTimeout(() => o.start(), 300); }
    else if (started && !e.isIntersecting) o.stop();
    else if (started && e.isIntersecting && !o.running) o.resume();
  }, { threshold: 0.5 }).observe(el);
});

document.querySelectorAll('.cafe').forEach((cafe) => {
  const list = cafe.querySelector('.cafe__list');
  list.append(...[...list.children].map((n) => n.cloneNode(true)));   // seamless drift loop
  if (reduce) { cafe.classList.add('has-cart'); return; }
  const cart = cafe.querySelector('.cafe__cart span');
  let count = 0, total = 0, timer = 0;
  const add = () => {
    const items = [...list.children].filter((it) => {
      const r = it.getBoundingClientRect(), box = cafe.getBoundingClientRect();
      return r.top > box.top + box.height * 0.2 && r.bottom < box.top + box.height * 0.7;
    });
    const it = items[Math.floor(Math.random() * items.length)];
    if (!it) return;
    it.classList.add('is-added');
    it.querySelector('em').textContent = '1 +';
    setTimeout(() => { it.classList.remove('is-added'); it.querySelector('em').textContent = 'ADD'; }, 1600);
    count = count >= 4 ? 1 : count + 1;
    total = count === 1 ? 0 : total;
    total += parseInt(it.querySelector('span').textContent.replace(/\D/g, ''), 10);
    cart.textContent = `${count} item${count > 1 ? 's' : ''} · ₹${total}`;
    cafe.classList.add('has-cart');
  };
  new IntersectionObserver(([e]) => {
    cafe.querySelector('.cafe__list').style.animationPlayState = e.isIntersecting ? 'running' : 'paused';
    if (e.isIntersecting && !timer) { setTimeout(add, 900); timer = setInterval(add, 2600); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }, { threshold: 0.4 }).observe(cafe);
});

