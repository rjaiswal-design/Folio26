// V6 · the INDmoney case study: one tracker (equity), told in short beats. Facts come from the Wealth Tracking deck
// and Saksham's own account. Everything moves with the scroll, so the reader sets the pace.
import { opening } from './opening.js';
import { tour } from './tour.js';

const A = '../wealth-tracking/assets/', N = 'equity/';
// real sizes, so nothing on the page jumps while the screens load
const SIZE = { 'equity/logo-zerodha': [98, 98], 'equity/logo-groww': [98, 98], 'equity/logo-indmoney': [38, 38], 'equity/analytics-long': [750, 8704], 'equity/holdings-long': [750, 2760], 'equity/insights': [756, 1564], 'equity/family': [756, 1564], 'equity/gold': [606, 1251], 'equity/one-broker': [756, 1564], 'equity/ppf': [606, 1251], 's19-phone-allbrokers': [652, 1348], 's19-phone-indstocks': [652, 1348], 's23-phone2-indstocks': [756, 1564], 's23-phone3-holdings': [756, 1564], 's23-phone4-stock': [756, 1564], 's26-phone1': [677, 1400], 's26-phone2': [677, 1400], 's27-phone1': [677, 1400], 's27-phone2': [677, 1400], 's28-phone1': [677, 1400], 's28-phone2': [677, 1400] };
const img = (n, alt, cls = '') => `<img src="${n.startsWith(N) ? `${n}.png` : `${A}${n}@2x.png`}" alt="${alt}" width="${SIZE[n][0]}" height="${SIZE[n][1]}" decoding="async"${cls ? ` class="${cls}"` : ''} />`;

