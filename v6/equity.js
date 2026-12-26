// V6 · the INDmoney case study: one tracker (equity), told in short beats. Facts come from the Wealth Tracking deck
// and Saksham's own account. Everything moves with the scroll, so the reader sets the pace.
const A = '../wealth-tracking/assets/';
const img = (n, alt, cls = '') => `<img src="${A}${n}@2x.png" alt="${alt}" decoding="async"${cls ? ` class="${cls}"` : ''} />`;
const ico = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

// name, colour, rim, icon. The first one is the hero of the story
const COINS = [
  ['Equity', '#35a867', '#1f7345', '<path d="M4 17l5-6 4 3 7-8"/><path d="M15 6h5v5"/>'],
  ['US stocks', '#2b4a9b', '#1a2f68', '<path d="M12 4v16M16 8c-1-1.6-2.3-2-4-2-2.2 0-4 1-4 3s1.8 2.6 4 3 4 1 4 3-1.8 3-4 3c-1.7 0-3-.5-4-2"/>'],
  ['Mutual funds', '#7a5be0', '#5038a6', '<path d="M12 4v8l6 5"/><circle cx="12" cy="12" r="8"/>'],
  ['Banks', '#3f7fe8', '#2656a8', '<path d="M4 10l8-5 8 5zM6 10v7M10 10v7M14 10v7M18 10v7M4 19h16"/>'],
  ['Bonds', '#1fa3a3', '#127070', '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h6"/>'],
  ['Deposits', '#e09a3c', '#a56b1f', '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="12" cy="12" r="3"/>'],
  ['EPF', '#f3c93f', '#b8921d', '<path d="M12 20V10M12 10c0-3 2-5 6-5 0 4-2 6-6 6M12 13c0-2-2-4-5-4 0 3 2 5 5 5"/>'],
  ['NPS', '#58b4e6', '#35809f', '<path d="M4 13a8 8 0 0 1 16 0zM12 13v5a2 2 0 0 0 4 0"/>'],
  ['PPF', '#9bb84a', '#6b8230', '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V5h6v3"/>'],
  ['Gold', '#d9b04a', '#9a7826', '<path d="M8 9h8l3 8H5z"/>'],
  ['Loans', '#3a3d45', '#1c1e23', '<path d="M7 5h10M7 9h10M15 5c0 6-3 7-7 7l7 7"/>'],
  ['PMS', '#5463d6', '#36429a', '<rect x="4" y="8" width="16" height="11" rx="2"/><path d="M9 8V6h6v2M4 13h16"/>'],
];
const STEPS = [
  ['See everything together', 'Value, returns and history, added up across your brokers.', 's23-phone2-indstocks', [5, 29.5, 90, 13]],
  ['Or just one broker', 'Tap a name to see only what you hold there.', 's23-phone2-indstocks', [5, 21.8, 93, 7]],
  ['Find any holding', 'One list to search and sort, instead of one per broker.', 's23-phone3-holdings', [5, 13, 90, 6.8]],
  ['Go down to one stock', 'The same layout again, so there is nothing new to learn.', 's23-phone4-stock', [5, 12.8, 90, 8]],
];
const lines = [
  ['There’s a lot you can own on INDmoney.', 'The more you have, the easier it is to lose track.'],
  ['I forgot about my own EPF.', 'It’s a retirement fund, and part of my salary was going into it. I had lost sight of it until I could track it on INDmoney.'],
  ['Wealth tracking puts it all in one place.', 'INDmoney now tracks ₹5,00,000&nbsp;Cr, for about 2.9M people a month.'],
  ['This is the story of one tracker: equity.', 'The Indian stocks you own, whichever broker you bought them with.'],
];
const words = (s) => s.split(' ').map((w) => `<span>${w}</span>`).join(' ');
const stat = (a, b, t) => `<div><dt><s>${a}</s> ${b}</dt><dd>${t}</dd></div>`;
const grew = (i, n, name, from) => `<li><i class="eq-coin" style="--c:${COINS[i][1]};--r:${COINS[i][2]}">${ico(COINS[i][3])}</i><b>${n}</b><span>${name}</span><small>${from} a month</small></li>`;

