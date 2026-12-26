// V6 · the INDmoney case study: one tracker (equity), told in short beats. Facts come from the Wealth Tracking deck
// and Saksham's own account. Everything moves with the scroll, so the reader sets the pace.
const A = '../wealth-tracking/assets/', N = 'equity/';
// real sizes, so nothing on the page jumps while the screens load
const SIZE = { 'equity/analytics-long': [700, 7280], 'equity/family': [756, 1564], 'equity/gold': [606, 1251], 'equity/one-broker': [756, 1564], 'equity/ppf': [606, 1251], 's18-brokers': [1049, 469], 's18-indmoney': [473, 461], 's19-phone-allbrokers': [652, 1348], 's19-phone-indstocks': [652, 1348], 's23-phone2-indstocks': [756, 1564], 's23-phone3-holdings': [756, 1564], 's23-phone4-stock': [756, 1564], 's26-phone1': [677, 1400], 's26-phone2': [677, 1400], 's27-phone1': [677, 1400], 's27-phone2': [677, 1400], 's28-phone1': [677, 1400], 's28-phone2': [677, 1400] };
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
// what was wrong, each one marked on the old screens: heading, line, ring on the Stocks tab, ring on the All Brokers tab (left, top, width, height in %)
const WRONG = [
  ['Your stocks lived in two tabs.', 'What you bought on INDmoney sat in one. Everything else sat in another.', [5.5, 12.4, 17, 4.6], [65, 12, 23, 4.8]],
  ['So you never saw one total.', 'The big number only counted what you bought on INDmoney.', [5, 17.8, 55, 8.4], null],
  ['All Brokers was just a list.', 'A name and an amount. There was little reason to open it again.', null, [5.5, 47, 89, 20.6]],
  ['The analytics were hidden.', 'They sat on a separate screen, away from your stocks.', null, [5.5, 69.5, 89, 17.5]],
];
// the questions the analytics answer, and where each answer sits in the long screen (px of 7280)
const LONG = 7280;
const ASKS = [
  ['What have I made so far?', 'Every gain in one place, with good and bad months at a glance.', 1160],
  ['Am I beating the market?', 'Your portfolio next to an index, as if you had bought that instead.', 2610],
  ['How risky is it?', 'Eight measures, each explained in a few plain words.', 3830],
  ['Am I relying on one sector?', 'Where your money sits, and a nudge when it’s out of balance.', 5880],
];
const lines = [
  ['There’s a lot you can own on INDmoney.', 'The more you have, the easier it is to lose track.'],
  ['I forgot about my own EPF.', 'It’s a retirement fund, and part of my salary was going into it. I had lost sight of it until I could track it on INDmoney.'],
  ['Wealth tracking puts it all in one place.', 'INDmoney now tracks ₹5,00,000&nbsp;Cr, for about 2.9M people a month.'],
  ['This is the story of one tracker: equity.', 'The Indian stocks you own, whichever broker you bought them with.'],
];
const words = (s) => s.split(' ').map((w) => `<span>${w}</span>`).join(' ');
const ring = (r, cls = '') => `<i class="eq-ring${cls}" aria-hidden="true"${r ? ` style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"` : ''}></i>`;
const steps = (list) => `<ol>${list.map(([h, t]) => `<li><button type="button" data-step><b>${h}</b><span><em>${t}</em></span></button></li>`).join('')}</ol>`;
const shot = (n, alt, label, r, cls = '') => `<figure class="${cls}"><div>${img(n, alt)}${r ? ring(r) : ''}</div><figcaption>${label}</figcaption></figure>`;
const fix = (h, t, a, b) => `<article class="eq-fix" data-in><div><h3>${h}</h3><p>${t}</p></div><div class="eq-panel">${a}${b}</div></article>`;
// one result: what it means first, then the number before and after, then the screen it belongs to
const stat = (h, t, a, b, u, n) => { const top = Math.max(a, b); return `<li data-in><h3>${h}</h3><p>${t}</p><dl><div style="--w:${a / top}"><dt>From</dt><dd>${a}${u}</dd></div><div class="now" style="--w:${b / top}"><dt>To</dt><dd>${b}${u}</dd></div></dl>${img(n, '')}</li>`; };
const grew = (n, name, from, was, now) => `<li data-in><div class="eq-pair">${was ? img(was, '') : ''}${img(now, `${name}: the new screen`)}</div><b>${n}</b><span>${name}</span><small>${from} people a month</small></li>`;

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

  <section class="eq-tour eq-wrong" data-tour="wrong"><div class="eq-pin"><div><p class="eq-tag">The problem</p>${steps(WRONG)}</div>
    <div class="eq-panel"><figure><div>${img('s19-phone-indstocks', 'The old Stocks tab, with only what was bought on INDmoney')}${ring()}</div><figcaption>Stocks tab</figcaption></figure><figure><div>${img('s19-phone-allbrokers', 'The old All Brokers tab, a short list of linked brokers')}${ring()}</div><figcaption>All Brokers tab</figcaption></figure></div></div></section>

  <section class="eq-goal"><p data-words>${words('We didn’t just want people to see their money.')}<br />${words('We wanted them to understand it.')}</p></section>

  <section class="eq-fixes"><p class="eq-tag">What we changed</p><h2>One place for every stock you own.</h2>
    ${fix('Two tabs became one.', 'Your brokers now sit side by side at the top. See them all as one total, or tap just one.', `<figure class="eq-two"><div>${img('s19-phone-indstocks', '')}${img('s19-phone-allbrokers', 'Before: two separate tabs')}</div><figcaption>Before</figcaption></figure>`, shot('s23-phone2-indstocks', 'After: one screen, with every broker along the top and one total', 'After', [5, 22.6, 93, 20], 'now'))}
    ${fix('A list of brokers became a list of stocks.', 'You can see what you actually own and how each stock is doing, then search or sort it.', shot('s19-phone-allbrokers', 'Before: broker names and amounts', 'Before', null), shot('s23-phone3-holdings', 'After: every holding with its value and return', 'After', [4, 34, 92, 18], 'now'))}
    ${fix('You can go deeper, or wider.', 'Every stock has its own page. And your family’s stocks have a home too. Neither existed before.', shot('s23-phone4-stock', 'New: a page for one stock', 'New: one stock', null, 'now'), shot('equity/family', 'New: the family view', 'New: your family', null, 'now'))}</section>

  <section class="eq-why" data-in><p class="eq-tag">What we added</p><h2>Then we gave people a reason to come back.</h2><p>A total only tells you what you have. So we put the analytics right below it, to answer what people ask next.</p></section>
  <section class="eq-tour eq-asks" data-tour="asks"><div class="eq-pin">${steps(ASKS)}
    <div class="eq-panel"><div class="eq-phone">${img('equity/one-broker', 'The new Insights tab, scrolling through gains, a comparison with the market, risk and sectors')}<div class="eq-screen">${img('equity/analytics-long', '')}</div></div></div></div></section>

  <section class="eq-result" data-result><div><p class="eq-tag">The impact of the redesign</p><h2><span data-count>268K</span> people now track their stocks here every month.</h2><p>That’s up from 78K, more than three times as many. Each dot is 1,000 people.</p><ul class="eq-key"><li>78K then</li><li>190K more now</li></ul></div>
    <div class="eq-dots" aria-hidden="true">${Array.from({ length: 268 }, (_, i) => `<i${i < 78 ? ' class="was"' : ''}></i>`).join('')}</div></section>
  <section class="eq-stats"><h2>And the people who came used it more.</h2><ul>${stat('They come back more often.', 'Visits per person, each month', 6.4, 9.8, '', 's23-phone2-indstocks')}${stat('They look closer.', 'People who open one broker to see the detail', 15.7, 18.9, '%', 'equity/one-broker')}${stat('Fewer of them leave.', 'People who stop tracking an account', 1.6, .5, '%', 's23-phone3-holdings')}</ul></section>

  <section class="eq-more"><p class="eq-tag">What came next</p><h2>The other trackers got the same design.</h2><p>Here’s how many more people use each one every month.</p><ul>${grew('+115%', 'Savings accounts', '82K → 177K', 's26-phone1', 's26-phone2')}${grew('+208.8%', 'Bonds', '33K → 102K', 's27-phone1', 's27-phone2')}${grew('+3%', 'Deposits', '96K → 99K', 's28-phone1', 's28-phone2')}${grew('+30%', 'New: gold, PPF, PMS and more', '76K → 100K', 'equity/ppf', 'equity/gold')}</ul></section>