// the coins are 3D renders from tools/coins.html. The first one is the hero of the story
const COINS = [['Equity', 'equity'], ['US stocks', 'us-stocks'], ['Mutual funds', 'mutual-funds'], ['Banks', 'banks'], ['Bonds', 'bonds'], ['Deposits', 'deposits'], ['EPF', 'epf'], ['NPS', 'nps'], ['PPF', 'ppf'], ['Gold', 'gold'], ['Loans', 'loans'], ['PMS', 'pms']];
// what was wrong, each one marked on the old screens: heading, line, the piece to lift out of the Stocks tab, and out of the All Brokers tab (left, top, width, height in %)
const WRONG = [
  ['Your stocks lived in two tabs.', 'What you bought on INDmoney sat in one. Everything else sat in another.', [5.5, 12.4, 17, 4.6], [65, 12, 23, 4.8]],
  ['So you never saw one total.', 'The big number only counted what you bought on INDmoney.', [5, 17.8, 55, 8.4], null],
  ['All Brokers was just a list.', 'A name and an amount. There was little reason to open it again.', null, [6.6, 47.4, 87, 20]],
  ['The analytics were hidden.', 'They sat on a separate screen, away from your stocks.', null, [5.5, 69.5, 89, 17.5]],
];
// the main change: brokers used to be rows in a list, now each one is a tab with its own page
const SWAP = [
  ['Brokers were items in a list.', 'A name and an amount. INDmoney wasn’t even in it, because it had its own tab.'],
  ['Now each broker<br />is a tab.', 'INDmoney sits right next to Groww, Zerodha and any other broker you use.'],
  ['Overall adds them all up.', 'Your whole portfolio in one view, INDmoney included.'],
  ['And each one gets<br />its own page.', 'Open a broker to see just that portfolio, with its own value, returns and history.'],
];
// each broker as a row, then as a tab: left, top, width, height in % of the phone
const BROKERS = [
  ['INDmoney', 'indmoney', '', [-34, 38, 84.6, 8.6], [28.9, 14.85, 28.9, 3.6]],
  ['Groww', 'groww', 'Retry', [7.7, 58.2, 84.6, 8.6], [59.75, 14.85, 23, 3.6]],
  ['Zerodha', 'zerodha', '₹50,000', [7.7, 48.15, 84.6, 8.6], [84.7, 14.85, 25, 3.6]],
];
// the views people move between, all sharing the same tabs
const VIEWS = [
  ['Portfolio', 's23-phone2-indstocks', 'What it’s all worth, and how it has moved.'],
  ['Holdings', 's23-phone3-holdings', 'Every stock you own. Pick a broker to narrow it down.'],
  ['One stock', 's23-phone4-stock', 'The same view again, for a single stock.'],
  ['Family', 'equity/family', 'Your family’s investments too, with a tab for each person.'],
];
// the questions the analytics answer, and where each answer sits in the long screen (px of 8704)
const LONG = 8704;
const ASKS = [
  ['What have I made so far?', 'Every gain in one place, with good and bad months at a glance.', 1150],
  ['Am I beating the market?', 'Your portfolio next to an index, as if you had bought that instead.', 2700],
  ['How risky is it?', 'Six measures, each explained in a few plain words.', 4030],
  ['Am I relying on one sector?', 'Where your money sits, and a nudge when it’s out of balance.', 7250],
];
// line breaks are set by hand: 'lg' only breaks on wide screens, 'sm' only on phones
const lines = [
  ['The more you have,<br />the easier it is<br class="sm" /> to lose track.', '', 'There’s a lot you can own'],
  ['I forgot about my<br />own EPF.', 'It’s my retirement fund, and I’d lost sight of it until I tracked it on INDmoney.'],
  ['Wealth tracking<br class="sm" /> puts it all<br />in one place.', 'INDmoney now tracks ₹5,00,000&nbsp;Cr, for about 2.9M people a month.'],
  ['Let’s zoom in<br />on one: equity.', 'The Indian stocks you own, whichever broker you bought them with.'],
];
// a broker's coin, from the same mould as the assets
const maker = (n) => `<img src="equity/coins/broker-${n}.webp" alt="" width="640" height="640" decoding="async" />`;
const words = (s) => s.split(' ').map((w) => `<span>${w}</span>`).join(' ');
// a piece of a screen, cut out and raised above the rest of it
const lift = (n, r, i) => (r ? `<i class="eq-lift${i === 3 ? ' empty' : ''}" data-at="${i}" aria-hidden="true" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%">${i === 3 ? 'No analytics here' : `<img src="${A}${n}@2x.png" alt="" style="width:${1e4 / r[2]}%;left:${-100 * r[0] / r[2]}%;top:${-100 * r[1] / r[3]}%" />`}</i>` : '');
const old = (n, alt, label, k) => `<figure><div>${img(n, alt)}${WRONG.map((w, i) => lift(n, w[2 + k], i)).join('')}</div><figcaption>${label}</figcaption></figure>`;
const steps = (list) => `<ol>${list.map(([h, t]) => `<li><button type="button" data-step><b>${h}</b><span><em>${t}</em></span></button></li>`).join('')}</ol>`;
// one result: what it means first, then the number before and after, then the screen it belongs to
const stat = (h, t, a, b, u, n) => { const top = Math.max(a, b); return `<li data-in data-stat="${a},${b},${u}"><h3>${h}</h3><b>${b}${u}</b><p>${t}</p><dl><div style="--w:${a / top}"><dt>From</dt><dd>${a}${u}</dd></div><div class="now" style="--w:${b / top}"><dt>To</dt><dd>${b}${u}</dd></div></dl>${img(n, '')}</li>`; };
const grew = (n, name, from, was, now) => `<li data-in><div class="eq-pair">${was ? img(was, '') : ''}${img(now, `${name}: the new screen`)}</div><b>${n}</b><span>${name}</span><small>${from} people a month</small></li>`;

