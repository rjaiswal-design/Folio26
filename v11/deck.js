// V11 · the story the scroll plays, in screens of scroll (s):
//
//   0    in the seat by the window. Outside, Saksham goes by on a fried egg (outside.js). The name is on the wall
//   0–1  leaning in, until only the window's rim is left round the edge of the screen (cabin.js); it stays, and the clouds keep going by
//   .95  the loader, which moves on by itself; 2.3 the intro lights up letter by letter
//   3.3  the words dim, and one at a time each company's icon puffs up and lets a card out, onto a pile
//   4.5  the cards flap out into a row, which runs sideways with the scroll (or drag, swipe, arrows)
//   6.5  we go down: through the cloud, over a field, wheels on the grass, slower and slower, and out through the window to
//        somebody at a desk, and "Let's talk"
//
//   The scroll only starts the pile and the row; they then play at their own pace, so stopping never leaves a card
//   halfway. Scrolling back plays them backwards.
import { sheetView } from '../v7/sheet.js';
import { outside, EYE } from './outside.js';
import { cabin } from './cabin.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t), soft = smooth, ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2), span = (t, a, b) => clamp((t - a) / (b - a));
const glide = (t) => t * t * t * (t * (t * 6 - 15) + 10);

const SCREENS = 11.6, at = (s) => s / SCREENS;
const PILE = 3.3, NEXT = .24, FAN = 4.1, DEAL = 4.5, ROW = 5.2, PAN = 1.3, DROP = ROW + PAN;      // when each part starts, and how long the row takes to go by
export const RIDE = { screens: SCREENS, first: at(ROW), intro: at(2.36) };
// how the pile lies, from the top: a turn, and a nudge as a share of a card. BORN: the order on the pile, bottom first.
// NIFT has no icon in the sentence: it's under the first card, and shows when the pile fans
const LIE = [[4, .02, 0], [-6, -.07, .02], [11, .10, .01], [-13, -.13, .03]], BORN = [1, 2, 3, 0], SMALL = .6;

// a value along the scroll: smooth through its points, never past them (Fritsch–Carlson)
const track = (P) => {
  const n = P.length, D = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0])), M = P.map((_, i) => (i === 0 || i === n - 1 ? 0 : D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i])));
  return (x) => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * M[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * M[i + 1]; };
};
// in screen heights: where the hero, "worked with" and the text are, and how much blue lies over the clouds
const WITH = track([[at(.5), .66], [at(1.02), 0], [at(1.5), -.05], [at(2.2), -.80]]);
const TINT = track([[0, 0], [at(.3), 0], [at(1.1), .42], [at(2.2), .74], [at(DEAL), .74], [at(DEAL + 1), .45], [at(DROP), .45], [at(DROP + .45), 0], [1, 0]]);
const TEXT = track([[at(1.39), .80], [at(2.28), 0], [1, 0]]), LIT = [at(2.28), at(3.35)];

