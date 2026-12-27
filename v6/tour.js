// The live phone at the top of the page: it scrolls to the holdings, taps Insights, goes through the widgets, and comes back.
// Everything is a function of the time, in the pixels of the two long screens (750 wide).
const TABS = 1150, HOLD = 2760, INS = 8704, FLICK = (x) => (x < .5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2) * .35 + (1 - (1 - x) ** 4) * .65;
export const SCREEN = { TABS, HOLD, INS };

// [what, how long, where to]
const PLAN = [
  ['wait', 700], ['hold', 1000, TABS], ['wait', 1000], ['hold', 650, HOLD - 1326], ['wait', 750],
  ['tap', 420, 1], ['wait', 1100],
  ['ins', 1000, 2600], ['wait', 1100], ['ins', 1000, 3910], ['wait', 1000], ['ins', 900, 4840], ['wait', 900], ['ins', 1000, 6140], ['wait', 900], ['ins', 950, 7135], ['wait', 1200],
  ['tap', 420, 0], ['wait', 350], ['hold', 900, 0], ['wait', 900],
];
const PRESS = 340, TOTAL = PLAN.reduce((n, [k, ms]) => n + ms + (k === 'tap' ? PRESS : 0), 0);

export function tour(face, scroller) {
  const [hold, ins] = face.querySelectorAll('.eq-pane'), tabs = face.querySelector('.eq-tabs'), [on, off] = tabs.querySelectorAll('img'), dot = tabs.querySelector('i');
  let raf = 0, last = 0, t = 0, live = false, seen = true;
  function pose(time) {
    let left = time % TOTAL, h = 0, n = TABS, side = 0, slide = 0, press = 0;
    for (const [what, ms, to] of PLAN) {
      const long = ms + (what === 'tap' ? PRESS : 0), done = left >= long, k = Math.min(1, left / ms);
      if (what === 'hold') h += (to - h) * FLICK(k);
      if (what === 'ins') n += (to - n) * FLICK(k);
      if (what === 'tap') { if (!done) { press = Math.sin(Math.min(1, left / (PRESS + 160)) * Math.PI); } const m = Math.max(0, Math.min(1, (left - PRESS) / ms)), e = 1 - (1 - m) ** 4; slide = to ? e : 1 - e; side = m > 0 ? to : 1 - to; if (!done) dot.style.left = to ? '38.8%' : '12.4%'; }
      if (!done) break; left -= long;
    }
    hold.style.transform = `translate(${(-slide * 100).toFixed(2)}%, ${(-h / HOLD * 100).toFixed(3)}%)`;
    ins.style.transform = `translate(${((1 - slide) * 100).toFixed(2)}%, ${(-n / INS * 100).toFixed(3)}%)`;
    tabs.style.transform = `translateY(${(Math.max(0, TABS - (slide ? TABS : h)) / 105 * 100).toFixed(3)}%)`;
    on.style.opacity = 1 - side; off.style.opacity = side; dot.style.opacity = press.toFixed(3); dot.style.scale = (1.25 - .35 * press).toFixed(3);
  }
  const tick = (now) => { raf = requestAnimationFrame(tick); t += Math.min(50, now - last); last = now; pose(t); };
  const run = () => { cancelAnimationFrame(raf); if (live && seen) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { root: scroller }); io.observe(face);   // rests while it's out of sight
  return { start: () => { live = true; run(); }, pose, stop: () => { live = false; run(); io.disconnect(); } };
}
