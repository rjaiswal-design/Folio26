// V12 · My Photos. To add a picture, put its name and file in PHOTOS.
import { xp, el } from './window.js';
const A = new URL('../assets/', import.meta.url).href;
const PHOTOS = [
  ['me', `${A}portrait-cutout.png`], ['me, closer', `${A}face.webp`], ['cat', `${A}stickers/cat.webp`],
  ['toucan', `${A}stickers/toucan.webp`], ['fish eyes', `${A}stickers/fish.webp`], ['scream', `${A}stickers/scream.webp`],
];
export const photos = (sec, opener) => xp(sec, opener, { title: 'My Photos', fill(win, name) {
  const tools = el('div', 'xp__tools'), back = el('button', 'xp__back', '← Back'), body = el('div', 'xp__body'), grid = el('ul', 'xp__grid'), big = el('img', 'xp__big');
  tools.append(back, el('span', '', `${PHOTOS.length} pictures`)); body.append(grid, big); win.append(tools, body);
  const show = (p) => { grid.hidden = !!p; big.hidden = !p; back.disabled = !p; name.textContent = p ? p[0] : 'My Photos'; if (p) { big.src = p[1]; big.alt = p[0]; } };
  PHOTOS.forEach((p) => { const li = el('li'), b = el('button'), i = el('img'); i.src = p[1]; i.alt = ''; b.append(i, el('span', '', p[0])); b.addEventListener('click', () => { show(p); back.focus({ preventScroll: true }); }); li.append(b); grid.append(li); });
  back.addEventListener('click', () => { show(null); grid.querySelector('button').focus({ preventScroll: true }); });
  return () => show(null);
} });