const px = (v) => v.toFixed(2);
export function deck({ reduce, fine, sound, next, seek }) {
  const sec = document.querySelector('.ride'), hero = sec.querySelector('.hero'), box = sec.querySelector('.deck'), head = sec.querySelector('.deck__head'), end = sec.querySelector('.foot');
  const blue = sec.querySelector('.story__blue'), text = sec.querySelector('.story'), worked = sec.querySelector('.with--fold'), letters = [];
  const marks = []; let puffy = null;
  {   // each letter on its own, kept together in words; screen readers get the sentence. A company (<b>) also gets
      // its puffy icon in front of it (puffs.js)
    const say = text.textContent, all = document.createElement('span'), span = (cls, t) => { const e = document.createElement('span'); if (cls) e.className = cls; if (t) e.textContent = t; return e; };
    all.setAttribute('aria-hidden', 'true');
    let word = null;
    const put = (t, into) => { for (const ch of t) { const s = span('', ch); into.append(s); letters.push({ s, o: -1 }); } };
    text.childNodes.forEach((n) => {
      if (n.nodeName === 'B') {
        const from = letters.length, puff = document.createElement('canvas'); puff.className = 'story__puff'; word = span('story__word'); word.append(puff);
        n.textContent.split(/( )/).forEach((t) => (t === ' ' ? word.append('\u00a0') : put(t, word))); all.append(word); marks.push({ puff, from, on: -1 }); return;
      }
      n.textContent.split(/( )/).forEach((t) => { if (t === ' ') { all.append(' '); word = null; } else if (t) { if (!word) all.append(word = span('story__word')); put(t, word); } });
    });
    text.replaceChildren(span('sr-only', say), all);
  }
  // the loader: about a second for each name. When it's done, and nobody is scrolling, it moves on by itself, once;
  // it's ready again from the top of the page
  const names = [...worked.querySelectorAll('.with__wheel b')], TURN = 1.05, FULL = TURN * names.length;
  const load = { t: 0, ready: true, idle: 0, far: 0, was: -1 };
  const showNames = (turned, go) => {
    names.forEach((el, i) => { const y = i - turned, d = Math.abs(y); el.style.transform = `translateY(${(y * 100).toFixed(2)}%)`; el.style.opacity = (d < 1 ? 1 - .68 * d : .32 - .12 * (d - 1)).toFixed(3); });
    worked.style.setProperty('--go', go.toFixed(4));
  };
  if (reduce) { showNames(1, .5); names.forEach((el) => { el.style.opacity = 1; }); } else showNames(0, 0);
  function loader(dt, moved, up) {
    const s = P * SCREENS; load.idle = moved ? 0 : load.idle + dt; load.far = Math.max(load.far, s);
    if (s < .1) { load.t = 0; load.ready = true; load.far = 0; }
    if (s > 1.6 || s < load.far - .2) load.ready = false;
    if (up < .3 && up > -.4) load.t = Math.min(FULL + .3, load.t + dt);
    if (load.t !== load.was) { load.was = load.t; let turned = 0; for (let i = 1; i < names.length; i++) turned += 1 - (1 - clamp((load.t - i * TURN) / .6)) ** 4; showNames(turned, smooth(clamp(load.t / FULL))); }
    if (load.ready && load.t >= FULL + .3 && load.idle > .2 && s > .4) { load.ready = false; next?.(); }
  }
  const cards = [...box.querySelectorAll('.card')].map((el, i, all) => ({
    i, late: BORN[i], deep: all.length - 1 - BORN[i], el, turn: el.querySelector('.card__turn'), words: el.querySelector('.card__words'), phone: el.querySelector('.card__phone'),
    hasCase: !!el.dataset.case, ph: 1,
  }));
  // the three icons in the sentence
  import('../v8/puffs.js').then(({ puffs }) => { puffy = puffs(marks.map((m) => m.puff), { one: true }); marks.forEach((m, i) => puffy.draw(i, 0, { x: 0, y: 0 })); }).catch(() => marks.forEach((m) => m.puff.remove()));
  const view = sheetView({ reduce, aside: '.card, .deck__head, .foot' });

  // the middle of each icon, with the text at rest: where the cards come out
  let from = null;
  function sources() {
    const a = sec.getBoundingClientRect(), lift = TEXT(P) * H;
    from = marks.map(({ puff }) => { const r = puff.getBoundingClientRect(); return { x: r.left + r.width / 2 - a.left, y: r.top + r.height / 2 - a.top - lift }; });
  }
  // what plays by itself, in seconds or 0–1: each card leaving its icon, the pile fanning, the row being dealt
  const play = { out: marks.map(() => (reduce ? 1 : 0)), fan: reduce ? 1 : 0, deal: reduce ? 9 : 0 }, FLY = .85, FLAP = .95, GAP = .1, DEALT = FLAP + GAP * 3;
  function advance(dt, s) {
    if (reduce) return;
    if (s < 2.6) { play.out.fill(0); play.fan = play.deal = 0; return; }
    const { out } = play, last = out.length - 1, hurry = s > DEAL || s < PILE ? 2.2 : 1, go = (v, up, time, top = 1) => clamp(v + (up ? dt : -dt) * hurry / time, 0, top);
    const dealt = play.deal > 0;
    out.forEach((v, i) => { const up = s > PILE + i * NEXT; out[i] = go(v, up ? i === 0 || out[i - 1] > .72 || v > 0 : !(play.fan === 0 && (i === last || out[i + 1] < .28)), FLY); });
    play.fan = go(play.fan, out[last] === 1 && (s > FAN || dealt), .5);
    play.deal = go(play.deal, s > DEAL && play.fan > .5, 1, DEALT);
  }

  let tall = false, LIFT = 0, W = 1, H = 1, P = 0, world = null, seat = null;
  const row = { w: 1, h: 1, gap: 1, x: 0, y: 0, run: 0, pan: 0 };
  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; from = null;
    const small = W < 761, pad = small ? 22 : W * .067;
    // the cards take most of the height between the bar + arrows and the words + button (sizes as in style.css)
    const top = small ? 126 : clamp(W * .022, 16, 42) + 76 + clamp(H * .02, 12, 22);
    const foot = small ? 180 : clamp(H * .02, 12, 20) + clamp(W * .02, 19, 36) + clamp(W * .0115, 13.5, 19) * 1.95 + clamp(H * .036, 18, 40) + clamp(W * .0092, 12, 17) * 2.7 + 16;
    const shape = small ? .7 : .8;
    row.h = Math.min((H - top - foot) * (small ? .92 : .86), (small ? W * .8 : W * .34) / shape); row.w = row.h * shape; row.gap = small ? 14 : W * .02;
    const all = cards.length * row.w + (cards.length - 1) * row.gap;
    const more = all + pad * 2 > W; row.x = (more ? pad : (W - all) / 2) + row.w / 2;
    row.run = more ? all + pad * 2 - W : 0;
    row.y = top + (H - top - foot) / 2; if (small) row.y = Math.max(top + row.h / 2, H * .43);
    box.style.setProperty('--cw', `${row.w}px`);      // the words are sized to the card
    for (const c of cards) { c.el.style.width = `${row.w}px`; c.turn.style.height = `${row.h}px`; }
    Object.assign(head.style, { left: `${row.x - row.w / 2}px`, right: `${more ? pad : row.x - row.w / 2}px`, top: `${row.y - row.h / 2}px` });
    world?.resize(W, H); seat?.resize(W, H);
    // the name fits between the window and the edge of the screen; upright screens have it underneath, and the window higher up
    tall = W / H < 1.35; LIFT = tall ? clamp(.79 - (seat?.bezel() ?? 0) * 2.62 / H, .05, .3) : .055; if (seat) hero.style.setProperty('--me', `${px(clamp((W / 2 - seat.bezel() - parseFloat(getComputedStyle(hero.querySelector('.me')).paddingLeft) - 26) / 4.9, 24, H * .13))}px`);
  }

  /* ───────── the row: drag, swipe, sideways wheel, arrows. All of them just move the scroll ───────── */
  const settled = () => play.deal >= (reduce ? 1 : DEALT) && P * SCREENS > ROW - .15 && P * SCREENS < DROP + .15;
  const pOf = (pan) => at(ROW + PAN * clamp(pan)), step = () => (row.w + row.gap) / Math.max(1, row.run);
  const stops = () => { return [...cards.map((c, i) => i * step()).filter((v) => v < .98), 1]; };      // each card at the left edge, then the last ones
  const stop = (pan) => stops().reduce((a, b) => (Math.abs(b - pan) < Math.abs(a - pan) ? b : a));
  const nav = [...head.querySelectorAll('button')];
  nav.forEach((b) => b.addEventListener('click', () => { const all = stops(); seek(pOf(+b.dataset.step > 0 ? all.find((v) => v > row.pan + .02) ?? 1 : all.findLast((v) => v < row.pan - .02) ?? 0)); }));
  let drag = null, dragged = 0;
  box.addEventListener('pointerdown', (e) => { if (e.button || !row.run || !settled() || e.target.closest('button')) return; drag = { id: e.pointerId, x: e.clientX, pan: row.pan, v: 0, lx: e.clientX, lt: performance.now(), on: false }; });
  box.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; box.setPointerCapture(e.pointerId); box.classList.add('is-held'); }
    const now = performance.now(); drag.v = mix(drag.v, (e.clientX - drag.lx) / Math.max(4, now - drag.lt), .5); drag.lx = e.clientX; drag.lt = now;
    seek(pOf(drag.pan - dx / row.run), { immediate: true });
  });
  const letGo = (e) => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; box.classList.remove('is-held'); if (!d.on) return;
    dragged = performance.now(); if (performance.now() - d.lt > 90) d.v = 0;
    seek(pOf(stop(d.pan - (d.lx - d.x) / row.run - d.v * 260 / row.run)), { duration: .7 });
  };
  box.addEventListener('pointerup', letGo); box.addEventListener('pointercancel', letGo);
  box.addEventListener('dragstart', (e) => e.preventDefault());
  box.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !row.run || !settled()) return; e.preventDefault(); e.stopPropagation(); seek(pOf(row.pan + e.deltaX / row.run), { immediate: true }); }, { passive: false });

  /* ───────── a card with a case study opens it ───────── */
  function open(c, from) {
    if (view.busy() || !settled()) return;
    c.from = from; c.ph = c.phone.offsetHeight;
    view.open(c, { rect: () => c.phone.getBoundingClientRect(), start() {}, end() {}, hide: (on) => { c.phone.style.opacity = on ? 0 : ''; }, done: () => { last = 0; } });
  }
  for (const c of cards) {
    if (!c.hasCase) continue;
    const link = c.el.querySelector('[data-read]');
    link.addEventListener('click', (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); if (performance.now() - dragged > 250) open(c, link); });
    c.turn.addEventListener('click', () => { if (performance.now() - dragged > 250) open(c, link); });
  }

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine && !reduce) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });
  let on = false, last = 0, clock = 20, speed = 0, p0 = 0, beat = 0;
  function tick(t) {
    if (!on) return;
    requestAnimationFrame(tick);
    if (view.covers()) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t; if (!reduce) clock += dt;
    ptr.x += (ptr.tx - ptr.x) * .06; ptr.y += (ptr.ty - ptr.y) * .06;
    speed = mix(speed, clamp(Math.abs(P - p0) / dt * 3.2), .06); const moved = Math.abs(P - p0) > 2e-6; p0 = P;
    const s = P * SCREENS; beat ^= 1; advance(dt, s);      // once the cards are out, half the icons are redrawn each frame

    const ty = TEXT(P);
    blue.style.opacity = TINT(P).toFixed(3);
    const wy = WITH(P), shown = wy < .655 && wy > -.79; worked.style.visibility = shown ? 'visible' : 'hidden'; if (shown) worked.style.transform = `translateY(${px(wy * H)}px)`;
    if (!reduce) loader(dt, moved, wy);
    const reading = ty < .79 && play.deal < .5 && s < DROP; text.style.visibility = reading ? 'visible' : 'hidden';
    if (reading) {
      text.style.transform = `translateY(calc(-50% + ${px(ty * H)}px))`;
      const head = clamp((P - LIT[0]) / (LIT[1] - LIT[0])) * (letters.length + 12);
      letters.forEach((l, i) => { const o = +mix(.16, 1, clamp((head - i) / 12)).toFixed(2); if (o !== l.o) l.s.style.opacity = l.o = o; });
      marks.forEach((m, i) => {      // the icon springs up as the light gets to it
        const k = clamp((head - m.from + 2) / 13), on = +(1 + 2.6 * (k - 1) ** 3 + 1.6 * (k - 1) ** 2).toFixed(3);
        if (on !== m.on) { m.on = on; m.puff.style.transform = `scale(${mix(.62, 1, on).toFixed(3)}) rotate(${((1 - on) * -14).toFixed(1)}deg)`; m.puff.style.opacity = mix(.14, 1, clamp(k * 1.8)).toFixed(3); }
        if (s < PILE || i % 2 === beat) puffy?.draw(i, clock, ptr);
      });
    }
    // the words step back while the cards are out; the icons stay bright
    const dim = +(1 - .62 * smooth(clamp(play.out[0] / .6))).toFixed(3); if (dim !== text.dim) { text.dim = dim; text.style.color = `rgba(255, 255, 255, ${dim})`; }
    text.style.opacity = ((1 - smooth(clamp(play.deal / .4))) * (1 - smooth(span(s, DEAL + .8, DROP)))).toFixed(3);      // (gone by the end, however fast you got there)

    // the cards
    const show = s > (reduce ? DEAL : 2.3); box.style.visibility = show ? 'visible' : 'hidden';
    if (show) {
      if (!from) sources();
      row.pan = clamp((s - ROW) / PAN);
      cards.forEach((c, i) => {
        // out of the icon: the whole card, from a point in the middle of it, swelling over it first, then travelling to the pile
        const u = play.out[i] ?? play.out[0], v = clamp((play.deal - c.deep * GAP) / FLAP), under = i > 2 ? LIE[2] : null, f = smooth(play.fan);
        const e = u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2, o = from[i] ?? from[0], out = glide(v), flap = Math.sin(Math.PI * v);
        const lay = (n) => (under ? mix(under[n], LIE[c.deep][n], f) : LIE[c.deep][n]);
        let x = mix(o.x, W / 2 + lay(1) * row.w, e), y = mix(o.y, H * .5 + lay(2) * row.h, e), rz = lay(0) * (.75 + f * .45) * e, ry = 0, rx = 0, k = Math.max(.001, SMALL * (1 - (1 - u) ** 2));
        if (u !== c.u) {
          c.u = u; c.turn.style.opacity = u > 0 && (!under || u === 1) ? 1 : 0;
          // the icon swells as it lets go, then settles
          if (marks[i]) marks[i].puff.style.scale = (1 + (u < .4 ? .3 * Math.sin(Math.PI * u / .4) : -.05 * Math.sin(Math.PI * (u - .4) / .6))).toFixed(3);
        }
        // out: up, over and down into its place in the row, flapping like a page
        x = mix(x, row.x + i * (row.w + row.gap) - row.pan * row.run, out); y = mix(y, row.y, out) - flap * H * .11;
        rz = mix(rz, 0, out) - flap * 9; ry += flap * -68 + Math.sin(v * Math.PI * 2) * 10; rx += Math.sin(v * Math.PI * 2) * 13; k = mix(k, 1, out);
        if (!reduce) { ry += out * (1 - flap) * ptr.x * 3.5; rx += out * (1 - flap) * -ptr.y * 2.5; }
        c.el.style.zIndex = c.late + 1;
        c.el.style.transform = `translate(${px(x - row.w / 2)}px, ${px(y - row.h / 2)}px)`;
        c.turn.style.transform = `perspective(1500px) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${k.toFixed(4)})`;
        const say = reduce ? 1 : smooth(clamp((v - .78) / .22)); c.words.style.opacity = say.toFixed(3); c.words.style.visibility = say > .02 ? 'inherit' : 'hidden';
      });
      if (reduce) box.style.opacity = smooth(clamp((s - DEAL) / .5)).toFixed(3);
      const title = smooth(clamp((play.deal - DEALT + .35) / .35)); head.style.opacity = title.toFixed(3); head.style.visibility = title > .02 ? 'inherit' : 'hidden';
      nav[0].disabled = row.pan < .01; nav[1].disabled = row.pan > .99;
    }
    box.classList.toggle('is-ready', settled());
    sound.follow(.55, speed, 0);
    bar();
    flight(dt, s, !!world && !!seat);
  }
  /* ───────── the plane: the seat, leaning in, the flight, and the landing ───────── */
  const veil = document.createElement('div'); veil.className = 'fog'; sec.append(veil);
  const apps = [...end.querySelectorAll('.ground__apps li')], me = [...hero.querySelectorAll('.me, .with')];
  // each app: across and up from the top of the computer, in metres of the field, how big, and its tilt
  const APPS = [[-1.55, .50, .52, -12], [.35, .78, .60, 8], [1.75, .22, .46, 13]];
  let there = false, up = 0, jolt = 0, wasDown = false, wasRun = 0, lean = 0;
  function flight(dt, s, ready) {
    if (ready) up = Math.min(9, up + dt * (s > .05 ? 3 : 1)); const shade = reduce ? 1 : ease(span(up, .45, 1.75));
    if (up > 1.3 && !hero.classList.contains('is-in')) hero.classList.add('is-in');
    const u = clamp((s - DROP) / (SCREENS - DROP)), rise = smooth(clamp(u / .11)), into = ease(span(s, .02, 1.0)), out = ease(span(u, .80, .955));
    // the names are on the wall either side of the window, so they go by as we lean in
    const rim = seat?.rim() ?? .3, back = mix(mix(1, rim, into), 0, out), k = seat ? seat.scale(back) : 1; hero.style.visibility = into < .6 ? 'visible' : 'hidden';
    for (const el of me) { el.style.scale = into && into < .6 ? k.toFixed(4) : ''; el.style.opacity = into ? (1 - smooth(span(into, .02, .30))).toFixed(3) : ''; }
    hero.classList.toggle('is-off', into > .15);
    // the cards stay up there while we go down
    if (!reduce) { box.style.translate = u ? `0 ${px(-rise * rise * H * 1.25)}px` : ''; if (u > .12) box.style.visibility = 'hidden'; } else if (u > .03) box.style.visibility = 'hidden';
    const fog = smooth(span(u, .05, .13)) * (1 - smooth(span(u, .16, .27))); veil.style.opacity = fog.toFixed(3); veil.style.visibility = fog > .002 ? 'visible' : 'hidden';
    const down = u > .145, L = span(u, .145, .87), air = span(L, 0, .56), height = EYE + 2.3 * (1 - out) + 46 * (1 - air) ** 1.8, run = 900 * (1 - L) ** 2.35, speed = reduce ? 0 : 34 * (1 - span(L, .1, .74)) ** 1.2;
    // the wheels: a thump, then the rumble of rolling, and it settles
    if (down && wasDown && !reduce && air === 1 && L < .7 && !flight.hit) { flight.hit = true; jolt = 1; } if (air < .97) flight.hit = false; jolt *= Math.exp(-dt * 3.2);
    const roll = reduce ? 0 : (air === 1 ? Math.min(1, Math.abs(run - wasRun) / Math.max(dt, .004) / 60 + speed / 34) * (1 - out) : 0), bump = Math.sin(clock * 27) * jolt * .10 + (Math.sin(clock * 41) + Math.sin(clock * 29.3)) * .010 * roll; wasDown = down; wasRun = run;
    let at = null; const calm = reduce ? 0 : 1 - out;
    if (seat) {
      const c = seat.draw({ back, lift: LIFT * (1 - into), shade: shade * (1 + .12 * smooth(span(into, .1, .9))), x: ptr.x * .03 * (1 - into) * calm, y: -ptr.y * .02 * (1 - into) * calm, slide: ptr.x * .03 * calm }), w = clamp((into - .5) * 2) * calm;
      c.style.transform = calm ? `translate(${px((Math.sin(clock * .73) * 3 + ptr.x * -5) * w)}px, ${px((Math.sin(clock * 1.07) * 3 + ptr.y * -4) * w + bump * H * .35)}px) scale(${(1 + .014 * w).toFixed(4)})` : 'none'; const dim = 1 - .34 * w * (1 - span(u, .06, .14)); c.style.filter = w > 0 ? `brightness(${dim.toFixed(2)})${into > .9 && out < .02 ? ' blur(2px)' : ''}` : '';
    }
    lean = seat ? seat.depth(back) : 0;
    if (world) at = world.draw({ dt: reduce ? 0 : dt, lift: LIFT * (1 - into), clock, ptr, near: lean * (down ? .6 : 1), away: reduce ? (s > .8 ? 1 : 0) : span(s, .42, 1.25), sink: 95 * span(u, 0, .16) ** 1.5, landed: down ? soft(span(L, .2, .55)) : -1, height, run, speed, rush: speedy(dt), out, bump });
    document.documentElement.classList.toggle('is-warm', u > .09);
    const now = !!at && u > .925; if (now !== there) { there = now; end.classList.toggle('is-there', there); } end.style.visibility = at && u > .7 ? 'visible' : 'hidden';
    if (at && u > .7) apps.forEach((li, i) => { const [x, y, z, r] = APPS[i], b = clock * (.8 + i * .13) + i * 2; const size = clamp(z * at.k, 44, 92), edge = size * .6 + 14; li.style.setProperty('--size', `${px(size)}px`); const m = Math.min(Math.max(at.k, 58), (W / 2 - 52) / 1.62); li.style.transform = `translate(${px(clamp(at.x + x * m + ptr.x * (5 + i * 4), edge, W - edge))}px, ${px(at.y - y * m - 26 + Math.sin(b) * 5)}px) translate(-50%, -50%) rotate(${(r + Math.sin(b * .8) * 4).toFixed(2)}deg)`; });
  }
  let quick = 0; const speedy = () => { quick = mix(quick, clamp(speed * .5), .08); return quick; };
  // the button, until we start to fall
  function bar() {
    document.documentElement.classList.toggle('is-under', P > at(.58) && P * SCREENS < DROP + .1);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) { on = false; bar(); }
  }, { rootMargin: '30% 0px' }).observe(sec);

  layout(); addEventListener('resize', layout); document.fonts?.ready.then(() => { from = null; });
  // the view first, then the window in front of it; the cover (index.html) lifts when both are there
  const lift = () => { delete document.documentElement.dataset.wait; };
  Promise.all([outside(sec).then(async (o) => { o.resize(W, H); await o.warm(); return o; }), cabin(sec)]).then(([o, c]) => { world = o; seat = c; layout(); last = 0; requestAnimationFrame(() => requestAnimationFrame(lift)); }).catch((e) => { console.warn('V11: no 3D here', e); hero.classList.add('is-in'); lift(); });
  return { progress(p) { P = p; } };
}