</div>`;

const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2), part = (p, a, b) => clamp((p - a) / (b - a));
// where the coins drift before they are in order, as fractions of the stage
const WIDE = [[.31, .74], [.09, .21], [.91, .22], [.07, .54], [.93, .53], [.2, .6], [.5, .66], [.8, .6], [.12, .84], [.88, .84], [.42, .87], [.66, .82]];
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

  // a pinned list on one side, screens on the other: each step moves the ring or scrolls the phone
  const walk = tours.map((el) => {
    const items = [...el.querySelectorAll('li')], figs = [...el.querySelectorAll('figure')], long = el.querySelector('.eq-screen img'); let at = -1;
    const set = (i) => {
      if (i === at) return; at = i;
      items.forEach((s, k) => { s.classList.toggle('on', k === i); s.firstElementChild.setAttribute('aria-current', k === i ? 'step' : 'false'); });
      if (long) long.style.transform = `translateY(${(-ASKS[i][2] / LONG * 100).toFixed(3)}%)`;
      figs.forEach((f, k) => {
        const r = WRONG[i][2 + k], ringEl = f.querySelector('.eq-ring'); f.classList.toggle('on', !!r); ringEl.classList.toggle('empty', i === 3);
        if (r) Object.assign(ringEl.style, { left: `${r[0]}%`, top: `${r[1]}%`, width: `${r[2]}%`, height: `${r[3]}%` });
      });
    };
    items.forEach((s, i) => s.firstElementChild.addEventListener('click', () => (reduce ? set(i) : scroller.scrollTo({ top: el.offsetTop + (el.offsetHeight - vh) * (i + .5) / items.length, behavior: 'smooth' }))));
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
    walk.forEach((w) => { const q = pinned(w.el); if (q !== null) w.set(Math.min(w.n - 1, Math.floor(q * w.n))); });
  }

  // the count plays once, by itself, when the section comes into view
  const play = () => { const t0 = performance.now(); (function go(t) { const k = clamp((t - t0 - 300) / 2000); setLit(Math.round(mix(78, 268, ease(k)))); if (k < 1) count0 = requestAnimationFrame(go); })(t0); };
  const seen = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; e.target.classList.add('in'); seen.unobserve(e.target); if (e.target === result && !reduce) play(); }), { root: scroller, threshold: .3 });
  [...$$('[data-in]'), result].forEach((n) => seen.observe(n));

  size(); const ro = new ResizeObserver(size); ro.observe(scroller);
  setLit(reduce ? 268 : 78); placeCoins(reduce ? 1 : 0, 0); raf = requestAnimationFrame(frame);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(count0); ro.disconnect(); seen.disconnect(); };
}