export const equity = () => `<div class="eq">
  <header class="cs-top eq-top"><h1>Wealth tracking</h1><p class="eq-lead">Everything you own, in one place on INDmoney</p>
    <div class="eq-fan"><div class="eq-turn"><div class="eq-face">${img('s23-phone2-indstocks', 'Equity tracking on INDmoney, scrolling from the portfolio value to the holdings, then through the Insights tab')}
      <div class="eq-screen eq-live" aria-hidden="true">${img('equity/holdings-long', '', 'eq-pane')}${img('equity/analytics-long', '', 'eq-pane')}<div class="eq-tabs">${img('equity/holdings-long', '')}${img('equity/analytics-long', '')}<i></i></div></div></div></div></div></header>

  <section class="eq-story" data-story><div class="eq-pin">
    <div class="eq-lines">${lines.map(([h, t, over]) => `<div>${over ? `<p class="eq-over">${over}</p>` : ''}<h2>${h}</h2>${t ? `<p>${t}</p>` : ''}</div>`).join('')}</div>
    <div class="eq-coins" aria-hidden="true">${COINS.map(([, f], i) => `<div><i class="eq-coin">${CLOSE.includes(i) ? `<img src="equity/coins/${f}.webp" alt="" width="640" height="640" decoding="async" />` : ''}<img src="equity/coins/air-${f}.webp" alt="" width="640" height="640" decoding="async" /></i></div>`).join('')}</div>
  </div></section>

  <section class="eq-ways" data-in><h2>There are two ways<br />to own a stock.</h2><p>Some people do both.</p>
    <div class="eq-ways__row"><figure>${maker('indmoney')}<figcaption>Buy it on INDmoney</figcaption></figure><figure>${['zerodha', 'groww', 'angel'].map(maker).join('')}<figcaption>Buy it through another broker</figcaption></figure></div></section>

  <section class="eq-tour eq-wrong" data-tour="wrong"><div class="eq-pin"><div><p class="eq-tag">The problem</p>${steps(WRONG)}</div>
    <div class="eq-panel" data-tilt>${old('s19-phone-indstocks', 'The old Stocks tab, with only what was bought on INDmoney', 'Stocks tab', 0)}${old('s19-phone-allbrokers', 'The old All Brokers tab, a short list of linked brokers', 'All Brokers tab', 1)}</div></div></section>

  <section class="eq-goal"><p data-words><em>${words('We didn’t just want people to')}</em><br />${words('see their money.')}<br /><em>${words('We wanted them to')}</em><br />${words('understand it.')}</p></section>

  <section class="eq-swap" data-swap><div class="eq-pin">
    <div class="eq-swap__say"><p class="eq-tag">What we changed</p><div>${SWAP.map(([h, t]) => `<div><h2>${h}</h2><p>${t}</p></div>`).join('')}</div>
      <nav aria-label="Steps">${SWAP.map(([h]) => `<button type="button" aria-label="${h.replace('<br />', ' ')}"><i></i></button>`).join('')}</nav></div>
    <div class="eq-swap__stage" data-tilt><div class="eq-phone">${img('s19-phone-allbrokers', 'Before: brokers in a list')}${img('s23-phone2-indstocks', 'After: brokers as tabs, with Overall selected')}${img('equity/one-broker', 'After: the INDmoney tab, with its own portfolio')}
      ${BROKERS.map(([n, l, v]) => `<div class="eq-row" aria-hidden="true">${img(`equity/logo-${l}`, '')}<b>${n}</b><span>${v}</span></div>`).join('')}
      <button type="button" class="eq-hit" data-hit="2" style="left:7.6%;width:19.3%" aria-label="Show Overall"></button><button type="button" class="eq-hit" data-hit="3" style="left:28.9%;width:28.9%" aria-label="Show INDmoney"></button></div>
      <p class="eq-hint">Tap Overall or INDmoney</p></div>
  </div></section>

  <section class="eq-views" data-in data-views><h2>The tabs follow<br />you everywhere.</h2><p>Go from everything you own down to a single stock without learning a new layout.</p>
    <div class="eq-seg" role="group" aria-label="Choose a screen"><i></i>${VIEWS.map(([n]) => `<button type="button">${n}</button>`).join('')}</div>
    <div class="eq-flow">${VIEWS.map(([n, f, t]) => `<div>${img(f, `${n}: ${t}`)}</div>`).join('')}</div><p class="eq-views__cap" aria-live="polite"></p></section>

  <section class="eq-why" data-in><p class="eq-tag">What we added</p><h2>Then we gave people<br class="lg" /> a reason to come back.</h2><p>A total only tells you what you have. So we put the analytics right below it, to answer what people ask next.</p></section>
  <section class="eq-tour eq-asks" data-tour="asks"><div class="eq-pin"><div class="eq-slab" data-tilt>${steps(ASKS)}
    <div class="eq-glow"><div class="eq-phone">${img('equity/insights', 'The new Insights tab, scrolling through gains, a comparison with the market, risk and sectors')}<div class="eq-screen">${img('equity/analytics-long', '')}</div></div></div></div></div></section>

  <section class="eq-result" data-result><div><p class="eq-tag">The impact of the redesign</p><h2><span data-count>268K</span> people <span data-verb>now track</span> their stocks here every month.</h2><p>That’s up from 78K, more than three times as many. Each dot is 1,000 people.</p><div class="eq-seg eq-seg--two" role="group" aria-label="Compare then and now" data-when><i></i><button type="button">Then</button><button type="button">Now</button></div></div>
    <div class="eq-dots" aria-hidden="true">${Array.from({ length: 268 }, (_, i) => `<i${i < 78 ? ' class="was"' : ''}></i>`).join('')}</div></section>
  <section class="eq-stats"><h2>And the people who came<br class="lg" /> used it more.</h2><ul>${stat('They come back more often.', 'Visits per person, each month', 6.4, 9.8, '', 's23-phone2-indstocks')}${stat('They look closer.', 'People who open one broker to see the detail', 15.7, 18.9, '%', 'equity/one-broker')}${stat('Fewer of them leave.', 'People who stop tracking an account', 1.6, .5, '%', 's23-phone3-holdings')}</ul></section>

  <section class="eq-more"><p class="eq-tag">What came next</p><h2>The other trackers<br class="lg" /> got the same design.</h2><p>Here’s how many more people use each one every month.</p><ul>${grew('+115%', 'Savings accounts', '82K → 177K', 's26-phone1', 's26-phone2')}${grew('+208.8%', 'Bonds', '33K → 102K', 's27-phone1', 's27-phone2')}${grew('+3%', 'Deposits', '96K → 99K', 's28-phone1', 's28-phone2')}${grew('+30%', 'New: gold, PPF, PMS and more', '76K → 100K', 'equity/ppf', 'equity/gold')}</ul></section>
</div>`;

