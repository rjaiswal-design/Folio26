// Wealth Tracking case study: scale the artboards, reveal slides once, count numbers up, and
// move between slides with Next buttons and the keyboard.
const slides = [...document.querySelectorAll('.slide')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// each slide's background fills the letterbox around its artboard
for (const s of slides) {
  const bg = s.querySelector('.art')?.style.background;
  if (bg && s.dataset.theme !== 'dark') s.style.setProperty('--slide-bg', bg);
}

/* the 1920×1080 artboard, scaled to contain */
const fit = () => {
  const s = Math.min(innerWidth / 1920, (window.visualViewport?.height || innerHeight) / 1080);
  document.documentElement.style.setProperty('--s', s.toFixed(4));
};
fit();
addEventListener('resize', fit);

/* numbers count up from 0, keeping their own format (₹, commas, k, %, decimals) */
function countUp(el) {
  const final = el.textContent;
  const parts = final.split(/(\d[\d,]*\.?\d*)/);   // keep text between numbers as-is
  const nums = parts.map((p) => (/^\d/.test(p) ? p : null));
  if (reduce || !nums.some(Boolean)) return;
  const fmt = (v, src) => {
    const dec = (src.split('.')[1] || '').length;
    const s = v.toFixed(dec);
    if (!src.includes(',')) return s;
    // Indian grouping when the source uses it (5,00,000), otherwise thousands
    const [int, frac] = s.split('.');
    const indian = /^\d{1,2}(,\d{2})+,\d{3}$/.test(src.split('.')[0]);
    const grouped = indian
      ? int.replace(/(\d)(?=(\d\d)+\d$)/g, '$1,')
      : int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return frac ? `${grouped}.${frac}` : grouped;
  };
  const t0 = performance.now(), dur = 1200;
  const step = (now) => {
    const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
    el.textContent = parts.map((p0, i) => (nums[i] ? fmt(parseFloat(nums[i].replace(/,/g, '')) * e, nums[i]) : p0)).join('');
    if (p < 1) requestAnimationFrame(step); else el.textContent = final;
  };
  requestAnimationFrame(step);
}

/* reveal once, when most of the slide is on screen */
const io = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('is-in');
    e.target.querySelectorAll('.count').forEach(countUp);
    io.unobserve(e.target);
  }
}, { threshold: 0.55 });
slides.forEach((s) => io.observe(s));

/* navigation */
const counter = document.querySelector('[data-counter]');
const bar = document.querySelector('.progress');
const current = () => {
  const y = scrollY + innerHeight / 2;
  let i = 0;
  slides.forEach((s, k) => { if (s.offsetTop <= y) i = k; });
  return i;
};
const go = (i) => slides[Math.max(0, Math.min(slides.length - 1, i))]?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
const onScroll = () => {
  const i = current();
  if (counter) counter.textContent = `${String(i + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  const max = document.documentElement.scrollHeight - innerHeight;
  bar?.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

document.addEventListener('click', (e) => {
  const b = e.target.closest('.next');
  if (!b) return;
  if (b.classList.contains('is-menu')) { location.href = '../#work'; return; }
  go(slides.indexOf(b.closest('.slide')) + 1);
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (['ArrowDown', 'ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(current() + 1); }
  else if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current() - 1); }
  else if (e.key === 'Escape') location.href = '../#work';
});
