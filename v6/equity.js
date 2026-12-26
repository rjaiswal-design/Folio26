// V6 · the INDmoney case study: one tracker (equity), told in short beats. Facts come from the Wealth Tracking deck
// and Saksham's own account. Everything moves with the scroll, so the reader sets the pace.
const A = '../wealth-tracking/assets/', N = 'equity/';
// real sizes, so nothing on the page jumps while the screens load
const SIZE = { 'equity/logo-zerodha': [98, 98], 'equity/logo-groww': [98, 98], 'equity/logo-indmoney': [38, 38], 'equity/analytics-long': [750, 8704], 'equity/insights': [756, 1564], 'equity/family': [756, 1564], 'equity/gold': [606, 1251], 'equity/one-broker': [756, 1564], 'equity/ppf': [606, 1251], 's18-brokers': [1049, 469], 's18-indmoney': [473, 461], 's19-phone-allbrokers': [652, 1348], 's19-phone-indstocks': [652, 1348], 's23-phone2-indstocks': [756, 1564], 's23-phone3-holdings': [756, 1564], 's23-phone4-stock': [756, 1564], 's26-phone1': [677, 1400], 's26-phone2': [677, 1400], 's27-phone1': [677, 1400], 's27-phone2': [677, 1400], 's28-phone1': [677, 1400], 's28-phone2': [677, 1400] };
const img = (n, alt, cls = '') => `<img src="${n.startsWith(N) ? `${n}.png` : `${A}${n}@2x.png`}" alt="${alt}" width="${SIZE[n][0]}" height="${SIZE[n][1]}" decoding="async"${cls ? ` class="${cls}"` : ''} />`;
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
  ['There’s a lot<br class="sm" /> you can own.', 'On INDmoney or anywhere else. And the more you have, the easier it is to lose track.'],
  ['I forgot about my<br />own EPF.', 'It’s my retirement fund, and I’d lost sight of it until I tracked it on INDmoney.'],
  ['Wealth tracking<br class="sm" /> puts it all<br />in one place.', 'INDmoney now tracks ₹5,00,000&nbsp;Cr, for about 2.9M people a month.'],
  ['Let’s zoom in<br />on one: equity.', 'The Indian stocks you own, whichever broker you bought them with.'],
];
const words = (s) => s.split(' ').map((w) => `<span>${w}</span>`).join(' ');
// a piece of a screen, cut out and raised above the rest of it
const lift = (n, r, i) => (r ? `<i class="eq-lift${i === 3 ? ' empty' : ''}" data-at="${i}" aria-hidden="true" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%">${i === 3 ? 'No analytics here' : `<img src="${A}${n}@2x.png" alt="" style="width:${1e4 / r[2]}%;left:${-100 * r[0] / r[2]}%;top:${-100 * r[1] / r[3]}%" />`}</i>` : '');
const old = (n, alt, label, k) => `<figure><div>${img(n, alt)}${WRONG.map((w, i) => lift(n, w[2 + k], i)).join('')}</div><figcaption>${label}</figcaption></figure>`;
const steps = (list) => `<ol>${list.map(([h, t]) => `<li><button type="button" data-step><b>${h}</b><span><em>${t}</em></span></button></li>`).join('')}</ol>`;
// one result: what it means first, then the number before and after, then the screen it belongs to
const stat = (h, t, a, b, u, n) => { const top = Math.max(a, b); return `<li data-in data-stat="${a},${b},${u}"><h3>${h}</h3><b>${b}${u}</b><p>${t}</p><dl><div style="--w:${a / top}"><dt>From</dt><dd>${a}${u}</dd></div><div class="now" style="--w:${b / top}"><dt>To</dt><dd>${b}${u}</dd></div></dl>${img(n, '')}</li>`; };
const grew = (n, name, from, was, now) => `<li data-in><div class="eq-pair">${was ? img(was, '') : ''}${img(now, `${name}: the new screen`)}</div><b>${n}</b><span>${name}</span><small>${from} people a month</small></li>`;

export const equity = () => `<div class="eq">
  <header class="cs-top eq-top"><h1>Wealth tracking</h1><p class="eq-lead">Everything you own, in one place on INDmoney.</p>
    <div class="eq-fan" data-fan>${img('s23-phone3-holdings', '')}${img('s23-phone4-stock', '')}${img('s23-phone2-indstocks', 'Equity tracking on INDmoney: one portfolio value across brokers, with its history')}</div></header>

  <section class="eq-story" data-story><div class="eq-pin">
    <div class="eq-lines">${lines.map(([h, t]) => `<div><h2>${h}</h2><p>${t}</p></div>`).join('')}</div>
    <div class="eq-coins" aria-hidden="true">${COINS.map(([n, c, r, d]) => `<div><i class="eq-coin" style="--c:${c};--r:${r}">${ico(d)}</i><span>${n}</span></div>`).join('')}</div>
  </div></section>

  <section class="eq-ways" data-in><h2>There are two ways<br />to own a stock.</h2><p>Some people do both.</p>
    <div class="eq-ways__row"><figure>${img('s18-indmoney', '')}<figcaption>Buy it on INDmoney</figcaption></figure><figure>${img('s18-brokers', '')}<figcaption>Buy it through another broker</figcaption></figure></div></section>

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
// where the coins drift before they are in order, as fractions of the stage
const WIDE = [[.31, .74], [.07, .53], [.93, .55], [.1, .74], [.9, .76], [.21, .61], [.5, .64], [.79, .62], [.17, .89], [.82, .9], [.41, .88], [.65, .82]];
const TALL = [[.2, .56], [.52, .53], [.82, .57], [.14, .68], [.8, .69], [.34, .75], [.5, .64], [.66, .78], [.17, .82], [.84, .84], [.38, .9], [.62, .92]];

export function mountEquity(root, scroller, reduce) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const eq = $('.eq'), story = $('[data-story]'), tours = $$('[data-tour]'), result = $('[data-result]');
  const says = $$('.eq-lines > div'), coins = $$('.eq-coins > div'), fan = $$('[data-fan] img');
  const said = $$('[data-words] span'), goal = $('[data-words]'), dots = $$('.eq-dots i'), count = $('[data-count]');
  let vw, vh, raf = 0, count0 = 0, lit = -1, line = -1;
  eq.classList.toggle('is-still', reduce);
  const size = () => { vw = scroller.clientWidth; vh = scroller.clientHeight; };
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
  const ro = new ResizeObserver(() => { size(); seg.lay(); when.lay(); fan4(view); }); ro.observe(scroller);
  setLit(reduce ? 268 : 78); placeCoins(reduce ? 1 : 0, 0); raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(count0); ro.disconnect(); seen.disconnect(); };
}
