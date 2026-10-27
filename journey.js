// About: the journey. A pinned, light stage holds a wide "world" with the four offices side by
// side. The cutout walks left to right between them and the camera (the world's translate)
// keeps it centred, so the offices slide past.
//
// After bguillaume.info, the walk creeps forward on its own at a slow pace until INDmoney, and
// scrolling pushes it further (or back). The position eases toward its target, so
// a flick of the wheel carries a little momentum.
//
// The section's last screen hands over to Selected Work: the dark page rises over the pinned
// stage from the bottom up as rippling horizontal bands (after pxpush.com), with scanlines that
// fade as the front clears the top.
const section = document.querySelector('.journey');
if (section) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = section.querySelector('.journey__stage');
  const cover = section.querySelector('.journey__wipe');
  const world = section.querySelector('.journey__world');
  const walker = section.querySelector('.walker');
  const img = walker.querySelector('.walker__img');
  const stops = [...section.querySelectorAll('.stop')];
  const cards = [...section.querySelectorAll('.jcard')];
  const counter = section.querySelector('.journey__count');
  const bar = document.querySelector('.bar--top');
  const N = stops.length;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // ease-in-out: on-screen movement
  const DWELL = 0.34;          // share of each leg spent standing at a stop
  const AUTO = 1 / 9;          // legs per second when nobody scrolls: one office every ~9s
  const LAST = N - 1;         // u runs 0 (NIFT) → N-1 (INDmoney)

  // stop positions in world px (the world is 240vw × 220vh; stops carry % coordinates)
  let W = 1, H = 1, pts = [];
  const measure = () => {
    W = world.offsetWidth; H = world.offsetHeight;
    pts = stops.map((s) => ({ x: (parseFloat(s.style.getPropertyValue('--x')) / 100) * W, y: (parseFloat(s.style.getPropertyValue('--y')) / 100) * H }));
  };

  /* ── the band wipe ── a front rises from the bottom of the screen to the top. Behind it the
     dark cover is solid; just ahead of it, in a ripple zone, it shows through as horizontal bands that
     open upward from their bottom edges, thin near the front's leading edge and fuller behind.
     Band heights and a little jitter are seeded, so it's the same every visit. */
  const bands = [];
  {
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    let y = 0;
    while (y < 1) {
      const h = Math.min(1 - y, 0.012 + rnd() * rnd() * 0.075);
      bands.push({ y, h, j: rnd() });
      y += h;
    }
  }
  const ZONE = 0.55;   // ripple zone, as a share of the screen height
  function wipe(k) {
    if (k <= 0) { cover.style.clipPath = ''; return; }   // back to the stylesheet's fully-hidden inset
    if (k >= 1 || reduce) { cover.style.clipPath = 'none'; cover.style.setProperty('--scan', 0); return; }
    const vw = stage.clientWidth, vh = stage.clientHeight;
    const front = 1 - k * (1 + ZONE);   // leading edge, 1 = bottom of the screen → -ZONE = past the top
    let d = '';
    for (const b of bands) {
      // how far behind the leading edge this band is, 0..1 across the zone (jittered so it ripples)
      const t = clamp((b.y + b.h - front - b.j * 0.12) / (ZONE * 0.88));
      if (t <= 0) continue;
      const open = t >= 1 ? 1 : Math.pow(t, 1.6);
      const bottom = (b.y + b.h) * vh, top = bottom - b.h * vh * open;
      d += `M0 ${(top - 0.5).toFixed(1)}H${vw}V${(bottom + 0.5).toFixed(1)}H0Z`;
    }
    cover.style.clipPath = d ? `path('${d}')` : 'inset(100% 0 0 0)';
    cover.style.setProperty('--scan', (0.9 * (1 - clamp((k - 0.75) / 0.25))).toFixed(3));
  }

  /* ── the walk ── u counts stops walked (0 = NIFT, 1 = Zee5, …) */
  let auto = 0, pos = 0, prevScroll = 0, last = performance.now(), visible = false;
  let lastActive = -1, walked = 0, prevX = 0, prevY = 0, face = 1;

  function place(u) {
    const w = clamp(u, 0, LAST);
    const leg = Math.min(Math.floor(w), LAST - 1), f = w - leg;
    const A = pts[leg], B = pts[leg + 1];
    const k = clamp((f - DWELL) / (1 - DWELL));        // stand, then walk to the next stop
    const t = ease(k);
    return { x: A.x + (B.x - A.x) * t, y: A.y + (B.y - A.y) * t, moving: Math.sin(Math.PI * k), A, B,
             active: k > 0.5 ? leg + 1 : leg };
  }

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const r = section.getBoundingClientRect();
    const vh = innerHeight;
    // the pinned run is the walk, then its last screen is the wipe out to Selected Work
    const run = Math.max(1, r.height - 2 * vh);
    const p = clamp(-r.top / run);
    const wipeK = reduce ? 0 : clamp((-r.top - run) / (vh * 0.9));
    wipe(wipeK);
    bar?.classList.toggle('on-light', r.top < vh * 0.04 && wipeK < 0.75);

    // scroll covers the whole walk; the drift adds a slow lead on top, and gives it back when
    // you scroll up, so the top of the section is always NIFT and the end always INDmoney
    const scrollU = p * LAST;
    if (scrollU < prevScroll) auto = Math.max(0, auto - (prevScroll - scrollU) * 1.5);
    prevScroll = scrollU;
    if (!reduce && r.top <= 0) auto += AUTO * dt;          // the slow drift, only once the stage is pinned
    auto = Math.min(auto, LAST - scrollU);
    const target = scrollU + auto;
    pos += (target - pos) * (reduce ? 1 : 1 - Math.pow(0.0025, dt));   // ease toward it (~frame-rate independent)
    if (Math.abs(target - pos) < 1e-4) pos = target;

    const { x, y, moving, A, B, active } = place(pos);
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
      cards.forEach((c, i) => c.classList.toggle('is-on', i === active));
      if (counter) counter.textContent = `0${active + 1} / 0${N}`;
      lastActive = active;
    }
    if (visible) requestAnimationFrame(frame);
  }

  measure();
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) { last = performance.now(); requestAnimationFrame(frame); }
    else bar?.classList.remove('on-light');
  }).observe(section);
  addEventListener('resize', measure);
  img.complete || img.addEventListener('load', measure, { once: true });
}
