// V12 · a window like the ones on that old desktop: move it by its title bar, close it with ✕ or Escape. `fill` puts in what's inside, the
// first time it's opened; what it returns (if anything) is run every time it opens.
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
let top = 10;
export function xp(sec, opener, { title, kind = '', grow = false, fill }) {
  let win = null, opened = null, at = [0, 0];
  const place = (x, y) => { at = [x, y]; win.style.translate = `${x}px ${y}px`; }, front = () => { win.style.zIndex = ++top; };
  function make() {
    win = el('section', `xp ${kind}`.trim()); win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', title); win.tabIndex = -1; win.hidden = true; win.setAttribute('data-lenis-prevent', '');
    const bar = el('header', 'xp__bar'), name = el('b', '', title), keys = el('div', 'xp__keys'), x = el('button', 'xp__x', '✕'); x.setAttribute('aria-label', 'Close'); bar.append(name, keys);
    if (grow) {
      const g = el('button', 'xp__max'), full = (on) => { win.classList.toggle('is-full', on); g.setAttribute('aria-label', on ? 'Make smaller' : 'Fill the screen'); place(0, 0); };
      g.addEventListener('click', () => full(!win.classList.contains('is-full'))); bar.addEventListener('dblclick', (e) => { if (!keys.contains(e.target)) full(!win.classList.contains('is-full')); }); keys.append(g); full(false);
    }
    keys.append(x); win.append(bar); opened = fill(win, name);
    x.addEventListener('click', () => close(true)); win.addEventListener('pointerdown', front);
    win.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
    let d = null;
    bar.addEventListener('pointerdown', (e) => { if (e.button || keys.contains(e.target) || win.classList.contains('is-full')) return; const r = win.getBoundingClientRect(); d = { x: e.clientX - at[0], y: e.clientY - at[1], l: at[0] - r.left, r: at[0] + innerWidth - r.right, t: at[1] - r.top, b: at[1] + innerHeight - r.top - 40 }; bar.setPointerCapture(e.pointerId); });
    bar.addEventListener('pointermove', (e) => { if (d) place(Math.min(d.r, Math.max(d.l, e.clientX - d.x)), Math.min(d.b, Math.max(d.t, e.clientY - d.y))); });
    for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { d = null; });
    sec.append(win);
  }
  function close(focus) { if (!win || win.hidden) return; win.hidden = true; opener.setAttribute('aria-expanded', 'false'); if (focus) opener.focus({ preventScroll: true }); }
  opener.setAttribute('aria-expanded', 'false');
  opener.addEventListener('click', () => { if (!win) make(); opened?.(); win.hidden = false; front(); opener.setAttribute('aria-expanded', 'true'); win.focus({ preventScroll: true }); });
  return { close };
}
