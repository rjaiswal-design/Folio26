// About: the journey. A pinned, see-through stage holds a wide "world" with the four offices side by
// side. The cutout walks left to right between them and the camera (the world's translate)
// keeps it centred, so the offices slide past.
//
// The walk is tied straight to the scroll, like atulkhola.com's brands rail: no auto motion and
// no pauses, just one continuous sideways glide (the page scroll itself is smoothed by Lenis).
//
// The section's last screen stays pinned while Selected Work rises over it (its band-edged top
// is in work.js / style.css).
const section = document.querySelector('.journey');
if (section) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stage = section.querySelector('.journey__stage');
  const world = section.querySelector('.journey__world');
  const walker = section.querySelector('.walker');
  const img = walker.querySelector('.walker__img');
  const stops = [...section.querySelectorAll('.stop')];
  const cards = [...section.querySelectorAll('.jcard')];
  const counter = section.querySelector('.journey__count');
  const N = stops.length;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const LAST = N - 1;         // u runs 0 (NIFT) → N-1 (INDmoney)

  // stop positions in world px (the world is 240vw × 220vh; stops carry % coordinates)
  let W = 1, H = 1, pts = [];
  const measure = () => {
    W = world.offsetWidth; H = world.offsetHeight;
    pts = stops.map((s) => ({ x: (parseFloat(s.style.getPropertyValue('--x')) / 100) * W, y: (parseFloat(s.style.getPropertyValue('--y')) / 100) * H }));
  };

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

  function frame() {
    const r = section.getBoundingClientRect();
    const vh = innerHeight;
    // the pinned run is the walk; over the last screen Selected Work rises over the stage
    const run = Math.max(1, r.height - 2 * vh);
    const p = clamp(-r.top / run);

    // a short beat at each end, then the scroll maps straight onto the walk
    const u = clamp((p - 0.04) / 0.92) * LAST;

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
      cards.forEach((c, i) => c.classList.toggle('is-on', i === active));
      if (counter) counter.textContent = `0${active + 1} / 0${N}`;
      lastActive = active;
    }
    if (visible) requestAnimationFrame(frame);
  }

  measure();
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) requestAnimationFrame(frame);
  }).observe(section);
  addEventListener('resize', measure);
  img.complete || img.addEventListener('load', measure, { once: true });
}
