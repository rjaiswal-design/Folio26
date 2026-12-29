// "The people who came used it more": three small facts. There are three ways to show them, to choose from:
// 1 · one phone with the facts floating over it, 2 · one phone and a list, taking turns, 3 · no phone, only the change itself.
// The switch between them only shows on this computer. Readers get FIRST.
const FIRST = 1, TURN = 3000, LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
// [what it is, before, after, unit, the screen it belongs to]
const FACTS = [
  ['Visits per person, a month', 6.4, 9.8, '', 's23-phone2-indstocks'],
  ['Opened a broker’s page', 15.7, 18.9, '%', 'equity/one-broker'],
  ['Stopped tracking', 1.6, .5, '%', 's23-phone3-holdings'],
];
const change = (a, b, u) => `<b><s>${a}${u}</s><i aria-label="to">→</i><span data-to="${a},${b},${u}">${b}${u}</span></b>`;

export function used(img) {
  const float = `<div class="us-phone">${img(FACTS[0][4], 'Equity tracking on INDmoney')}${FACTS.map(([t, a, b, u]) => `<p class="us-note">${change(a, b, u)}<small>${t}</small></p>`).join('')}</div>`;
  const turns = `<div class="us-phone">${FACTS.map(([, , , , n]) => img(n, '')).join('')}</div><div class="us-list">${FACTS.map(([t, a, b, u]) => `<button type="button"><small>${t}</small>${change(a, b, u)}<em></em></button>`).join('')}</div>`;
  const lines = FACTS.map(([t, a, b, u]) => { const top = Math.max(a, b) * 1.08; return `<div class="us-line" style="--a:${(a / top).toFixed(4)};--b:${(b / top).toFixed(4)}"><small>${t}</small><div><i></i><s></s><b></b></div>${change(a, b, u)}</div>`; }).join('');
  return `<section class="us" data-used><h2>The people who came<br class="sm" /> used it more</h2>${[float, turns, lines].map((h, i) => `<div class="us-v us-${i + 1}"${i + 1 === FIRST ? '' : ' hidden'}>${h}</div>`).join('')}
    ${LOCAL ? `<div class="us-pick" role="group" aria-label="Versions of this section">${[1, 2, 3].map((n) => `<button type="button" aria-pressed="${n === FIRST}">${n}</button>`).join('')}</div>` : ''}</section>`;
}

export function mountUsed(root, scroller, reduce) {
  const sec = root.querySelector('[data-used]'), all = [...sec.querySelectorAll('.us-v')], picks = [...sec.querySelectorAll('.us-pick button')], rows = [...sec.querySelectorAll('.us-list button')], shots = [...sec.querySelectorAll('.us-2 img')];
  let shown = FIRST, seen = false, turn = 0, raf = 0;
  // the number runs from what it was to what it is
  function count(box) {
    const outs = [...box.querySelectorAll('[data-to]')].map((e) => [e, ...e.dataset.to.split(',')]), t0 = performance.now(); cancelAnimationFrame(raf);
    (function go(t) { const k = Math.min(1, Math.max(0, (t - t0 - 250) / 800)); outs.forEach(([e, a, b, u]) => { e.textContent = `${(+a + (b - a) * (1 - (1 - k) ** 3)).toFixed(1)}${u}`; }); if (k < 1) raf = requestAnimationFrame(go); })(t0);
  }
  function row(i) {
    clearTimeout(turn); [rows, shots].forEach((l) => l.forEach((e, n) => e.classList.toggle('on', n === i))); rows.forEach((e, n) => e.setAttribute('aria-pressed', n === i));
    if (!reduce && seen && shown === 2) turn = setTimeout(row, TURN, (i + 1) % rows.length);
  }
  function play() { row(0); if (reduce) return; count(all[shown - 1]); sec.classList.add('in'); }
  function pick(n) {
    shown = n; all.forEach((e, i) => { e.hidden = i + 1 !== n; }); picks.forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n)); if (LOCAL) sessionStorage.setItem('used', n);
    if (seen) { sec.classList.remove('in'); void sec.offsetWidth; play(); }
  }
  picks.forEach((b, i) => b.addEventListener('click', () => pick(i + 1))); rows.forEach((b, i) => b.addEventListener('click', () => row(i)));
  const kept = LOCAL && +sessionStorage.getItem('used'); if (kept) pick(kept); row(0);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting === seen) return; seen = e.isIntersecting; if (seen) play(); else { clearTimeout(turn); sec.classList.remove('in'); } }, { root: scroller, rootMargin: '-45% 0px -45% 0px' }); io.observe(sec);
  return () => { io.disconnect(); clearTimeout(turn); cancelAnimationFrame(raf); };
}
