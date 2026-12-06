// V4 · line, on V3's ascent: the work hung on a clothesline in the sky. V2's world read bottom-up: the page opens on the hero and scrolling down lifts the
// camera into the sky. The whole page is one fixed column (.world) moved against the scroll, so
// scrollY 0 shows its bottom (the hero) and the end of the scroll shows its top (the footer).
// Layers with data-depth move at their own speed around that: foreground (+) drops away faster
// than the page, background (−) lags behind it.
import Lenis from 'lenis';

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
depth('.hero__sky', -0.55, hero);      // the far sky: barely moves
depth('.stage', 0.35, hero);           // face and name: drop away a little faster than the page
depth('.hero__role', 0.55, hero);
depth('.hero__hills', 1.1, hero);      // the hills: closest, gone first
depth('.band i:nth-child(1)', -0.25);
depth('.band i:nth-child(2)', 0.35);
depth('.band i:nth-child(3)', 1.4);    // the near cloud: sweeps past in front
depth('.work__head', 0.12);
depth('.foot__body', -0.2);

let H = 1, vh = innerHeight, layers = [];
function measure() {
  vh = innerHeight;
  // fit the hero composition (as in V2)
  stage.style.setProperty('--s', Math.min(hero.clientWidth / 1920, hero.clientHeight / 1080).toFixed(4));
  H = world.offsetHeight;
  spacer.style.height = `${H}px`;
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
  return clamp(H - vh - (r.top - w.top), 0, H - vh);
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
  const y = scrollY;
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
    face.style.transform = `translate3d(${(ptr.x * 18).toFixed(2)}px, ${(ptr.y * 12).toFixed(2)}px, 0)`;
  }
  requestAnimationFrame(frame);
}

measure();
scrollTo(0, 0);
addEventListener('resize', () => { measure(); });
document.fonts?.ready.then(measure);
addEventListener('load', measure);
requestAnimationFrame(frame);

