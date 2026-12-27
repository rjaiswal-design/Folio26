// V12 · the folders on the hill can be picked up and put anywhere on the screen, with a mouse, a finger or the arrow keys.
// A press that doesn't move is still a click. Places are kept as a share of the screen, so they hold when it's resized.
export function desk(list) {
  const items = [...list.children]; let top = 1;
  const put = (li, x, y) => {      // x, y: the middle of its top edge, in px. Always wholly on the screen
    const W = list.clientWidth, H = list.clientHeight, w = li.offsetWidth / 2, h = li.offsetHeight;
    li.style.left = `${Math.min(W - w, Math.max(w, x)) / W * 100}%`; li.style.top = `${Math.min(H - h, Math.max(0, y)) / H * 100}%`;
  };
  for (const li of items) {
    const it = li.firstElementChild; let d = null, moved = false; it.draggable = false;
    it.addEventListener('pointerdown', (e) => { if (e.button) return; d = { id: e.pointerId, x: e.clientX, y: e.clientY, l: li.offsetLeft, t: li.offsetTop, on: false }; moved = false; it.setPointerCapture(e.pointerId); });      // (held from the start, or a quick flick gets away)
    it.addEventListener('pointermove', (e) => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.on) { if (Math.hypot(dx, dy) < 5) return; d.on = moved = true; li.classList.add('is-held'); li.style.zIndex = ++top; }
      put(li, d.l + dx, d.t + dy);
    });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) it.addEventListener(n, () => { d = null; li.classList.remove('is-held'); });
    it.addEventListener('click', (e) => { if (moved && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); } moved = false; }, true);
    it.addEventListener('keydown', (e) => { const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!s) return; e.preventDefault(); e.stopPropagation(); put(li, li.offsetLeft + s[0] * 24, li.offsetTop + s[1] * 24); });
  }
}
