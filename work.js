// Selected work: the two case-study mockups come alive when they scroll in.
// Wealth Tracking: the net-worth figure is a row of digit reels. They spin up into ₹16,59,878
// on arrival, then the last few digits keep ticking a little, like a live portfolio.
// Zepto Cafe: the menu drifts (CSS); every few seconds an item is added and the cart slides up.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// The deal-in: as the pair scrolls up into view, each case-study card slides up from below
// face down and turns over in one continuous motion, landing flat and face up exactly as it
// arrives. Scroll drives it both ways; no lift, no twist, no settle. The second card runs a
// step behind the first. Resolves dealt(card) once the front is up, so the mockup's own
// animation (the net-worth reels) waits for the card to land.
const dealt = new WeakMap();
{
  const cards = [...document.querySelectorAll('.pcard')];
  cards.forEach((card, i) => {
    let resolve;
    dealt.set(card, new Promise((r) => { resolve = r; }));
    card.dealResolve = resolve;
    if (reduce) { resolve(); return; }
    const [brand, ...rest] = (card.querySelector('.card__over')?.textContent || '').split('·').map((t) => t.trim());
    const back = document.createElement('div');
    back.className = 'pcard__back';
    back.setAttribute('aria-hidden', 'true');
    back.innerHTML = `<span class="pcard__back-top mono">Case study 0${i + 1} / 0${cards.length}</span>
      <span class="pcard__back-word">${brand}</span>
      <span class="pcard__back-bot mono">${rest.join(' · ') || 'Selected work'}</span>`;
    card.append(back);
  });

  if (!reduce && cards.length) {
    const pair = cards[0].parentElement;
    const LAG = 0.12;   // the second card trails the first by this share of the run
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // ease-in-out
    const tracks = cards.map((card) => ({ card, back: card.querySelector('.pcard__back'), cur: -1, shown: -1, done: false }));
    let on = false, lastT = 0;

    function paint(t, p) {
      const e = ease(p);                       // the turn: eases in and out, no overshoot
      const s = 1 - Math.pow(1 - p, 3);        // the slide: mostly done early, so you see the turn
      const ry = 180 * (1 - e);
      const y = (1 - s) * 34;                  // vh below its place
      const rx = (1 - s) * 12;                 // tipped back a little while it rises
      t.card.style.transform = p >= 1 ? '' :
        `perspective(1600px) translate3d(0, ${y.toFixed(3)}vh, 0) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      t.card.style.opacity = p >= 1 ? '' : clamp(p * 6).toFixed(3);
      // the back faces you until the card is edge-on; the front is see-through at rest, so it
      // gets a dark body while it turns and lets go of it as the card lands
      t.back.style.opacity = ry > 90 ? 1 : 0;
      t.card.style.backgroundColor = p >= 1 ? '' : `rgba(20, 21, 21, ${clamp((1 - e) / 0.25).toFixed(3)})`;
    }

    const frame = (now = performance.now()) => {
      const dt = lastT ? Math.min(4, (now - lastT) / 16.667) : 1;
      lastT = now;
      // the run: from the pair's top at the bottom of the screen until the whole pair is in view
      const vh = innerHeight, r = pair.getBoundingClientRect();
      const endTop = Math.min(vh * 0.55, vh * 0.94 - r.height);
      const base = clamp((vh * 0.95 - r.top) / (vh * 0.95 - endTop));
      const k = 1 - Math.pow(1 - 0.16, dt);
      tracks.forEach((t, i) => {
        const target = clamp((base - i * LAG) / (1 - LAG));
        t.cur = t.cur < 0 ? target : t.cur + (target - t.cur) * k;
        if (Math.abs(target - t.cur) < 1e-4) t.cur = target;
        if (t.cur !== t.shown) { paint(t, t.cur); t.shown = t.cur; }
        if (t.cur >= 1 && !t.done) { t.done = true; t.card.dealResolve(); }
      });
      if (on) requestAnimationFrame(frame);
    };
    frame();
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; lastT = 0; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) on = false;
    }, { rootMargin: '20% 0px 20% 0px' }).observe(pair);
  }
}

document.querySelectorAll('[data-odometer]').forEach((el) => {
  const o = odometer(el);
  let started = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) { started = true; (dealt.get(el.closest('.pcard')) || Promise.resolve()).then(() => setTimeout(() => o.start(), 150)); }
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


// Selected Work's heading, after pxpush.com's second section, scrubbed by the scroll:
// - the band is clipped open from the left while its top rises from 90% to 70% of the screen
// - each word starts 100px back and transparent and comes forward (power4.out, 0.5 each), in a
//   random order 0.03 apart, while the band's top rises from 90% of the screen to the top
{
  const band = document.querySelector('.work .marquee');
  if (band && !reduce) {
    band.classList.add('is-scrubbed');
    const words = [...band.querySelectorAll('.marquee__track > span')];
    // a fixed shuffle, so the order is random but the same on every visit
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const order = words.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const EACH = 0.5, GAP = 0.03, TOTAL = EACH + GAP * (words.length - 1);
    const clamp = (v) => Math.min(1, Math.max(0, v));
    const quintOut = (t) => 1 - Math.pow(1 - t, 5);
    let last = null, on = false;
    const frame = () => {
      const vh = innerHeight, top = band.getBoundingClientRect().top;
      const clip = clamp((vh * 0.9 - top) / (vh * 0.2));
      const fade = clamp((vh * 0.9 - top) / (vh * 0.9));
      const key = clip.toFixed(4) + fade.toFixed(4);
      if (key !== last) {
        last = key;
        band.style.clipPath = clip >= 1 ? '' : `inset(0 ${((1 - clip) * 100).toFixed(3)}vw 0 0)`;
        words.forEach((w, i) => {
          const e = quintOut(clamp((fade * TOTAL - order[i] * GAP) / EACH));
          w.style.opacity = e >= 1 ? '' : e.toFixed(3);
          w.style.transform = e >= 1 ? '' : `translate3d(0, 0, ${(-100 * (1 - e)).toFixed(2)}px)`;
        });
      }
      if (on) requestAnimationFrame(frame);
    };
    frame();
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) { on = true; requestAnimationFrame(frame); }
      else if (!e.isIntersecting) { on = false; frame(); }
    }, { rootMargin: '10% 0px 10% 0px' }).observe(band);
  }
}