// the load-in (as in V2): the sky settles, the hills rise, the face drops in, then the name and ring
if (!reduce) {
  const ease = 'cubic-bezier(.23, 1, .32, 1)';
  const inn = (el, frames, delay, dur = 1400) => el && el.animate(frames, { duration: dur, delay, easing: ease, fill: 'backwards' });
  inn(hero.querySelector('.hero__sky'), [{ opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1 }], 0, 1800);
  inn(hero.querySelector('.hero__hills'), [{ transform: 'translateY(18%)' }, { transform: 'none' }], 150, 1600);
  inn(face, [{ opacity: 0, scale: .96, marginTop: '-60px' }, { opacity: 1, scale: 1, marginTop: '0px' }], 450, 1300);
  inn(stage.querySelector('.stage__ring'), [{ opacity: 0, transform: 'scale(.92) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], 750, 1400);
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

/* ───────── the clothesline ─────────
   The rope is a sag across the section (a parabola: edges at ROPE_Y, the middle SAG lower). Each
   print hangs from it at its own x. Each swings on two springs: rotateX (the print flaps toward or
   away from you, like paper on a line) and rotateZ (it sways side to side). Scrolling makes wind
   (Lenis velocity) and the cursor brushing a print pushes it. Hovering a print steadies it. */
{
  const line = document.querySelector('.line');
  const rope = line.querySelector('.line__rope');
  const paths = rope.querySelectorAll('path');
  const items = [...line.querySelectorAll('.print')];
  const GRIP = 22;   // how far below the rope the print's top edge sits, in the pegs' jaws
  let W = 1, Y0 = 0, SAG = 0, narrow = false, gust = 0;

  const ropeY = (x, sag = SAG) => Y0 + 4 * sag * (x / W) * (1 - x / W);
  const draw = (sag) => {
    const d = `M-20 ${ropeY(-20, sag).toFixed(1)} Q${(W / 2).toFixed(1)} ${(Y0 + 2 * sag).toFixed(1)} ${(W + 20).toFixed(1)} ${ropeY(W + 20, sag).toFixed(1)}`;
    paths.forEach((p) => p.setAttribute('d', d));
  };
  const swings = items.map((el, i) => ({
    el, sw: el.querySelector('.print__swing'),
    x: 0, z: 0, vx: 0, vz: 0,                       // angles (deg) and their velocities
    rest: [-1.2, 2.4, 1.4][i % 3],                  // each hangs a touch crooked
    side: i % 2 ? -1 : 1, hover: false,
  }));

  function layout() {
    narrow = innerWidth <= 760;
    W = line.clientWidth; Y0 = Math.max(innerHeight * 0.3, 210); SAG = Math.min(innerHeight * 0.07, 70);
    if (narrow) { items.forEach((el) => { el.style.marginTop = ''; }); return; }
    rope.setAttribute('viewBox', `0 0 ${W} ${line.clientHeight}`);
    draw(SAG);
    const lr = line.getBoundingClientRect();
    items.forEach((el) => {
      el.style.marginTop = '0px';
      const r = el.getBoundingClientRect();
      const cx = r.left - lr.left + r.width / 2;
      el.style.marginTop = `${(ropeY(cx) + GRIP).toFixed(1)}px`;
    });
  }
  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(layout);

  // the cursor brushing a print pushes it the way it moves
  swings.forEach((s) => {
    let px = null, py = null;
    s.el.addEventListener('pointerenter', (e) => { s.hover = true; px = e.clientX; py = e.clientY; });
    s.el.addEventListener('pointerleave', () => { s.hover = false; px = py = null; });
    s.el.addEventListener('pointermove', (e) => {
      if (px !== null) { s.vz += (e.clientX - px) * 2.2; s.vx -= (e.clientY - py) * 1.6; }
      px = e.clientX; py = e.clientY;
    });
  });

  // when the line comes into view the prints arrive with a flap, as if just pegged up
  let on = false, arrived = false, last = 0, lastScroll = scrollY;
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !arrived && !reduce) { arrived = true; swings.forEach((s, i) => { s.x = 38 + i * 6; s.z = s.side * (8 + i * 3); }); }
    if (on) { last = 0; requestAnimationFrame(tick); }
  }, { threshold: 0.05 }).observe(line);

  function tick(t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    // wind from the scroll: Lenis velocity when it's running, otherwise the change in scrollY
    const v = window.lenis ? window.lenis.velocity : (scrollY - lastScroll) / Math.max(dt, 1e-3) / 60;
    lastScroll = scrollY;
    gust += (clamp(v / 40, -1, 1) - gust) * 0.12;
    if (!narrow) draw(SAG * (1 + Math.abs(gust) * 0.25));   // the rope bellies a little in the wind
    for (const s of swings) {
      if (reduce) { s.sw.style.transform = `rotate(${s.rest}deg)`; continue; }
      const k = s.hover ? 90 : 34, c = s.hover ? 14 : 2.6;     // spring and damping (per second)
      const windX = gust * 26 * (1 + 0.3 * s.side), windZ = gust * 7 * s.side;
      s.vx += ((windX - s.x) * k - s.vx * c) * dt;
      s.vz += ((s.rest + windZ - s.z) * k - s.vz * c) * dt;
      s.x = clamp(s.x + s.vx * dt, -55, 55);
      s.z = clamp(s.z + s.vz * dt, -24, 24);
      const lift = s.hover ? ' translateZ(40px)' : '';
      s.sw.style.transform = `perspective(1400px) rotateX(${(-s.x).toFixed(2)}deg) rotateZ(${s.z.toFixed(2)}deg)${lift}`;
    }
    if (on) requestAnimationFrame(tick);
  }
}

/* ───────── a print, opened ─────────
   Click a print and it comes off the line: it lifts, swings out in an arc, straightens and lands on
   a field as a sheet ~85% of the screen tall (the pegs stay on the rope). The sheet starts as a copy
   of the print, so it's the same object growing, and the case study scrolls inside it. Esc, the
   close pill or clicking the field puts it back on the line the same way. */
{
  const view = document.querySelector('.view');
  const sheet = view.querySelector('.view__sheet');
  const scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.view__print');
  const veil = view.querySelector('.view__veil');
  const back = view.querySelector('.view__ground--back');
  const front = view.querySelector('.view__ground--front');
  const EASE = 'cubic-bezier(.65, 0, .35, 1)';
  let open = null, busy = false;

  const fromPrint = (print) => {
    const r = print.getBoundingClientRect(), paper = print.querySelector('.print__paper');
    const z = parseFloat((print.querySelector('.print__swing').style.transform.match(/rotateZ\(([-\d.]+)deg/) || [0, 0])[1]);
    return { left: r.left, top: r.top, width: paper.offsetWidth, height: paper.offsetHeight, rot: z };
  };
  const box = (b, rot) => ({ left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, rotate: `${rot}deg` });

  async function openPrint(print) {
    if (busy || open) return;
    busy = true; open = print;
    window.lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    // the sheet starts as the print: copy its photo and caption into the top of the sheet
    slot.replaceChildren(...[...print.querySelector('.print__paper').children].map((n) => n.cloneNode(true)));
    // the net-worth reels don't survive copying mid-roll: the copy shows the settled figure
    slot.querySelectorAll('[data-odometer]').forEach((n) => { n.classList.remove('is-rolling'); n.textContent = n.dataset.odometer; });
    scroller.scrollTop = 0;
    view.hidden = false;
    const end = sheet.getBoundingClientRect();
    const a = fromPrint(print);
    print.querySelector('.print__swing').style.visibility = 'hidden';   // the pegs stay on the line
    const to = { left: end.left, top: end.top, width: end.width, height: end.height };
    if (reduce) { view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 }); busy = false; scroller.focus(); return; }
    view.classList.add('is-flying');
    // it drops off the line, tipping back flat as it falls, and lands face up on the lawn; meanwhile
    // the camera tips down from the sky and the lawn rises over the whole screen
    const mid = { left: (a.left + to.left) / 2, top: a.top + (to.top - a.top) * 0.35, width: (a.width + to.width) / 2, height: (a.height + to.height) / 2 };
    const fly = sheet.animate([
      { ...box(a, a.rot), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(0deg)', easing: 'cubic-bezier(.45, 0, .7, .45)' },
      { ...box(mid, -5), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(42deg)', offset: 0.5, easing: 'cubic-bezier(.2, .6, .3, 1)' },
      { ...box(to, 0), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(0deg)' },
    ], { duration: 1200 });
    back.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: 1000, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'backwards' });
    await fly.finished;
    // touchdown: a small settle on the grass
    sheet.animate([{ scale: '1.012 .975' }, { scale: '.998 1.006' }, { scale: '1 1' }], { duration: 420, easing: 'ease-out' });
    view.classList.remove('is-flying');
    busy = false;
    scroller.focus({ preventScroll: true });
  }

  async function closePrint() {
    if (busy || !open) return;
    busy = true;
    const print = open;
    const start = sheet.getBoundingClientRect();
    const b = fromPrint(print);
    const finish = () => {
      view.hidden = true;
      print.querySelector('.print__swing').style.visibility = '';
      document.documentElement.style.overflow = '';
      window.lenis?.start();
      open = null; busy = false;
      print.focus?.({ preventScroll: true });
    };
    if (reduce) { finish(); return; }
    view.classList.add('is-flying');
    const mid = { left: (b.left + start.left) / 2, top: b.top + (start.top - b.top) * 0.35, width: (b.width + start.width) / 2, height: (b.height + start.height) / 2 };
    // scroll back to the photo first so what flies back is the print
    scroller.scrollTo({ top: 0, behavior: 'auto' });
    const fly = sheet.animate([
      { ...box(start, 0), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(0deg)', easing: 'cubic-bezier(.45, 0, .7, .45)' },
      { ...box(mid, -5), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(36deg)', offset: 0.5, easing: 'cubic-bezier(.2, .6, .3, 1)' },
      { ...box(b, b.rot), translate: '0 0', bottom: 'auto', transform: 'perspective(1400px) rotateX(0deg)' },
    ], { duration: 1050, fill: 'forwards' });
    back.animate([{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 900, delay: 100, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
    await fly.finished;
    [sheet, veil, back, front].forEach((el) => el.getAnimations().forEach((an) => an.cancel()));
    view.classList.remove('is-flying');
    finish();
  }

  document.querySelectorAll('a.print').forEach((print) => print.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // new-tab clicks still go to the old case study
    e.preventDefault();
    openPrint(print);
  }));
  view.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closePrint));
  veil.addEventListener('click', closePrint);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closePrint(); });
}
