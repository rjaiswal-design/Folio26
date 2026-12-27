// V7 · the case study sheet, as in V6 (../v6/ride.js), on its own so the ride can import it.
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/* ───────── opened: the phone you flew in to becomes the top of the case study ───────── */
export function sheetView({ reduce, aside = '.pane, .ride__phone' }) {
  const view = document.querySelector('.view'), sheet = view.querySelector('.view__sheet'), scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.land__slot'), cs = view.querySelector('.cs'), world = document.querySelector('.world'), top = document.querySelector('.top') ?? document.createElement('div');      // (V12 has no menu)
  const words = document.querySelectorAll(aside);   // what steps aside
  const fly = document.createElement('div'); fly.className = 'view__fly'; fly.setAttribute('aria-hidden', 'true'); view.insertBefore(fly, sheet);
  const OUT = 'cubic-bezier(.23, 1, .32, 1)', DUR = 1050;
  let cur = null, busy = false, still = false, played = [];
  const play = (el, kf, o) => { played.push({ el, kf, o }); return el.animate(kf, o); };
  const copy = (w, into) => {
    const c = w.phone.firstElementChild.cloneNode(true);
    c.querySelectorAll('[data-odometer]').forEach((n) => { n.classList.remove('is-rolling'); n.textContent = n.dataset.odometer; });
    into.replaceChildren(c);
  };

  async function open(w, h) {
    if (busy || cur) return;
    busy = true; cur = { w, h }; played = [];
    window.lenis?.stop(); document.documentElement.style.overflow = 'hidden'; world.inert = true; top.inert = true;
    view.hidden = false; view.classList.add('is-flying'); scroller.scrollTop = 0; copy(w, slot);
    if (reduce) { view.classList.remove('is-flying'); fly.style.display = 'none'; busy = false; still = true; scroller.focus({ preventScroll: true }); return; }
    copy(w, fly);
    const r = h.rect(), t = slot.getBoundingClientRect(), s = sheet.getBoundingClientRect();
    Object.assign(fly.style, { display: 'block', left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px` });
    const dx = r.left + r.width / 2 - (t.left + t.width / 2), dy = r.top + r.height / 2 - (t.top + t.height / 2), k = w.ph / t.height, tilt = -2;
    const T = (x, y, sc, ry, rz) => `perspective(1600px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateY(${ry}deg) rotateZ(${rz}deg) scale(${sc.toFixed(4)})`;
    const clip = `inset(${(t.top - s.top + 8).toFixed(1)}px ${(s.right - t.right + 8).toFixed(1)}px ${(s.bottom - t.bottom + 8).toFixed(1)}px ${(t.left - s.left + 8).toFixed(1)}px round ${(t.width * .13).toFixed(1)}px)`;
    h.hide(true); h.start();
    words.forEach((el) => play(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' }));
    play(top, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    // it comes to the middle as you pass through the frame, then settles onto the page
    const cx = innerWidth / 2 - (t.left + t.width / 2), cy = innerHeight * .48 - (t.top + t.height / 2);
    const land = play(fly, [
      { transform: T(dx, dy, k, 0, tilt), easing: 'cubic-bezier(.6, 0, .4, 1)' },
      { transform: T(mix(dx, cx, .85), mix(dy, cy, .85), mix(k, 1, .62), 16, tilt * -.8), offset: .6, easing: 'cubic-bezier(.3, 0, .2, 1)' },
      { transform: T(0, 0, 1, 0, 0) },
    ], { duration: DUR, fill: 'forwards' });
    const grow = play(sheet, [
      { clipPath: clip, opacity: 0 }, { clipPath: clip, opacity: 0, offset: .7 }, { clipPath: clip, opacity: 1, offset: .74, easing: 'cubic-bezier(.3, .7, .3, 1)' },
      { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 },
    ], { duration: DUR + 330, fill: 'both' });
    cs.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: DUR, easing: OUT, fill: 'backwards' });
    await land.finished; fly.style.display = 'none';
    await grow.finished; grow.cancel();
    view.classList.remove('is-flying'); busy = false; still = true; scroller.focus({ preventScroll: true });
  }

  const toTop = () => new Promise((res) => {
    const from = scroller.scrollTop; if (from < 2) return res();
    const dur = Math.min(650, 220 + from * .12), t0 = performance.now();
    const go = (now) => { const p = Math.min(1, (now - t0) / dur); scroller.scrollTop = from * (1 - ease(p)); if (p < 1) requestAnimationFrame(go); else res(); };
    requestAnimationFrame(go);
  });
  async function close() {
    if (busy || !cur) return;
    busy = true; const { w, h } = cur, moved = [fly, sheet, top, ...words];
    if (!reduce && played.length) {
      cs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
      await toTop();
      view.classList.add('is-flying'); still = false;
      moved.forEach((el) => el.getAnimations().forEach((n) => n.cancel()));
      fly.style.display = 'block';
      const end = Math.max(...played.map((p) => p.o.duration));
      h.end();
      await Promise.all(played.map(({ el, kf, o }) => el.animate(kf, { ...o, direction: 'reverse', fill: 'both', delay: end - o.duration }).finished));
    }
    still = false; h.done(); h.hide(false);
    view.hidden = true; fly.style.display = 'none'; view.classList.remove('is-flying');
    [...moved, cs].forEach((el) => el.getAnimations().forEach((n) => n.cancel()));
    document.documentElement.style.overflow = ''; world.inert = false; top.inert = false; window.lenis?.start();
    cur = null; busy = false; w.from?.focus({ preventScroll: true }); w.from = null;
  }
  view.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  view.querySelector('.view__veil').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { open, busy: () => busy || !!cur, covers: () => still };
}
