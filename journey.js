// About: the journey. A pinned stage holds a large "world" with four office stops on a path
// that turns through four directions (right, down, left). Scroll moves the cutout along the
// path; the camera (the world's translate) keeps it centred, so it feels like walking while
// the offices slide past. It pauses at each stop while that stop's card shows.
const section = document.querySelector('.journey');
if (section) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const world = section.querySelector('.journey__world');
  const walker = section.querySelector('.walker');
  const img = walker.querySelector('.walker__img');
  const stops = [...section.querySelectorAll('.stop')];
  const cards = [...section.querySelectorAll('.jcard')];
  const counter = section.querySelector('.journey__count');

  // scroll timeline: pause at a stop, walk to the next, pause, …
  const PLAN = [
    { dwell: [0.00, 0.10] }, { walk: [0.10, 0.34] },
    { dwell: [0.34, 0.42] }, { walk: [0.42, 0.60] },
    { dwell: [0.60, 0.68] }, { walk: [0.68, 0.90] },
    { dwell: [0.90, 1.00] },
  ];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);   // ease-in-out: on-screen movement

  // stop positions in world px (the world is 240vw × 220vh; stops carry % coordinates)
  let W = 1, H = 1, pts = [];
  const measure = () => {
    W = world.offsetWidth; H = world.offsetHeight;
    pts = stops.map((s) => ({ x: (parseFloat(s.style.getPropertyValue('--x')) / 100) * W, y: (parseFloat(s.style.getPropertyValue('--y')) / 100) * H }));
  };

  let lastLeg = -1, walked = 0, prevX = 0, prevY = 0, face = 1;
  function frame() {
    const r = section.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    // where on the path are we? the last plan step that has started decides
    let x = pts[0].x, y = pts[0].y, moving = 0, active = 0, A = pts[0], B = pts[0];
    PLAN.forEach((step, i) => {
      const [a, b] = step.dwell || step.walk;
      if (p < a) return;
      if (step.dwell) {
        const s = i / 2;
        x = pts[s].x; y = pts[s].y; moving = 0; active = s; A = B = pts[s];
      } else {
        const from = (i - 1) / 2, k = clamp((p - a) / (b - a)), t = ease(k);
        A = pts[from]; B = pts[from + 1];
        x = A.x + (B.x - A.x) * t; y = A.y + (B.y - A.y) * t;
        moving = Math.sin(Math.PI * k);
        active = k > 0.5 ? from + 1 : from;
      }
    });

    // camera: keep the walker at the centre of the screen (a little low, so the offices stand above)
    const cx = innerWidth / 2 - x, cy = innerHeight * 0.62 - y;
    world.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;

    // the walk: bob with each step, lean into the direction of travel, face where we're going
    const dx = x - prevX, dy = y - prevY;
    walked += Math.hypot(dx, dy);
    prevX = x; prevY = y;
    if (Math.abs(dx) > 0.5) face = dx < 0 ? -1 : 1;
    const step = reduce ? 0 : Math.abs(Math.sin(walked / 70)) * 16 * moving;
    const lean = reduce ? 0 : (Math.abs(B.x - A.x) > 1 ? Math.sign(B.x - A.x) * 4 : 0) * moving + Math.sin(walked / 70) * 2.5 * moving;
    img.style.transform = `translateY(${(-step).toFixed(1)}px) rotate(${lean.toFixed(2)}deg) scaleX(${face})`;
    walker.style.setProperty('--shadow', (1 - step / 40).toFixed(3));

    // the stop we're at (or arriving at) lights up and shows its card
    stops.forEach((s, i) => s.classList.toggle('is-on', i === active));
    cards.forEach((c, i) => c.classList.toggle('is-on', i === active));
    if (active !== lastLeg && counter) { counter.textContent = `0${active + 1} / 0${stops.length}`; lastLeg = active; }
  }

  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; frame(); }); } };
  measure(); frame();
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { measure(); queue(); });
  img.complete || img.addEventListener('load', () => { measure(); frame(); }, { once: true });
}