export const equity = () => `<div class="eq">
  <header class="cs-top eq-top"><h1>Equity<span class="script">tracking</span></h1><p class="eq-lead">Your stocks from different brokers, in one place on INDmoney.</p><p class="eq-role">Senior Product Designer · June 2025 – Present</p>
    <div class="eq-fan" data-fan>${img('s23-phone3-holdings', '')}${img('s23-phone4-stock', '')}${img('s23-phone2-indstocks', 'Equity tracking on INDmoney: one portfolio value across brokers, with its history')}</div></header>

  <section class="eq-story" data-story><div class="eq-pin">
    <div class="eq-lines">${lines.map(([h, t]) => `<div><h2>${h}</h2><p>${t}</p></div>`).join('')}</div>
    <div class="eq-coins" aria-hidden="true">${COINS.map(([n, c, r, d]) => `<div><i class="eq-coin" style="--c:${c};--r:${r}">${ico(d)}</i><span>${n}</span></div>`).join('')}</div>
  </div></section>

  <section class="eq-ways" data-in><h2>There are two ways to own a stock.</h2>
    <div class="eq-ways__row"><figure>${img('s18-indmoney', '')}<figcaption>Buy it on INDmoney</figcaption></figure><figure>${img('s18-brokers', '')}<figcaption>Buy it through another broker</figcaption></figure></div>
    <p>Some people do both.</p></section>

  <section class="eq-split" data-split><div class="eq-pin"><h2>But the app split them into two tabs.</h2>
    <div class="eq-split__row"><figure>${img('s19-phone-indstocks', 'Before: the Stocks tab, with only what was bought on INDmoney')}<figcaption><b>Stocks</b>Bought on INDmoney</figcaption></figure>
    <figure>${img('s19-phone-allbrokers', 'Before: the All Brokers tab, a short list of linked brokers')}<figcaption><b>All Brokers</b>Little more than a list</figcaption></figure>
    ${img('s16-note-equity', 'My note: split across 2 views. The All Brokers view didn’t provide much value, it only listed brokers and the amount invested.', 'eq-note')}</div></div></section>

  <section class="eq-goal"><p data-words>${words('We didn’t just want people to see their money.')}<br />${words('We wanted them to understand it.')}</p></section>

  <section class="eq-compare" data-in><h2>So we brought it back together.</h2>
    <div class="eq-panel"><div class="eq-ba" data-ba>${img('s23-phone2-indstocks', 'After: one portfolio value, with its history')}${img('s19-phone-allbrokers', 'Before: a list of linked brokers', 'eq-ba__was')}<i aria-hidden="true"></i><input type="range" min="0" max="100" value="100" aria-label="Compare before and after" /></div><span>Before</span><span>After</span></div>
    <p>Drag to compare</p></section>

  <section class="eq-tour" data-tour><div class="eq-pin"><ol>${STEPS.map(([h, t]) => `<li><button type="button" data-step><b>${h}</b><span><em>${t}</em></span></button></li>`).join('')}</ol>
    <div class="eq-panel"><div class="eq-phone">${[...new Set(STEPS.map((s) => s[2]))].map((n) => img(n, '')).join('')}<i aria-hidden="true"></i></div></div></div></section>

  <section class="eq-result" data-result><div class="eq-pin"><div><h2><span data-count>78K</span> people use it every month.</h2><p>It was 78K before the redesign. Each dot is 1,000 people.</p></div>
    <div class="eq-dots" aria-hidden="true">${Array.from({ length: 268 }, (_, i) => `<i${i < 78 ? ' class="was"' : ''}></i>`).join('')}</div></div></section>
  <dl class="eq-stats" data-in>${stat('6.4', '9.8', 'visits per person, a month')}${stat('15.7%', '18.9%', 'opened a single broker')}${stat('1.6%', '0.5%', 'stopped tracking an account')}</dl>

  <section class="eq-more" data-in><h2>Then the other trackers got the same care.</h2><ul>${grew(3, '+115%', 'Savings accounts', '82K → 177K')}${grew(4, '+208.8%', 'Bonds', '33K → 102K')}${grew(5, '+3%', 'Deposits', '96K → 99K')}${grew(9, '+30%', 'New trackers', '76K → 100K')}</ul></section>
</div>`;

