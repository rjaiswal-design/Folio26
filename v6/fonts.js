// Compare headline fonts live, on this computer only (the switcher never shows on the published site).
// A font is picked up if it is installed, or once its file is chosen or dropped on its button. Files stay in this browser.
const REST = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const FONTS = [
  { id: 'archivo', name: 'Archivo', from: ['Archivo'] },
  { id: 'berthold', name: 'Berthold', from: ['Akzidenz-Grotesk BE Extended', 'Akzidenz-Grotesk BQ Extended', 'Akzidenz-Grotesk Extended', 'Akzidenz-Grotesk Next Extended', 'Berthold Akzidenz Grotesk Extended', 'Berthold', 'Birthhold'] },
  { id: 'monument', name: 'Monument', from: ['PP Monument Extended', 'Monument Extended', 'MonumentExtended'] },
];
const SAMPLE = 'Wealth tracking puts it all', cx = document.createElement('canvas').getContext('2d');
const measure = (stack) => { cx.font = `600 100px ${stack}`; return cx.measureText(SAMPLE).width; };
const there = (f) => ['monospace', 'serif'].every((b) => measure(`"${f}", ${b}`) !== measure(b));
const db = () => new Promise((ok, no) => { const r = indexedDB.open('v6-fonts', 1); r.onupgradeneeded = () => r.result.createObjectStore('files'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const store = async (mode, act) => { const d = await db(); return new Promise((ok, no) => { const r = act(d.transaction('files', mode).objectStore('files')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };

export async function fontSwitch(bar) {
  if (!['localhost', '127.0.0.1'].includes(location.hostname)) return;
  const root = document.documentElement, box = document.createElement('div'), file = Object.assign(document.createElement('input'), { type: 'file', accept: '.otf,.ttf,.woff,.woff2', hidden: true });
  box.className = 'fontsw'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Headline font');
  box.innerHTML = FONTS.map((f) => `<button type="button" data-font="${f.id}">${f.name}</button>`).join(''); box.append(file); bar.append(box);
  const btn = (f) => box.querySelector(`[data-font="${f.id}"]`); let want = null;

  const load = async (f, data) => { const face = new FontFace(`v6-${f.id}`, data, { weight: '100 900' }); await face.load(); for (const o of [...document.fonts]) if (o.family.replace(/"/g, '') === `v6-${f.id}`) document.fonts.delete(o); document.fonts.add(face); f.family = `v6-${f.id}`; };
  const look = () => FONTS.forEach((f) => { f.family ||= f.from.find(there); const b = btn(f); b.classList.toggle('is-missing', !f.family); b.title = f.family ? '' : `${f.name} isn’t on this Mac yet. Install it, or click to choose the font file`; });
  function use(f) {
    const stack = `"${f.family}", ${REST}`;
    root.style.setProperty('--display', stack);
    // wider fonts are scaled down until a line is as long as in Archivo, so every headline keeps its line breaks
    cx.font = `600 100px ${stack}`; const x = cx.measureText('x').actualBoundingBoxAscent / 100, k = f === FONTS[0] ? 1 : Math.min(1, base() / measure(stack));
    root.style.setProperty('--display-fit', k < 1 ? (x * k).toFixed(4) : 'none');
    FONTS.forEach((o) => btn(o).setAttribute('aria-pressed', o === f)); localStorage.setItem('v6-font', f.id);
  }
  // Archivo's width at full stretch, measured in the page because a canvas ignores the stretch
  const base = () => { const s = Object.assign(document.createElement('span'), { textContent: SAMPLE }); s.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:600 100px Archivo;font-stretch:125%'; document.body.append(s); const w = s.offsetWidth; s.remove(); return w; };
  async function take(f, blob) { try { const data = await blob.arrayBuffer(); await load(f, data); store('readwrite', (s) => s.put(data, f.id)); look(); use(f); } catch { btn(f).title = 'That file didn’t open as a font. Try an .otf, .ttf or .woff2'; btn(f).animate([{ translate: '0' }, { translate: '-4px' }, { translate: '4px' }, { translate: '0' }], 220); } }

  box.addEventListener('click', (e) => { const f = FONTS.find((o) => o.id === e.target.dataset.font); if (!f) return; look(); if (f.family) use(f); else { want = f; file.click(); } });
  file.addEventListener('change', () => { if (file.files[0] && want) take(want, file.files[0]); file.value = ''; });
  box.addEventListener('dragover', (e) => e.preventDefault());
  box.addEventListener('drop', (e) => { e.preventDefault(); const f = FONTS.find((o) => o.id === e.target.dataset?.font); if (f && e.dataTransfer.files[0]) take(f, e.dataTransfer.files[0]); });
  addEventListener('focus', look);   // back from installing one

  for (const f of FONTS.slice(1)) { const data = await store('readonly', (s) => s.get(f.id)).catch(() => null); if (data) await load(f, data).catch(() => {}); }
  await document.fonts.load('600 40px Archivo').catch(() => {}); FONTS[0].family = 'Archivo'; look();
  const last = FONTS.find((f) => f.id === localStorage.getItem('v6-font')); use(last?.family ? last : FONTS[0]);
}