const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), part = (p, a, b) => clamp((p - a) / (b - a));
const CLOSE = [0, 6];   // equity and EPF each get a close-up, turned to face you
// the coins adrift, in COINS order: where each one is on the stage (fractions) and how wide it looks (% of the stage).
// They are all the same coin, so how wide it looks is how near it is, and that also sets its blur and how far it moves
const WIDE = [[.245, .665, 9.6], [.035, .225, 14.6], [.77, .185, 14], [.015, .7, 21], [.995, .7, 19], [.128, .43, 6.2], [.6, .83, 12], [.79, .6, 4.4], [.215, 1.01, 15.2], [.835, .845, 12], [.4, .92, 7.6], [.935, .33, 7.2]];
const TALL = [[.24, .665, 20], [.05, .23, 28], [.82, .17, 28], [-.01, .82, 42], [1.02, .66, 37], [.3, .33, 12], [.52, .79, 23], [.56, .63, 9], [.27, 1, 29], [.93, .86, 24], [.78, .98, 15], [.64, .315, 13.5]];
const SHARP = [13.5, 26];   // the width at which a coin is in focus, on wide and on tall stages

export function mountEquity(root, scroller, reduce, wait = 0) {
  const live = reduce ? null : tour(root.querySelector('.eq-face'), scroller), endOpening = reduce ? null : opening(root.querySelector('.eq-top'), wait, live.start);
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const eq = $('.eq'), story = $('[data-story]'), tours = $$('[data-tour]'), result = $('[data-result]');
  const says = $$('.eq-lines > div'), coins = $$('.eq-coins > div');
  const said = $$('[data-words] span'), goal = $('[data-words]'), dots = $$('.eq-dots i'), count = $('[data-count]');
  let vw, vh, raf = 0, count0 = 0, lit = -1, line = -1;
  eq.classList.toggle('is-still', reduce);
  const size = () => { vw = scroller.clientWidth; vh = scroller.clientHeight; seat(); };
  const pinned = (el, r = el.getBoundingClientRect()) => (r.bottom < 0 || r.top > vh ? null : clamp(-r.top / Math.max(1, r.height - vh)));

  const goTo = (el, p) => scroller.scrollTo({ top: el.offsetTop + (el.offsetHeight - vh) * p, behavior: 'smooth' });

  // a segmented control: the white pill slides to whichever button is on
  function segment(el, pick) {
    const pill = el.firstElementChild, btns = [...el.querySelectorAll('button')]; let at = 0;
    const lay = () => { const b = btns[at]; pill.style.width = `${b.offsetWidth}px`; pill.style.transform = `translateX(${b.offsetLeft}px)`; };
    const set = (i) => { at = i; btns.forEach((b, k) => b.setAttribute('aria-pressed', k === i)); lay(); };
    btns.forEach((b, i) => b.addEventListener('click', () => pick(i))); return { set, lay };
  }

  // brokers: rows lift off the old list, fly up and land as tabs; then the page behind each tab opens
  const swap = $('[data-swap]'), sayings = $$('.eq-swap__say > div > div'), bars = $$('.eq-swap nav button'), rows = $$('.eq-row'), layers = $$('.eq-swap .eq-phone > img'), hint = $('.eq-hint'), hits = $$('.eq-hit');
  const SPOTS = [.08, .52, .66, .92]; let said4 = -1;
  function placeRows(p) {
    const up = ease(part(p, .03, .13)), done = part(p, .47, .5), small = vw < 760;
    rows.forEach((r, i) => {
      const [, , , a, b] = BROKERS[i], k = ease(part(p, .2 + i * .035, .4 + i * .035)), pop = Math.sin(Math.PI * k), v = a.map((q, j) => mix(q, b[j], k));
      Object.assign(r.style, { left: `${v[0].toFixed(2)}%`, top: `${v[1].toFixed(2)}%`, width: `${v[2].toFixed(2)}%`, height: `${v[3].toFixed(2)}%`, fontSize: `${mix(4.3, 2.95, k).toFixed(2)}cqw`,
        opacity: ((i ? 1 : part(p, .1, .2)) * (1 - done)).toFixed(3), transform: `scale(${(1 + (small ? .03 : .07) * up * (1 - k) + .08 * pop).toFixed(3)})` });
      r.style.setProperty('--k', k.toFixed(3)); r.style.setProperty('--up', (up * (1 - k) + pop).toFixed(3));
    });
    layers[0].style.filter = `brightness(${(mix(1, .5, up) * (1 - part(p, .2, .27))).toFixed(3)})`;
    layers[1].style.opacity = ease(part(p, .27, .4)).toFixed(3); layers[2].classList.toggle('on', p >= .78); 
    const now = p < .24 ? 0 : p < .56 ? 1 : p < .78 ? 2 : 3;
    bars.forEach((b, i) => (b.firstElementChild.style.transform = `scaleX(${part(p, [0, .24, .56, .78][i], [.24, .56, .78, 1][i]).toFixed(3)})`));
    if (now === said4) return; said4 = now;
    sayings.forEach((e, i) => { e.classList.toggle('on', i === now); e.classList.toggle('past', i < now); });
    hint.classList.toggle('on', now > 1); hits.forEach((h) => { h.disabled = now < 1; h.setAttribute('aria-pressed', +h.dataset.hit === now); });
  }
  const toSpot = (i) => (reduce ? placeRows(SPOTS[i]) : goTo(swap, SPOTS[i]));
  bars.forEach((b, i) => b.addEventListener('click', () => toSpot(i))); hits.forEach((h) => h.addEventListener('click', () => toSpot(+h.dataset.hit)));

  // the row of phones: tap a name, tap a phone, or drag
  const flow = $('.eq-flow'), phones = [...flow.children], cap = $('.eq-views__cap'); let view = 0, grab = null, moved = false;
  const fan4 = (pos, live) => phones.forEach((f, i) => {
    const d = i - pos, a = Math.abs(d), gap = vw < 760 ? 78 : 92;
    f.style.transition = live || reduce ? 'none' : ''; f.style.zIndex = 9 - Math.round(a);
    f.style.transform = `translateX(${(d * gap - Math.sign(d) * Math.max(0, a - 1) * 22).toFixed(2)}%) translateZ(${(-Math.min(a, 3) * 130).toFixed(0)}px) rotateY(${(Math.max(-1, Math.min(1, d)) * -24).toFixed(2)}deg)`;
    f.style.setProperty('--dim', Math.min(.7, a * .5).toFixed(3));
  });
  const show = (i) => { view = Math.max(0, Math.min(VIEWS.length - 1, i)); seg.set(view); cap.textContent = VIEWS[view][2]; fan4(view); };
  const seg = segment($('.eq-views .eq-seg'), show);
  flow.addEventListener('pointerdown', (e) => { grab = { x: e.clientX, t: e.timeStamp, dx: 0 }; moved = false; });
  flow.addEventListener('pointermove', (e) => { if (!grab) return; grab.dx = e.clientX - grab.x; if (!moved && Math.abs(grab.dx) > 6) { moved = true; flow.setPointerCapture(e.pointerId); } if (moved) fan4(Math.max(-.3, Math.min(VIEWS.length - .7, view - grab.dx / (phones[0].offsetWidth * .92))), true); });
  const drop = (e) => { if (!grab) return; const { dx, t } = grab, fast = Math.abs(dx) / Math.max(1, e.timeStamp - t) > .35; grab = null; if (moved) show(view - Math.sign(dx) * (fast ? 1 : Math.round(Math.abs(dx) / (phones[0].offsetWidth * .92)))); };
  flow.addEventListener('pointerup', drop); flow.addEventListener('pointercancel', drop);
  flow.addEventListener('click', (e) => { if (moved) return; const i = phones.findIndex((f) => f.contains(e.target)); if (i >= 0) show(i); });

  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) story.addEventListener('pointermove', (e) => { eye.tx = e.clientX / vw * 2 - 1; eye.ty = e.clientY / vh * 2 - 1; });

  // phones lean a little towards the pointer
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) $$('[data-tilt]').forEach((el) => {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.setProperty('--rx', `${((.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2)}deg`); el.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - .5) * 8).toFixed(2)}deg`); });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });

  // a pinned list on one side, screens on the other: each step moves the ring or scrolls the phone
  const walk = tours.map((el) => {
    const items = [...el.querySelectorAll('li')], figs = [...el.querySelectorAll('figure')], long = el.querySelector('.eq-screen img'); let at = -1;
    const set = (i) => {
      if (i === at) return; at = i;
      items.forEach((s, k) => { s.classList.toggle('on', k === i); s.firstElementChild.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      if (long) long.style.transform = `translateY(${(-ASKS[i][2] / LONG * 100).toFixed(3)}%)`;
      figs.forEach((f, k) => { f.classList.toggle('on', !!WRONG[i][2 + k]); f.querySelectorAll('.eq-lift').forEach((l) => l.classList.toggle('on', +l.dataset.at === i)); });
    };
    items.forEach((s, i) => s.firstElementChild.addEventListener('click', () => (reduce ? set(i) : goTo(el, (i + .5) / items.length))));
    set(0); return { el, set, n: items.length };
  });
  function setLit(n) {
    if (n === lit) return; lit = n;
    dots.forEach((d, i) => d.classList.toggle('on', i < n)); count.textContent = `${n}K`;
  }
  const eye = { x: 0, y: 0, tx: 0, ty: 0 };   // the pointer moves the camera a little
  // each coin's place on the ring is the one nearest to where it drifts, so they close in without crossing. EPF starts from the middle, so it takes the bottom
  let perch = 0, slots = [], turned = 0, pace = 0, last = 0, stop = null;
  function seat() {
    const h = says[3].querySelector('h2'); perch = says[3].parentElement.offsetTop + says[3].offsetTop + h.offsetTop + parseFloat(getComputedStyle(h).fontSize) * .24;   // equity ends up sitting on its headline, just overlapping it
    const map = vw < 760 ? TALL : WIDE, full = Math.PI * 2, at = map.map(([x, y]) => (Math.atan2((y - .47) * 1.35, x - .5) + full) % full), step = full / at.length;
    const line = at.map((a, i) => i).sort((a, b) => at[a] - at[b]), off = line.reduce((t, i, j) => t + at[i] - j * step, 0) / at.length;
    line.forEach((i, j) => (slots[i] = j * step + off));
  }
  function placeCoins(p, clock, enter = 0) {
    const small = vw < 760, map = small ? TALL : WIDE, sharp = SHARP[+small], focal = sharp * vw / 100, unit = coins[0].firstElementChild.offsetWidth, loose = reduce ? 0 : 1;
    const forget = ease(part(p, .15, .28)), ring = ease(part(p, .41, .56)), focus = ease(part(p, .855, .925)), big = small ? 1.9 : 2.3, mid = perch - big * unit * .56, drift = loose * (1 - ring);
    const camera = .16 * part(p, 0, .27) - .5 * enter;   // it moves in as you scroll, so near coins pass by faster than far ones
    // the ring: a circle lying on its back round the headline, seen from slightly above and leaning to one side. It turns by itself, and a little more as you scroll
    const full = Math.PI * 2, soft = (t) => (1 - Math.cos(Math.PI * t)) / 2, settle = soft(part(p, .66, .77)), lap = soft(part(p, .69, .858)), dt = Math.min(.05, Math.max(0, clock - last)); last = clock;
    // scrolling on ends the turning: equity swings round to the front, and the rest finish the lap in single file, each slipping behind it
    pace += ((settle ? 0 : .2 * loose) - pace) * Math.min(1, dt * 4); turned = ring ? turned + pace * dt : 0;
    const live = turned + (Math.min(p, .66) - .41) * 2.4;
    if (!settle) stop = null; else if (stop === null) stop = live + .5 + ((Math.PI / 2 - slots[0] - live - .5) % full + full) % full;
    const spin = settle ? mix(live, stop, settle) : live, rx = vw * (small ? .43 : .39), ry = Math.min(vh * (small ? .27 : .285), vw * (small ? .7 : .21)), lean = small ? -.1 : -.2, wide = vw * (small ? .2 : .118) / unit, cos = Math.cos(lean), sin = Math.sin(lean);
    eye.x += (eye.tx - eye.x) * .06; eye.y += (eye.ty - eye.y) * .06;
    let top = 0;
    coins.forEach((c, i) => {
      const coin = c.firstElementChild, own = i === 6, hero = i === 0, far = sharp / map[i][2], k = far / Math.max(.2, far - camera), near = k / far;
      let x = vw / 2 + (map[i][0] - .5) * vw * k + (Math.sin(clock * .42 + i * 1.7) * 9 - eye.x * 26) * near * drift, y = vh * .47 + (map[i][1] - .47) * vh * k + (Math.cos(clock * .5 + i * 2.3) * 11 - eye.y * 20) * near * drift;
      let s = map[i][2] * k * vw / 100 / unit, o = 1, turn = Math.sin(clock * .3 + i * 2.1) * 5 * drift, blur = (near < .68 ? (.68 - near) * .042 : Math.max(0, near - 1.2) * .13) * focal;
      if (own) { x = mix(x, vw * map[i][0], forget); y = mix(y, vh * (map[i][1] - .02), forget); s = mix(s, map[i][2] * 1.4 * vw / 100 / unit, forget); blur *= 1 - forget; }   // it stays where it is and comes into focus
      else { o = mix(1, .42, forget); blur += focal * .085 * forget; }
      const gap = hero ? 0 : ((slots[0] - slots[i]) % full + full) % full, left = gap - full * lap, tuck = hero ? 0 : lap && clamp(1 - left / .55);
      const a = spin + slots[0] - (lap ? Math.max(0, left) : gap), front = Math.sin(a), depth = 1 / (1 - .2 * front), u = Math.cos(a) * rx * depth, v = front * ry * depth;
      x = mix(x, vw / 2 + u * cos - v * sin - eye.x * 10 * depth * loose, ring); y = mix(y, vh * .485 + u * sin + v * cos - eye.y * 8 * depth * loose, ring);
      s = mix(s, wide * depth, ring); o = mix(o, 1, ring); blur = mix(blur, Math.max(0, .93 - depth) * focal * .1, ring); turn = mix(turn, Math.sin(a + i) * 12, ring);
      x = mix(x, vw / 2, focus); y = mix(y, mid, focus);
      if (hero) { s = mix(s, big, focus); turn *= 1 - settle; blur *= 1 - settle; }
      else { s *= 1 - .3 * tuck; o *= lap ? 1 - clamp(-left / .25) : 1; }
      c.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; c.style.opacity = o.toFixed(3);
      // the picture is laid out at twice the size, so it stays crisp when a coin comes close. Blur moves in steps, to be redrawn less often
      // equity and EPF flip over to face you: the two pictures swap while the coin is edge-on
      let flip = 1; if (CLOSE.includes(i)) { const pose = part(own ? forget * (1 - ring) : settle, .3, .75); flip = Math.max(.06, Math.abs(Math.cos(pose * Math.PI))); coin.children[0].style.opacity = +(pose >= .5); coin.children[1].style.opacity = +(pose < .5); }
      coin.style.transform = `rotate(${turn.toFixed(2)}deg) scale(${(s / 2 * flip).toFixed(4)}, ${(s / 2).toFixed(4)})`; blur = Math.round(blur * 2) / 2; coin.style.filter = blur ? `blur(${(blur / (s / 2)).toFixed(1)}px)` : '';
      // the headline is at 30: coins on the near side of the ring pass in front of it, the rest behind
      let z = ring > .5 ? Math.round(30 + front * 20) + (front > 0) : own || hero ? 25 : Math.min(24, Math.round(near * 12));
      if (hero && focus > .5) z = 25;   // the headline reads over the coin's edge
      if (hero) top = z; else if (tuck) z = Math.min(z, top - 1);
      c.style.zIndex = z;
    });
    const now = p < .2 ? 0 : p < .5 ? 1 : p < .856 ? 2 : p < .912 ? 2.5 : 3;   // nothing is said while the coin rises through the middle
    if (now !== line) { line = now; says.forEach((e, i) => { e.classList.toggle('on', i === now); e.classList.toggle('past', i < now); }); }
  }
  function frame(ms) {
    raf = requestAnimationFrame(frame);
    let r = story.getBoundingClientRect(); let p = pinned(story, r); if (p !== null && !reduce) placeCoins(p, ms / 1000, clamp(r.top / vh));
    if (reduce) return;
    r = goal.getBoundingClientRect();
    if (r.bottom > 0 && r.top < vh) { const k = clamp((vh * .82 - r.top) / (vh * .5)) * said.length; said.forEach((w, i) => (w.style.opacity = mix(.16, 1, clamp(k - i)))); }
    p = pinned(swap); if (p !== null) placeRows(p);
    walk.forEach((w) => { const q = pinned(w.el); if (q !== null) w.set(Math.min(w.n - 1, Math.floor(q * w.n))); });
  }

  // the count plays by itself when the section comes into view, and again when Then or Now is tapped
  const play = (to, wait = 0) => { cancelAnimationFrame(count0); when.set(to === 78 ? 0 : 1); $('[data-verb]').textContent = to === 78 ? 'tracked' : 'now track'; if (reduce) return setLit(to); const from = lit, t0 = performance.now(), ms = wait ? 2000 : 1100; (function go(t) { const k = clamp((t - t0 - wait) / ms); setLit(Math.round(mix(from, to, ease(k)))); if (k < 1) count0 = requestAnimationFrame(go); })(t0); };
  const when = segment($('[data-when]'), (i) => play(i ? 268 : 78));
  const tally = (el) => { const [a, b, u] = el.dataset.stat.split(','), out = el.querySelector('b'), t0 = performance.now(); (function go(t) { const k = clamp((t - t0 - 250) / 1300); out.textContent = `${mix(+a, +b, 1 - (1 - k) ** 3).toFixed(1)}${u}`; if (k < 1 && out.isConnected) requestAnimationFrame(go); })(t0); };
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add('in'); seen.unobserve(e.target); if (reduce) return; if (e.target === result) play(268, 400); if (e.target.dataset.stat) tally(e.target); }), { root: scroller, threshold: .3 });
  [...$$('[data-in]'), result].forEach((n) => seen.observe(n));

  size(); placeRows(reduce ? SPOTS[2] : 0); show(0); when.set(reduce ? 1 : 0);
  const ro = new ResizeObserver(() => { size(); if (reduce) placeCoins(.62, 0); seg.lay(); when.lay(); fan4(view); }); ro.observe(scroller);
  setLit(reduce ? 268 : 78); placeCoins(reduce ? .62 : 0, 0); raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(count0); endOpening?.(); live?.stop(); ro.disconnect(); seen.disconnect(); };
}
