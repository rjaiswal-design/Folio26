// V6 · the drawer: a case study rises from the bottom edge and becomes the whole page. It has its own address
// (#case-zepto), so Back closes it and a link can open it; the bar at the top can also be dragged down.
import { CASES } from './cases.js';

export function drawer({ reduce, sound }) {
  const el = document.querySelector('.drawer'), sheet = el.querySelector('.drawer__sheet'), scroller = el.querySelector('.drawer__scroll');
  const bar = el.querySelector('.drawer__bar'), nav = el.querySelector('.drawer__nav'), cs = el.querySelector('.cs');
  const world = document.querySelector('.world'), top = document.querySelector('.top'), root = document.documentElement;
  const mocks = [...document.querySelectorAll('.ride__phone')];
  let cur = null, settled = false, from = null, pushed = false, timer = 0;
  history.scrollRestoration = 'manual';

  nav.innerHTML = CASES.map((c) => `<button type="button" data-go="${c.id}">${c.short}</button>`).join('');

  function fill(c) {
    const next = CASES[(CASES.indexOf(c) + 1) % CASES.length];
    cs.innerHTML = `<header class="cs-top">${c.logo || ''}<h1>${c.title[0]}<span class="script">${c.title[1]}</span></h1><p>${c.role}</p></header>${c.body()}
      <footer class="cs-end"><h2>Thanks for reading</h2><button type="button" class="cs-next" data-go="${next.id}"><span>${next.name}</span><i aria-hidden="true">→</i></button>
      <div class="cs-end__links">${c.more || ''}<button type="button" class="cs-link" data-close>Back to the plane</button></div></footer>`;
    cs.querySelectorAll('[data-mock]').forEach((m) => {
      const n = mocks[+m.dataset.mock].firstElementChild.cloneNode(true); n.removeAttribute('aria-hidden'); m.append(n); m.setAttribute('aria-hidden', 'true');
    });
    nav.querySelectorAll('button').forEach((b) => (b.dataset.go === c.id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    sheet.setAttribute('aria-label', `${c.name} case study`);
    scroller.scrollTop = 0;
  }
  const rise = (delay) => { if (!reduce) [...cs.querySelectorAll('.cs-top > *, .cs-row:first-of-type')].forEach((n, i) => n.animate([{ opacity: 0, transform: 'translateY(36px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: delay + i * 70, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' })); };

  function show(id, trigger) {
    const c = CASES.find((x) => x.id === id); if (!c) return;
    if (cur) {   // already open: change the page
      if (cur === c) return;
      cur = c; history.replaceState({ drawer: 1 }, '', `#case-${id}`); fill(c); rise(0); scroller.focus({ preventScroll: true }); return;
    }
    cur = c; from = trigger || null; fill(c); clearTimeout(timer);
    window.lenis?.stop(); root.style.overflow = 'hidden'; root.classList.add('is-reading'); world.inert = true; top.inert = true;
    el.hidden = false; void sheet.offsetHeight; el.classList.add('is-open'); rise(180);
    sound?.follow(.6, 0, 1);
    timer = setTimeout(() => { settled = true; el.classList.add('is-settled'); scroller.focus({ preventScroll: true }); }, reduce ? 0 : 760);
  }
  function hide() {
    if (!cur) return;
    cur = null; settled = false; clearTimeout(timer);
    el.classList.remove('is-settled'); void sheet.offsetHeight; el.classList.remove('is-open'); sheet.style.transform = '';
    root.style.overflow = ''; root.classList.remove('is-reading'); world.inert = false; top.inert = false; window.lenis?.start();
    from?.focus({ preventScroll: true });
    timer = setTimeout(() => { el.hidden = true; cs.replaceChildren(); }, reduce ? 0 : 560);
  }
  const open = (id, trigger) => { if (!cur) { history.pushState({ drawer: 1 }, '', `#case-${id}`); pushed = true; } show(id, trigger); };
  const close = () => { if (!cur) return; if (pushed) { pushed = false; history.back(); } else history.replaceState(null, '', location.pathname); hide(); };
  const fromAddress = () => { const m = location.hash.match(/^#case-(\w+)/); if (m) show(m[1]); else { pushed = false; hide(); } };
  addEventListener('popstate', fromAddress);
  addEventListener('keydown', (e) => {
    if (!cur) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {   // keep the focus in here
      const f = [...sheet.querySelectorAll('button, a[href]')].filter((n) => n.offsetParent), a = document.activeElement;
      if (e.shiftKey && (a === f[0] || a === scroller)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && a === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    }
  });

  el.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-close')) return close();
    if (b.dataset.go) return show(b.dataset.go);
    if (b.role === 'tab' || b.getAttribute('role') === 'tab') {
      const box = b.closest('.cs-tabs');
      box.querySelectorAll('[role=tab]').forEach((t) => t.setAttribute('aria-selected', t === b));
      box.querySelectorAll('[role=tabpanel]').forEach((x) => { const on = x.id === b.getAttribute('aria-controls'); x.hidden = !on; if (on && !reduce) x.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.23, 1, .32, 1)' }); });
    } else if (b.closest('[data-invite]')) { const on = b.classList.toggle('is-on'); b.textContent = on ? 'Invited' : 'Invite'; }
    else if (b.closest('[data-player]')) { const off = b.closest('[data-player]').classList.toggle('is-alone'); b.textContent = off ? 'Show products' : 'Hide products'; b.setAttribute('aria-pressed', !off); }
  });

  // drag the bar down to put it away
  let y0 = null, y = 0, t0 = 0;
  bar.addEventListener('pointerdown', (e) => { if (!settled || e.target.closest('button')) return; y0 = e.clientY; y = 0; t0 = performance.now(); bar.setPointerCapture(e.pointerId); el.classList.add('is-dragged'); el.classList.remove('is-settled'); });
  bar.addEventListener('pointermove', (e) => { if (y0 === null) return; y = Math.max(0, e.clientY - y0); sheet.style.transform = `translateY(${y}px)`; });
  const drop = () => { if (y0 === null) return; y0 = null; el.classList.remove('is-dragged'); void sheet.offsetHeight; if (y > innerHeight * .28 || (y > 30 && y / (performance.now() - t0) > .5)) close(); else { sheet.style.transform = ''; el.classList.add('is-settled'); } };
  bar.addEventListener('pointerup', drop); bar.addEventListener('pointercancel', drop);

  return { open, start: fromAddress, busy: () => !!cur, covers: () => settled && y0 === null };
}