const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), part = (p, a, b) => clamp((p - a) / (b - a));
// where the coins drift before they are in order, as fractions of the stage
const WIDE = [[.31, .74], [.09, .21], [.91, .22], [.07, .54], [.93, .53], [.2, .6], [.5, .66], [.8, .6], [.12, .84], [.88, .84], [.42, .87], [.66, .82]];
const TALL = [[.2, .56], [.52, .53], [.82, .57], [.14, .68], [.8, .69], [.34, .75], [.5, .64], [.66, .78], [.17, .82], [.84, .84], [.38, .9], [.62, .92]];

export function mountEquity(root, scroller, reduce) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const eq = $('.eq'), story = $('[data-story]'), split = $('[data-split]'), tour = $('[data-tour]'), result = $('[data-result]');
  const says = $$('.eq-lines > div'), coins = $$('.eq-coins > div'), fan = $$('[data-fan] img'), halves = $$('.eq-split figure'), note = $('.eq-note');
  const said = $$('[data-words] span'), goal = $('[data-words]'), steps = $$('.eq-tour li'), shots = $$('.eq-phone img'), ring = $('.eq-phone i'), dots = $$('.eq-dots i'), count = $('[data-count]');
  let vw, vh, raf = 0, step = -1, lit = -1, line = -1;
  eq.classList.toggle('is-still', reduce);
  const size = () => { vw = scroller.clientWidth; vh = scroller.clientHeight; };
  const pinned = (el, r = el.getBoundingClientRect()) => (r.bottom < 0 || r.top > vh ? null : clamp(-r.top / Math.max(1, r.height - vh)));

  function setStep(i) {
    if (i === step) return; step = i;
    const names = [...new Set(STEPS.map((s) => s[2]))], [, , n, [l, t, w, h]] = STEPS[i];
    steps.forEach((s, k) => { s.classList.toggle('on', k === i); s.firstElementChild.setAttribute('aria-current', k === i ? 'step' : 'false'); });
    shots.forEach((s, k) => s.classList.toggle('on', names[k] === n));
    Object.assign(ring.style, { left: `${l}%`, top: `${t}%`, width: `${w}%`, height: `${h}%` });
  }
  function setLit(n) {
    if (n === lit) return; lit = n;
    dots.forEach((d, i) => d.classList.toggle('on', i < n)); count.textContent = `${n}K`;
  }
  function placeCoins(p, clock) {
    const small = vw < 760, map = small ? TALL : WIDE, cols = small ? 4 : 6, gx = small ? vw * .225 : Math.min(vw * .13, 176), gy = small ? 104 : Math.min(vh * .22, 168);
    const forget = ease(part(p, .17, .31)), order = ease(part(p, .47, .62)), focus = ease(part(p, .76, .9)), mid = vh * (small ? .66 : .68);
    coins.forEach((c, i) => {
      const own = i === 6, hero = i === 0, bob = (1 - order) * (reduce ? 0 : 1);
      let x = map[i][0] * vw + Math.sin(clock * .5 + i * 1.7) * 8 * bob, y = map[i][1] * vh + Math.cos(clock * .6 + i * 2.3) * 10 * bob, s = 1, o = 1, turn = ((i * 37) % 30 - 15) * (1 - order);
      if (own) { x = mix(x, vw / 2, forget); y = mix(y, mid, forget); s = mix(1, small ? 1.7 : 2, forget); turn *= 1 - forget; }
      else { x += (x - vw / 2) * .22 * forget; y += (y - vh * .5) * .16 * forget; o = mix(1, .12, forget); s = mix(1, .8, forget); }
      const cx = vw / 2 + (i % cols - (cols - 1) / 2) * gx, cy = mid + (Math.floor(i / cols) - (12 / cols - 1) / 2) * gy;
      x = mix(x, cx, order); y = mix(y, cy, order); s = mix(s, 1, order); o = mix(o, 1, order);
      if (hero) { x = mix(x, vw / 2, focus); y = mix(y, mid, focus); s = mix(s, small ? 1.9 : 2.3, focus); }
      else { o = mix(o, .1, focus); s = mix(s, .82, focus); x += Math.sign(cx - vw / 2) * vw * (small ? .09 : .06) * focus; }
      c.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${turn.toFixed(2)}deg) scale(${s.toFixed(3)})`; c.style.opacity = o.toFixed(3);
      c.style.zIndex = (own && order < .5) || (hero && focus) ? 2 : 1;
    });
    const now = p < .22 ? 0 : p < .53 ? 1 : p < .82 ? 2 : 3;
    if (now !== line) { line = now; says.forEach((e, i) => { e.classList.toggle('on', i === now); e.classList.toggle('past', i < now); }); }
  }
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    let r = fan[0].parentElement.getBoundingClientRect();
    if (r.bottom > 0) { const k = reduce ? 1 : ease(clamp((vh - r.top) / (vh * .75))); fan[0].style.transform = `translateX(${-86 * k}%) rotate(${-7 * k}deg) scale(.86)`; fan[1].style.transform = `translateX(${86 * k}%) rotate(${7 * k}deg) scale(.86)`; }
    let p = pinned(story); if (p !== null) placeCoins(p, ms / 1000);
    if (reduce) return;
    p = pinned(split);
    if (p !== null) {
      const k = ease(part(p, .1, .55)), n = part(p, .62, .74), gap = vw < 760 ? 53 : 74;
      halves[0].style.transform = `translateX(${(-gap * k).toFixed(2)}%)`; halves[1].style.transform = `translateX(${(gap * k).toFixed(2)}%)`;
      halves.forEach((h, i) => { h.firstElementChild.style.transform = `rotate(${((i ? 2.5 : -2.5) * k).toFixed(2)}deg)`; h.lastElementChild.style.opacity = part(k, .7, 1); });
      note.style.opacity = clamp(n * 3); note.style.transform = `translate(-50%, 0) scale(${mix(1.5, 1, 1 - (1 - n) ** 3).toFixed(3)}) rotate(${mix(9, 0, n).toFixed(2)}deg)`;
    }
    r = goal.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh) { const k = clamp((vh * .82 - r.top) / (vh * .5)) * said.length; said.forEach((w, i) => (w.style.opacity = mix(.16, 1, clamp(k - i)))); }
    p = pinned(tour); if (p !== null) setStep(Math.min(3, Math.floor(p * 4)));
    p = pinned(result); if (p !== null) setLit(Math.round(mix(78, 268, ease(part(p, .12, .8)))));
  }

  // before and after: a real range input on top, so it can be dragged, tapped or moved with the arrow keys
  const ba = $('[data-ba]'), range = ba.querySelector('input'); let sweep = 0, touched = false;
  const cut = (v) => ba.style.setProperty('--cut', `${v}%`);
  range.addEventListener('input', () => { touched = true; cancelAnimationFrame(sweep); cut(range.value); });
  cut(100);
  const reveal = () => {
    if (touched) return; if (reduce) { range.value = 50; return cut(50); }
    const t0 = performance.now(); (function go(t) { if (touched) return; const k = clamp((t - t0 - 350) / 1300), v = mix(100, 42, ease(k)); range.value = v; cut(v); if (k < 1) sweep = requestAnimationFrame(go); })(t0);
  };
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add('in'); seen.unobserve(e.target); if (e.target.contains(ba)) reveal(); }), { root: scroller, threshold: .3 });
  $$('[data-in]').forEach((n) => seen.observe(n));
  steps.forEach((s, i) => s.firstElementChild.addEventListener('click', () => {
    if (reduce) return setStep(i);
    scroller.scrollTo({ top: tour.offsetTop + (tour.offsetHeight - vh) * (i + .5) / 4, behavior: 'smooth' });
  }));

  size(); const ro = new ResizeObserver(size); ro.observe(scroller);
  setStep(0); setLit(reduce ? 268 : 78); placeCoins(reduce ? 1 : 0, 0); raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(sweep); ro.disconnect(); seen.disconnect(); };
}
