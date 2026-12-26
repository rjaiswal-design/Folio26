// V12 · My Photos: a window like the ones on that old desktop. To add a picture, put its name and file in PHOTOS.
const A = new URL('../assets/', import.meta.url).href;
const PHOTOS = [
  ['me', `${A}portrait-cutout.png`], ['me, closer', `${A}face.webp`], ['cat', `${A}stickers/cat.webp`],
  ['toucan', `${A}stickers/toucan.webp`], ['fish eyes', `${A}stickers/fish.webp`], ['scream', `${A}stickers/scream.webp`],
];
export function photos(sec, opener) {
  let win = null;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  function make() {
    win = el('section', 'xp'); win.setAttribute('role', 'dialog'); win.setAttribute('aria-label', 'My Photos'); win.tabIndex = -1; win.hidden = true;
    const bar = el('header', 'xp__bar'), name = el('b', '', 'My Photos'), x = el('button', 'xp__x', '✕'), tools = el('div', 'xp__tools'), back = el('button', 'xp__back', '← Back'), count = el('span', '', `${PHOTOS.length} pictures`), body = el('div', 'xp__body'), grid = el('ul', 'xp__grid'), big = el('img', 'xp__big');
    x.setAttribute('aria-label', 'Close'); bar.append(name, x); tools.append(back, count); body.append(grid, big); win.append(bar, tools, body);
    const show = (p) => { grid.hidden = !!p; big.hidden = !p; back.disabled = !p; name.textContent = p ? p[0] : 'My Photos'; if (p) { big.src = p[1]; big.alt = p[0]; } };
    PHOTOS.forEach((p) => { const li = el('li'), b = el('button'), i = el('img'); i.src = p[1]; i.alt = ''; b.append(i, el('span', '', p[0])); b.addEventListener('click', () => { show(p); back.focus({ preventScroll: true }); }); li.append(b); grid.append(li); });
    back.addEventListener('click', () => { show(null); grid.querySelector('button').focus({ preventScroll: true }); }); x.addEventListener('click', () => close(true)); win.show = show;
    win.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(true); } });
    // move it by its title bar
    let d = null, at = [0, 0];
    bar.addEventListener('pointerdown', (e) => { if (e.button || e.target === x) return; const r = win.getBoundingClientRect(); d = { x: e.clientX - at[0], y: e.clientY - at[1], l: at[0] - r.left, r: at[0] + innerWidth - r.right, t: at[1] - r.top, b: at[1] + innerHeight - r.top - 40 }; bar.setPointerCapture(e.pointerId); });
    bar.addEventListener('pointermove', (e) => { if (!d) return; at = [Math.min(d.r, Math.max(d.l, e.clientX - d.x)), Math.min(d.b, Math.max(d.t, e.clientY - d.y))]; win.style.translate = `${at[0]}px ${at[1]}px`; });
    for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { d = null; });
    sec.append(win);
  }
  function close(focus) { if (!win || win.hidden) return; win.hidden = true; opener.setAttribute('aria-expanded', 'false'); if (focus) opener.focus({ preventScroll: true }); }
  opener.setAttribute('aria-expanded', 'false');
  opener.addEventListener('click', () => { if (!win) make(); win.show(null); win.hidden = false; opener.setAttribute('aria-expanded', 'true'); win.focus({ preventScroll: true }); });
  return { close };
}
