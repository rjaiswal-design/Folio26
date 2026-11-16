// About: the journey. A pinned, see-through stage holds a wide "world" with the four offices side by
// side. The cutout walks left to right between them and the camera (the world's translate)
// keeps it centred, so the offices slide past.
//
// The walk is tied straight to the scroll, like atulkhola.com's brands rail: no auto motion and
// no pauses, just one continuous sideways glide (the page scroll itself is smoothed by Lenis).
//
// The section's last screen hands over to Selected Work exactly as pxpush.com's first section hands
// over to its second: ten blades in the dark page colour grow up from their bottom edges, bottom
// first, as the stage scrolls away and Selected Work rises solid from below to meet them.
const section = document.querySelector('.journey');
if (section) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = section.querySelector('.journey__stage');
  const cover = section.querySelector('.journey__wipe');
  const world = section.querySelector('.journey__world');
  const walker = section.querySelector('.walker');
  const img = walker.querySelector('.walker__img');
  const stops = [...section.querySelectorAll('.stop')];
  const counter = section.querySelector('.journey__count');
  const N = stops.length;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let lastEnter = -1;
  const LAST = N - 1;         // u runs 0 (NIFT) → N-1 (INDmoney)

  // stop positions in world px (the world is 240vw × 220vh; stops carry % coordinates)
  let W = 1, H = 1, pts = [];
  const measure = () => {
    W = world.offsetWidth; H = world.offsetHeight;
    pts = stops.map((s) => ({ x: (parseFloat(s.style.getPropertyValue('--x')) / 100) * W, y: (parseFloat(s.style.getPropertyValue('--y')) / 100) * H }));
  };

  /* ── the blade wipe ── after pxpush.com's hand-off from its first section to the second, to the
     letter: ten equal horizontal blades in the next section's colour, each growing upward from its
     own bottom edge (scaleY 0 → 1.01, power4.out), the bottom blade first and each one above it
     0.04 later, scrubbed over the first 80% of a screen of scroll. While they grow, this stage
     scrolls away with them and Selected Work rises solid from below, so the blades and the
     section meet at the same edge. Only four or five blades are ever part-way open at once. */
  const BLADES = 10, EACH = 0.5, STAGGER = 0.04, TOTAL = EACH + STAGGER * (BLADES - 1);
  const quintOut = (t) => 1 - Math.pow(1 - t, 5);
  function wipe(p) {
    if (p <= 0) { cover.style.clipPath = ''; return; }   // back to the stylesheet's fully-hidden inset
    if (p >= 1 || reduce) { cover.style.clipPath = 'none'; return; }
    const vw = stage.clientWidth, vh = stage.clientHeight, h = vh / BLADES;
    const time = p * TOTAL;
    let d = '';
    for (let i = BLADES - 1; i >= 0; i--) {
      const t = clamp((time - (BLADES - 1 - i) * STAGGER) / EACH);
      if (t <= 0) continue;
      const bottom = (i + 1) * h, top = bottom - h * 1.01 * quintOut(t);
      d += `M0 ${(top - 0.5).toFixed(1)}H${vw}V${(bottom + 0.5).toFixed(1)}H0Z`;
    }
    cover.style.clipPath = d ? `path('${d}')` : 'inset(100% 0 0 0)';
  }

  /* ── the walk ── u counts stops walked (0 = NIFT, 1 = Zee5, …) */
  let visible = false;
  let lastActive = -1, walked = 0, prevX = 0, prevY = 0, face = 1;

  function place(u) {
    const w = clamp(u, 0, LAST);
    const leg = Math.min(Math.floor(w), LAST - 1), f = w - leg;
    const A = pts[leg], B = pts[leg + 1];
    // linear, so the glide never stalls; the step bob eases out as you reach each office
    return { x: A.x + (B.x - A.x) * f, y: A.y + (B.y - A.y) * f, moving: Math.min(1, Math.sin(Math.PI * f) * 1.6), A, B,
             active: f > 0.5 ? leg + 1 : leg };
  }

  // Smoothed state: the scroll sets targets and what you see coasts toward them every frame
  // (after pxpush.com's works carousel, whose position keeps gliding on the scroll's momentum and
  // eases out instead of stopping dead). On top of Lenis this reads as one continuous glide.
  let cur = null, lastT = 0;
  const posters = stops.map((s) => s.querySelector('.poster'));

  function frame(now = performance.now()) {
    const dt = lastT ? Math.min(4, (now - lastT) / 16.667) : 1;
    lastT = now;
    const r = section.getBoundingClientRect();
    const vh = innerHeight;
    // the pinned run is the walk, then its last screen is the wipe out to Selected Work
    const run = Math.max(1, r.height - 2 * vh);
    // the last screen: the stage scrolls away (as pxpush's first section does, its blades on it)
    // while the blades close over 80% of that scroll
    const out = clamp((-r.top - run) / vh);
    stage.style.transform = out > 0 ? `translate3d(0, ${(-out * vh).toFixed(1)}px, 0)` : '';
    wipe(reduce ? 0 : clamp(out / 0.8));

    // targets. The entrance runs while the section comes up over the hero and a little into the
    // pin; the walk starts before it lands, so the hand-off never has a still beat in it.
    const ENTER_END = 0.25 * vh;
    const enterT = reduce ? 1 : clamp((vh * 0.75 - r.top) / (vh * 0.75 + ENTER_END));
    const walk0 = 0;
    const uT = clamp((-r.top - walk0) / (run * 0.96 - walk0)) * LAST;

    if (!cur || reduce) cur = { enter: enterT, u: uT };
    else {
      const k = 1 - Math.pow(1 - 0.11, dt);
      cur.enter += (enterT - cur.enter) * k;
      cur.u += (uT - cur.u) * k;
      if (Math.abs(enterT - cur.enter) < 1e-4) cur.enter = enterT;
      if (Math.abs(uT - cur.u) < 1e-4) cur.u = uT;
    }
    const enter = cur.enter, u = cur.u;

    // the entrance: the posters rise from below the fold and roll upright (tilted back on their
    // bottom edge, then flat), neighbours a beat behind the first; the walker rises with them
    if (enter !== lastEnter) {
      stops.forEach((s, i) => {
        const e = easeOut(clamp(enter * 1.12 - i * 0.08));
        s.style.transform = e >= 1 ? '' :
          `perspective(1600px) translate3d(0, ${((1 - e) * 65).toFixed(3)}vh, 0) rotateX(${((1 - e) * 28).toFixed(3)}deg)`;
        s.style.opacity = e >= 1 ? '' : Math.min(1, e * 2.2).toFixed(3);
      });
      const ew = easeOut(clamp(enter * 1.12 - 0.1));
      walker.style.transform = ew >= 1 ? '' : `translate3d(0, ${((1 - ew) * 60).toFixed(3)}vh, 0)`;
      walker.style.opacity = ew >= 1 ? '' : Math.min(1, ew * 2).toFixed(3);
      lastEnter = enter;
    }

    // focus follows the walk continuously: the poster you're at is full, its neighbours recede
    posters.forEach((p, i) => {
      const d = reduce ? (Math.round(u) === i ? 0 : 1) : clamp(Math.abs(u - i));
      const sd = d * d * (3 - 2 * d);
      p.style.opacity = (1 - 0.66 * sd).toFixed(3);
      p.style.transform = `scale(${(1 - 0.06 * sd).toFixed(4)})`;
    });

    const { x, y, moving, A, B, active } = place(u);
    const cx = innerWidth / 2 - x;
    world.style.transform = `translate3d(${cx.toFixed(1)}px, 0, 0)`;

    // the walk: bob with each step, lean into the direction of travel, face where we're going
    const dx = x - prevX, dy = y - prevY;
    walked += Math.hypot(dx, dy);
    prevX = x; prevY = y;
    if (Math.abs(dx) > 0.3) face = dx < 0 ? -1 : 1;
    const bob = reduce ? 0 : Math.abs(Math.sin(walked / 70)) * 16 * moving;
    const dir = Math.sign(dx) || Math.sign(B.x - A.x);
    const lean = reduce ? 0 : (Math.abs(B.x - A.x) > 1 ? dir * 4 : 0) * moving + Math.sin(walked / 70) * 2.5 * moving;
    img.style.transform = `translateY(${(-bob).toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scaleX(${face})`;
    walker.style.setProperty('--shadow', (1 - bob / 40).toFixed(3));

    if (active !== lastActive) {
      stops.forEach((s, i) => s.classList.toggle('is-on', i === active));
      if (counter) counter.textContent = `0${active + 1} / 0${N}`;
      lastActive = active;
    }
    if (visible) requestAnimationFrame(frame); else running = false;
  }

  let running = false;
  measure();
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !running) { running = true; lastT = 0; requestAnimationFrame(frame); }
  }).observe(section);
  addEventListener('resize', measure);
  img.complete || img.addEventListener('load', measure, { once: true });
}
