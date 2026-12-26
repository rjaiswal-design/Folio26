// V10 · as V9 (../v9/main.js): one screen holds still while the scroll plays the hero, the loader, the intro, the row of cards
// and the skydive to "Let's talk" (deck.js).
import Lenis from 'lenis';
import { deck, RIDE } from './deck.js';
import { opening } from './opening.js';
import { cloudName } from './name.js';
import { captainsHat } from '../v6/hat.js';
import { cabinSound } from '../v6/sound.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const world = document.querySelector('.world');
const spacer = document.querySelector('.spacer');
const hero = document.querySelector('.hero');
const stage = hero.querySelector('.stage');
const face = stage.querySelector('.stage__face');

/* The world holds still, and the scroll drives the ride (0 → 1). The page ends where the row of cards does. */
const plane = document.querySelector('.ride');
let PIN = 0, vh = innerHeight;
function measure() {
  vh = innerHeight;
  // fit the hero composition (as in V2)
  stage.style.setProperty('--s', Math.min(hero.clientWidth / 1920, hero.clientHeight / 1080).toFixed(4));
  PIN = vh * RIDE.screens;
  spacer.style.height = `${vh + PIN}px`;
  world.style.transform = `translateY(${vh - world.offsetHeight}px)`;
}

/* ───────── scroll ───────── */
const lenis = reduce ? null : new Lenis({ lerp: 0.085, syncTouch: false });
if (lenis) window.lenis = lenis;
const yFor = (el) => PIN * (el === plane ? RIDE.first : el === hero ? 0 : 1);      // the cards, the top, and "Let's talk" at the end
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const el = document.querySelector(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  const y = yFor(el);
  if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}));

const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
if (fine && !reduce) addEventListener('pointermove', (e) => {
  ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1;
});

function frame(t) {
  lenis?.raf(t);
  flight.progress(clamp(scrollY / PIN));
  if (cloud) { if (hero.classList.contains('is-opening') && gathered) { gathered = false; cloud.away(); } cloud.draw(last ? Math.min(.05, (t - last) / 1000) : 1 / 60, hero.style.visibility !== 'hidden'); } last = t;
  if (!reduce) {
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    face.style.transform = hat.style.transform = `translate3d(${(ptr.x * 18).toFixed(2)}px, ${(ptr.y * 12).toFixed(2)}px, 0)`;
  }
  requestAnimationFrame(frame);
}

const sound = cabinSound(document.querySelector('.top__sound'));
const seek = (p, o = {}) => { const y = PIN * p; if (lenis) lenis.scrollTo(y, { duration: .9, ...o }); else scrollTo(0, y); };
const hat = document.querySelector('.stage__hat'), switcher = document.querySelector('.openings');
// when the portrait is in place (opening.js), the name and the rest come in
const inn = (el, frames, delay, duration) => el.animate(frames, { duration, delay, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
let cloud = null, gathered = false, last = 0;      // the name in cloud (name.js); the plain text steps in if it can't be drawn
const landed = () => {
  gathered = true; cloud?.gather();
  if (!cloud) stage.querySelectorAll('.stage__name').forEach((el, i) => inn(el, [{ opacity: 0, filter: 'blur(14px)', transform: `translateX(${i ? -120 : 120}px)` }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], 0, 1100));
  inn(stage.querySelector('.stage__hi'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 350, 900);
  inn(hero.querySelector('.with'), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], 550, 900);
};
if (reduce) switcher.remove();
const start = reduce ? null : opening({ sec: plane, hero, face, hat, switcher, landed, restart: () => lenis.scrollTo(0, { immediate: true, force: true }) });
const flight = deck({ opening: start, reduce, seek, fine, sound, next: () => lenis?.scrollTo(PIN * RIDE.intro, { duration: 1.9, easing: (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) }) });
captainsHat(hat, { reduce, ptr });
// "let me take you on a ride": the engines come up and it takes you to the cards
document.querySelector('.with__ride').addEventListener('click', () => {
  sound.start();
  const y = yFor(plane);
  if (lenis) lenis.scrollTo(y, { duration: 8, easing: (t) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) }); else scrollTo(0, y);
});

measure();
scrollTo(0, 0);
addEventListener('resize', () => { measure(); cloud?.resize(); });
cloudName(stage, { reduce, fine }).then((c) => { cloud = c; if (reduce || gathered) c.gather(); }).catch((e) => console.warn('V10: the name stays as text', e));
document.fonts?.ready.then(measure);
addEventListener('load', measure);
start?.start(); delete document.documentElement.dataset.wait;
requestAnimationFrame(frame);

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

