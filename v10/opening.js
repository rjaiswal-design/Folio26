// V10 · how the page opens, two ways, picked with the switch at the top (each click plays it again):
//
//   jump     inside a jump plane (door.js). The door rolls up, the lamp goes green, Saksham hops up to the edge and leaps, and we
//            go after them. The page ends with them landing (fall.js)
//   clouds   as in V9: nothing but the sea of cloud. The hat comes up, then the eyes, a look around, and then all of it, towards us
//
//   Both run on their own clock and end on the same picture, the hero. Scrolling or a click hurries them along.
import { door, DOOR } from './door.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const out = (t) => 1 - (1 - t) ** 3;
const span = (t, a, b) => clamp((t - a) / (b - a));
const BLUE = [[0, 'rgba(44, 100, 176, .45)'], [0.34, 'rgba(40, 97, 176, .86)'], [0.62, 'rgba(37, 94, 174, .84)'], [1, 'rgba(40, 98, 178, .48)']];      // the wash over the sky (.story__blue)
const LAND = { jump: 5.0, clouds: 3.5 }, END = { jump: 5.8, clouds: 4.3 };      // seconds: when the name comes, and when it's over

export function opening({ sec, hero, face, hat, switcher, landed, restart }) {
  const veil = document.createElement('div'); veil.className = 'opening__veil'; sec.append(veil);
  const mist = document.createElement('canvas'); mist.className = 'opening__mist'; mist.setAttribute('aria-hidden', 'true'); sec.append(mist);
  const blue = sec.querySelector('.story__blue'), pen = mist.getContext('2d'), cut = document.createElement('canvas'), knife = cut.getContext('2d');
  const buttons = [...switcher.querySelectorAll('button')];
  let kind = null, t = 0, wait = 0, done = true, named = true, hurry = false, room = null, W = 1, H = 1, box = null, poke = 0;

  // the portrait and the hat turn about the chin (in the hero's own 1920 × 1080)
  face.style.transformOrigin = '273px 792px'; hat.style.transformOrigin = '500px 1058px';
  const pose = (x, y, turn) => { for (const el of [face, hat]) { el.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; el.style.rotate = `${turn.toFixed(3)}deg`; } };
  const hold = (x, y, k) => { hero.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`; hero.style.scale = k.toFixed(4); };
  // the head on the screen when nothing is moving it
  const measure = () => {
    const was = [hero.style.translate, hero.style.scale, face.style.translate, face.style.rotate], tf = hero.style.transform; hero.style.translate = hero.style.scale = face.style.translate = face.style.rotate = ''; hero.style.transform = 'none';
    const f = face.getBoundingClientRect(), a = sec.getBoundingClientRect(); box = { x: f.left + f.width / 2 - a.left, chin: f.bottom - a.top, w: f.width, unit: f.width / 546, tall: f.width / 546 * 880, hx: a.width / 2, hy: hero.offsetHeight / 2 };
    [hero.style.translate, hero.style.scale, face.style.translate, face.style.rotate] = was; hero.style.transform = tf;
  };

  function finish() { done = true; hero.classList.remove('is-opening'); hold(0, 0, 1); hero.style.translate = hero.style.scale = ''; for (const el of [face, hat]) el.style.translate = el.style.rotate = el.style.scale = ''; for (const el of [face, hat]) el.style.filter = ''; hero.classList.remove('is-aboard'); mist.style.visibility = veil.style.visibility = 'hidden'; if (room) room.canvas.style.visibility = 'hidden'; if (!named) { named = true; landed(); } }
  function play(next) {
    kind = next; t = wait = 0; done = named = hurry = false; buttons.forEach((b) => b.setAttribute('aria-pressed', b.value === kind));
    try { localStorage.setItem('v10-opening', kind); } catch { /* private window */ }
    hero.classList.add('is-opening'); hero.classList.remove('is-aboard'); for (const el of [face, hat]) el.style.filter = ''; measure(); veil.style.visibility = 'visible'; veil.style.opacity = 1; veil.dataset.kind = kind; pose(0, 4000, 0); if (room) room.canvas.style.visibility = 'hidden'; mist.style.visibility = 'hidden';
    if (kind === 'jump' && !room) door(sec).then((r) => { room = r; room.resize(W, H); }).catch((e) => { console.warn('V10: no plane', e); finish(); });
  }
  buttons.forEach((b) => b.addEventListener('click', () => { restart(); play(b.value); }));
  sec.addEventListener('click', () => { if (!done && t > .4) hurry = true; });

  const air = { d: 8, lift: 0, on: false };
  // the head on the screen: its middle at x, y, at k times its size in the hero, turned about its middle
  const place = (x, y, k, turn, squash = 0) => {
    const r = turn * Math.PI / 180, mid = box.chin - box.tall * .5, half = 440;
    hold(x - (box.hx + (box.x - box.hx) * k), y - (box.hy + (mid - box.hy) * k), k); pose(-Math.sin(r) * half, half * (Math.cos(r) - 1), turn);
    for (const el of [face, hat]) el.style.scale = squash ? `${(1 + squash * .5).toFixed(3)} ${(1 - squash).toFixed(3)}` : '';
  };
  const TALL = 1.02, sky10 = { nose: 0, bank: 0, rush: 0, blow: 0 };      // how tall they are, in metres; what the sky does
  function byJump(dt, clock, ptr) {
    // us: a slow step closer, then a run at the door, over the edge, and a look down before we level out
    const near = ease(span(t, 0, 3.2)), run = span(t, 3.25, 4.15), go = run * run * (3 - 2 * run), dive = Math.sin(Math.PI * ease(span(t, 3.45, 5.1))), shake = (1 - go) * (.4 + .6 * span(t, .5, 1.3));
    const z = mix(mix(room.seat * 1.06, room.seat, near), -1.5, go ** 1.25);
    room.look({ x: ptr.x * .06 * (1 - go) + Math.sin(clock * 9.1) * .0025 * shake, y: -ptr.y * .04 * (1 - go) + Math.sin(clock * 11.7) * .003 * shake + .16 * Math.sin(Math.PI * span(t, 3.25, 3.85)) - .1 * go - .10 * (1 - go), z, pitch: -.34 * dive, bank: -.10 * dive });
    // them: two hops to the edge, a look back at us, a crouch, and out
    const hop = span(t, 1.75, 2.45), stay = hop >= 1, duck = Math.sin(Math.PI * span(t, 2.72, 3.0)), leap = span(t, 2.94, 4.3), T = leap * 1.36, side = Math.min(2.6, W / H * room.seat / 1.5 * .5 + .7);
    const land = Math.abs(Math.sin(hop * Math.PI * 2)), hx = mix(-side, 0, hop), hz = mix(1.05, .28, hop) - T * 4.6 * room.seat / 4, hy = DOOR.floor + TALL / 2 + .17 * land * (stay ? 0 : 1) + 1.7 * T - 2.7 * T * T, squash = duck * .16 + (stay ? .07 * Math.sin(Math.PI * span(t, 2.45, 2.62)) : 0);
    const p = room.spot(hx, hy - squash * TALL / 2, hz), k = p.k * TALL / box.tall, turn = stay ? -7 * Math.sin(Math.PI * span(t, 2.45, 2.95)) - 360 * ease(span(t, 3.0, 4.75)) : Math.sin(hop * Math.PI * 4) * 9;
    // and once we're all out there, they float up to where the hero has them
    const meet = ease(span(t, 3.5, 5.0)), mid = box.chin - box.tall * .5;
    place(mix(p.x, box.x, meet), mix(H * .80 - Math.max(0, H * .80 - p.y), mid, meet) + Math.sin(clock * 1.8) * 5 * meet * (1 - span(t, 5, 5.8)), Math.exp(mix(Math.log(Math.max(.05, k)), 0, meet)), turn, squash);
    const aboard = hz > -.04; hero.classList.toggle('is-aboard', aboard); const up = ease(span(t, .55, 1.65)), lit = mix(mix(.5, .74, up), 1, span(t, 2.98, 3.3)); for (const el of [face, hat]) el.style.filter = lit < 1 ? `brightness(${lit.toFixed(3)})` : '';
    const out10 = span(t, 3.7, 4.0) * (1 - ease(span(t, 4.5, 5.5))); sky10.nose = dive; sky10.bank = dive * .10; sky10.rush = out10; sky10.blow += dt * out10 * 9;
    room.draw({ up, go: t > 1.7, clock, who: { x: hx, z: Math.max(.1, hz), k: aboard && t > 1.7 ? .55 * (1 - .5 * land * (stay ? 0 : 1)) : 0 }, rush: out10, fell: sky10.blow });
    veil.style.opacity = (1 - span(t, 0, .6)).toFixed(3); air.on = false;
  }
  function byClouds(clock) {
    // up to the eyes, hold, then all the way and towards us
    const a = out(span(t, .45, 1.35)), b = ease(span(t, 1.95, 3.75)), k = mix(.5, 1, b), tall = box.tall * .5, line = H * .77;
    const deep = line + tall * 1.12, peek = line + tall * .36, chin = mix(mix(deep, peek, a), box.chin, b) - Math.sin(Math.PI * b) * H * .07 + Math.sin(clock * 1.9) * 3 * (1 - b);
    hold((box.x - box.hx) * (1 - k), chin - (box.hy + (box.chin - box.hy) * k), k); pose(0, 0, 0);
    air.on = b < .995; air.d = mix(10, 2.6, b); air.lift = mix(1.15, 0, span(b, .12, .8)) + .3 * Math.sin(Math.PI * span(t, .45, 1.5));
    veil.style.opacity = (1 - span(t, 0, .6)).toFixed(3);
  }

  return {
    start() { let was = new URLSearchParams(location.search).get('open'); try { was ??= localStorage.getItem('v10-opening'); } catch { /* same */ } play(was === 'clouds' ? 'clouds' : 'jump'); },
    resize(w, h) { W = w; H = h; room?.resize(W, H); if (!done) measure(); },
    step(dt, clock, ptr, s, sky) {
      switcher.classList.toggle('is-away', s > .25);
      if (done) return;
      if (!sky || (kind === 'jump' && !room)) { wait += dt; if (wait > 6) finish(); return; }      // still loading
      if (s > .01) hurry = true;
      t += dt * (hurry ? 3.5 : 1);
      if (t >= END[kind] || s > .6) { air.on = false; finish(); return; }
      if (kind === 'jump') byJump(dt, clock, ptr); else byClouds(clock);
      if (!named && t >= LAND[kind]) { named = true; hero.classList.remove('is-opening'); landed(); }
    },
    // deck.js draws the sky, and asks here what's in it
    clouds({ U, air: sea, canvas, W, H, dt, ptr }) {
      const inside = !done && kind === 'clouds' && air.on, nose = !done && kind === 'jump' ? sky10.nose : 0; U.mid.value.y = H * (.72 - .52 * nose); if (nose) U.bank.value += sky10.bank; U.head.value.set(0, air.d, inside ? air.lift : 0);
      // the cursor stirs the clouds it's over
      const px = (ptr.x * W / 2) / (H * .8), py = -((ptr.y * .5 + .5) * H - H * .72) / (H * .8) - .08, d = py < -.03 ? 1.2 * -1.7 / py : 0, far = clamp((26 - d) / 10);
      poke += ((kind === 'clouds' && d > 0 ? Math.min(1, Math.hypot(ptr.tx - ptr.x, ptr.ty - ptr.y) * 5) * far * 1.5 : 0) - poke) * (1 - Math.exp(-dt * 3)); U.poke.value.set(px * d / 1.2, d || 8, poke);
      mist.style.visibility = inside ? 'visible' : 'hidden'; if (!inside) return;
      sea.front();
      const w = Math.round(canvas.width), h = Math.round(canvas.height / 1.5), q = w / W; if (mist.width !== w || mist.height !== h) { mist.width = cut.width = w; mist.height = cut.height = h; }
      pen.globalCompositeOperation = 'copy'; pen.drawImage(canvas, 0, 0, w, h, 0, 0, w, h);
      // only over the head: the sky behind already has this cloud in it
      const a = sec.getBoundingClientRect(); knife.clearRect(0, 0, w, h);
      for (const el of [face, hat]) {
        // the photo is cropped to its box (object-fit: cover, from the bottom); drawn a touch large, so no edge shows
        const r = el.getBoundingClientRect(), nw = el.naturalWidth || el.width, nh = el.naturalHeight || el.height, z = Math.max(r.width / nw, r.height / nh), sw = r.width / z, sh = r.height / z; if (!nw) continue;
        for (const [ox, oy] of [[-2, -1], [2, -1], [-1, 2], [1, 2], [0, -2], [0, 0]]) knife.drawImage(el, (nw - sw) / 2, nh - sh, sw, sh, (r.left - a.left) * q + ox, (r.top - a.top) * q + oy, r.width * q, r.height * q);
      }
      pen.globalCompositeOperation = 'destination-in'; pen.drawImage(cut, 0, 0);
      const g = pen.createLinearGradient(0, 0, 0, h); BLUE.forEach(([at, c]) => g.addColorStop(at, c)); pen.globalCompositeOperation = 'source-atop'; pen.globalAlpha = +blue.style.opacity; pen.fillStyle = g; pen.fillRect(0, 0, w, h); pen.globalAlpha = 1;
    },
  };
}
