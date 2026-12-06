// V4 · line, on V3's ascent: the work hung on a clothesline in the sky. V2's world read bottom-up: the page opens on the hero and scrolling down lifts the
// camera into the sky. The whole page is one fixed column (.world) moved against the scroll, so
// scrollY 0 shows its bottom (the hero) and the end of the scroll shows its top (the footer).
// Layers with data-depth move at their own speed around that: foreground (+) drops away faster
// than the page, background (−) lags behind it.
import Lenis from 'lenis';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

const world = document.querySelector('.world');
const spacer = document.querySelector('.spacer');
const sky = document.querySelector('.sky');
const hero = document.querySelector('.hero');
const stage = hero.querySelector('.stage');
const face = stage.querySelector('.stage__face');

/* ───────── depths ───────── */
const depth = (sel, d, root = document) => root.querySelectorAll(sel).forEach((el) => { el.dataset.depth = d; });
depth('.hero__sky', -0.55, hero);      // the far sky: barely moves
depth('.stage', 0.35, hero);           // face and name: drop away a little faster than the page
depth('.hero__role', 0.55, hero);
depth('.hero__hills', 1.1, hero);      // the hills: closest, gone first
depth('.band i:nth-child(1)', -0.25);
depth('.band i:nth-child(2)', 0.35);
depth('.band i:nth-child(3)', 1.4);    // the near cloud: sweeps past in front
depth('.work__head', 0.12);
depth('.foot__body', -0.2);
depth('.foot__clouds .c1', 0.25);     // the bank below the footer drops away as you rise above it
depth('.foot__clouds .c2', -0.1);
depth('.foot__clouds .c3', -0.08);
depth('.foot__clouds .c4', -0.2);

let H = 1, vh = innerHeight, layers = [];
function measure() {
  vh = innerHeight;
  // fit the hero composition (as in V2)
  stage.style.setProperty('--s', Math.min(hero.clientWidth / 1920, hero.clientHeight / 1080).toFixed(4));
  H = world.offsetHeight;
  spacer.style.height = `${H}px`;
  // each layer's resting centre within the world (measured without its own shift)
  layers = [...document.querySelectorAll('[data-depth]')].map((el) => {
    el.style.translate = '';
    const r = el.getBoundingClientRect(), w = world.getBoundingClientRect();
    return { el, d: +el.dataset.depth, c: r.top - w.top + r.height / 2, x: el.style.translate };
  });
}

/* ───────── scroll: reversed ───────── */
const lenis = reduce ? null : new Lenis({ lerp: 0.085, syncTouch: false });
if (lenis) window.lenis = lenis;
const yFor = (el) => {   // the scroll that brings an element's top to the top of the screen
  const w = world.getBoundingClientRect(), r = el.getBoundingClientRect();
  return clamp(H - vh - (r.top - w.top), 0, H - vh);
};
document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
  const el = document.querySelector(a.getAttribute('href'));
  if (!el) return;
  e.preventDefault();
  const y = el === hero ? 0 : yFor(el);
  if (lenis) lenis.scrollTo(y, { duration: 1.6 }); else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}));

const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
if (fine && !reduce) addEventListener('pointermove', (e) => {
  ptr.tx = (e.clientX / innerWidth) * 2 - 1; ptr.ty = (e.clientY / innerHeight) * 2 - 1;
});

function frame(t) {
  lenis?.raf(t);
  const y = scrollY;
  const wy = -(H - vh) + y;                       // the world's offset: its bottom at the bottom at y = 0
  world.style.transform = `translate3d(0, ${wy.toFixed(2)}px, 0)`;
  sky.style.setProperty('--alt', clamp(y / Math.max(1, H - vh)).toFixed(4));
  if (!reduce) {
    for (const L of layers) {
      const off = (L.c + wy - vh / 2) * L.d;       // distance from the screen's centre, scaled by depth
      if (Math.abs(L.c + wy - vh / 2) > vh * 2.5) continue;
      L.el.style.translate = `0 ${off.toFixed(2)}px`;
    }
    ptr.x += (ptr.tx - ptr.x) * 0.06; ptr.y += (ptr.ty - ptr.y) * 0.06;
    face.style.transform = `translate3d(${(ptr.x * 18).toFixed(2)}px, ${(ptr.y * 12).toFixed(2)}px, 0)`;
  }
  requestAnimationFrame(frame);
}

measure();
scrollTo(0, 0);
addEventListener('resize', () => { measure(); });
document.fonts?.ready.then(measure);
addEventListener('load', measure);
requestAnimationFrame(frame);

// the load-in (as in V2): the sky settles, the hills rise, the face drops in, then the name and ring
if (!reduce) {
  const ease = 'cubic-bezier(.23, 1, .32, 1)';
  const inn = (el, frames, delay, dur = 1400) => el && el.animate(frames, { duration: dur, delay, easing: ease, fill: 'backwards' });
  inn(hero.querySelector('.hero__sky'), [{ opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1 }], 0, 1800);
  inn(hero.querySelector('.hero__hills'), [{ transform: 'translateY(18%)' }, { transform: 'none' }], 150, 1600);
  inn(face, [{ opacity: 0, scale: .96, marginTop: '-60px' }, { opacity: 1, scale: 1, marginTop: '0px' }], 450, 1300);
  inn(stage.querySelector('.stage__ring'), [{ opacity: 0, transform: 'scale(.92) rotate(-4deg)' }, { opacity: 1, transform: 'none' }], 750, 1400);
  stage.querySelectorAll('.stage__name, .stage__front').forEach((el, i) =>
    inn(el, [{ opacity: 0, filter: 'blur(14px)', transform: 'translateY(30px)' }, { opacity: 1, filter: 'blur(0)', transform: 'none' }], 850 + (i % 2) * 120, 1200));
  inn(stage.querySelector('.stage__hi'), [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], 1100, 900);
  document.querySelectorAll('.top, .hero__role').forEach((el, i) => inn(el, [{ opacity: 0 }, { opacity: 1 }], 1200 + i * 80, 900));
}

/* ───────── work: the cases open as they come down into view ───────── */
if (!reduce) {
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    e.target.querySelector('.case__scene').animate([{ clipPath: 'inset(0 6% 14% 6% round 28px)', opacity: .4 }, { clipPath: 'inset(0 0 0 0 round 0px)', opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(.77, 0, .175, 1)' });
    e.target.querySelector('.case__phone')?.animate([{ transform: 'translateY(40%)' }, { transform: 'none' }], { duration: 1500, delay: 250, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' });
  }), { threshold: 0.2 });
  document.querySelectorAll('.case').forEach((c) => io.observe(c));
}

/* ───────── the mockups (from V1) ───────── */
function odometer(el) {
  const target = el.dataset.odometer;
  const reels = [];
  for (const ch of target) {
    if (/\d/.test(ch)) {
      const reel = document.createElement('span');
      reel.className = 'reel';
      const strip = document.createElement('span');
      // three runs of 0–9: spin-up lands in the third, live ticks move within the second
      strip.innerHTML = '<i>0</i><i>1</i><i>2</i><i>3</i><i>4</i><i>5</i><i>6</i><i>7</i><i>8</i><i>9</i>'.repeat(3);
      reel.append(strip);
      el.append(reel);
      reels.push({ strip, d: +ch });
    } else {
      const s = document.createElement('span');
      s.className = 'ch'; s.textContent = ch;
      el.append(s);
    }
  }
  const set = (r, i) => r.strip.style.setProperty('--i', i);
  reels.forEach((r) => set(r, reduce ? r.d : 0));
  if (reduce) return { start() {}, stop() {}, resume() {}, running: true };

  let value = parseInt(target.replace(/\D/g, ''), 10);
  const n = reels.length;
  const show = (v, base) => {
    const digits = String(v).padStart(n, '0').slice(-n);
    reels.forEach((r, k) => { r.d = +digits[k]; set(r, base + r.d); });
  };
  const tick = () => {
    // a small market move: a few hundred rupees either way
    const next = value + Math.round((Math.random() - 0.45) * 900);
    // re-seat every reel in the middle run without animating, then roll to the new digits
    el.classList.remove('is-rolling');
    reels.forEach((r) => set(r, 10 + r.d));
    void el.offsetWidth;
    el.classList.add('is-rolling');
    reels.forEach((r, k) => { r.strip.style.setProperty('--delay', `${(n - 1 - k) * 40}ms`); r.strip.style.setProperty('--dur', '900ms'); });
    value = next; show(value, 10);
  };
  let timer = 0;
  return {
    start() {
      el.classList.add('is-rolling');
      // the big spin: left to right, each reel a beat later and a little longer
      reels.forEach((r, k) => {
        r.strip.style.setProperty('--delay', `${k * 70}ms`);
        r.strip.style.setProperty('--dur', `${1500 + k * 120}ms`);
        set(r, 20 + r.d);
      });
      timer = setInterval(tick, 3200);
    },
    stop() { clearInterval(timer); timer = 0; },
    resume() { if (!timer) timer = setInterval(tick, 3200); },
    get running() { return !!timer; },
  };
}

document.querySelectorAll('[data-odometer]').forEach((el) => {
  const o = odometer(el);
  let started = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !started) { started = true; setTimeout(() => o.start(), 300); }
    else if (started && !e.isIntersecting) o.stop();
    else if (started && e.isIntersecting && !o.running) o.resume();
  }, { threshold: 0.5 }).observe(el);
});

document.querySelectorAll('.cafe').forEach((cafe) => {
  const list = cafe.querySelector('.cafe__list');
  list.append(...[...list.children].map((n) => n.cloneNode(true)));   // seamless drift loop
  if (reduce) { cafe.classList.add('has-cart'); return; }
  const cart = cafe.querySelector('.cafe__cart span');
  let count = 0, total = 0, timer = 0;
  const add = () => {
    const items = [...list.children].filter((it) => {
      const r = it.getBoundingClientRect(), box = cafe.getBoundingClientRect();
      return r.top > box.top + box.height * 0.2 && r.bottom < box.top + box.height * 0.7;
    });
    const it = items[Math.floor(Math.random() * items.length)];
    if (!it) return;
    it.classList.add('is-added');
    it.querySelector('em').textContent = '1 +';
    setTimeout(() => { it.classList.remove('is-added'); it.querySelector('em').textContent = 'ADD'; }, 1600);
    count = count >= 4 ? 1 : count + 1;
    total = count === 1 ? 0 : total;
    total += parseInt(it.querySelector('span').textContent.replace(/\D/g, ''), 10);
    cart.textContent = `${count} item${count > 1 ? 's' : ''} · ₹${total}`;
    cafe.classList.add('has-cart');
  };
  new IntersectionObserver(([e]) => {
    cafe.querySelector('.cafe__list').style.animationPlayState = e.isIntersecting ? 'running' : 'paused';
    if (e.isIntersecting && !timer) { setTimeout(add, 900); timer = setInterval(add, 2600); }
    else if (!e.isIntersecting && timer) { clearInterval(timer); timer = 0; }
  }, { threshold: 0.4 }).observe(cafe);
});

/* ───────── the clothesline ─────────
   The rope is a sag across the section (a parabola: edges at ROPE_Y, the middle SAG lower). Each
   print hangs from it at its own x. Each swings on two springs: rotateX (the print flaps toward or
   away from you, like paper on a line) and rotateZ (it sways side to side). Scrolling makes wind
   (Lenis velocity) and the cursor brushing a print pushes it. Hovering a print steadies it. */
{
  const line = document.querySelector('.line');
  const rope = line.querySelector('.line__rope');
  const paths = rope.querySelectorAll('path');
  const items = [...line.querySelectorAll('.print')];
  const GRIP = 22;   // how far below the rope the print's top edge sits, in the pegs' jaws
  let W = 1, Y0 = 0, SAG = 0, narrow = false, gust = 0;

  const ropeY = (x, sag = SAG) => Y0 + 4 * sag * (x / W) * (1 - x / W);
  const draw = (sag) => {
    const d = `M-20 ${ropeY(-20, sag).toFixed(1)} Q${(W / 2).toFixed(1)} ${(Y0 + 2 * sag).toFixed(1)} ${(W + 20).toFixed(1)} ${ropeY(W + 20, sag).toFixed(1)}`;
    paths.forEach((p) => p.setAttribute('d', d));
  };
  const swings = items.map((el, i) => ({
    el, sw: el.querySelector('.print__swing'),
    x: 0, z: 0, vx: 0, vz: 0,                       // angles (deg) and their velocities
    rest: [-1.2, 2.4, 1.4][i % 3],                  // each hangs a touch crooked
    side: i % 2 ? -1 : 1, hover: false,
  }));

  let g3 = null;   // the 3D rope and pegs, once loaded (see below)
  function layout() {
    narrow = innerWidth <= 760;
    W = line.clientWidth; Y0 = Math.max(innerHeight * 0.3, 210); SAG = Math.min(innerHeight * 0.07, 70);
    if (narrow) { items.forEach((el) => { el.style.marginTop = ''; }); return; }
    rope.setAttribute('viewBox', `0 0 ${W} ${line.clientHeight}`);
    draw(SAG);
    const lr = line.getBoundingClientRect();
    // with the 3D clips the print's top edge sits in the clip's jaw: the clip hangs with the rope through
    // its head, so the jaw is about 60% of a clip's height below the rope (scales with the clip size)
    const pegH = line.querySelector('.peg')?.getBoundingClientRect().height || 0;
    const grip = g3 && pegH ? pegH * 0.6 : GRIP;
    // each print hangs at the rope's slope between its two clips, so both jaws pinch its top edge
    // evenly: its top edge runs from one clip's jaw to the other's, and it rests at that angle
    items.forEach((el, i) => {
      el.style.marginTop = '0px';
      const r = el.getBoundingClientRect();
      const x1 = r.left - lr.left + r.width * 0.16, x2 = r.left - lr.left + r.width * 0.84;
      const y1 = ropeY(x1) + grip, y2 = ropeY(x2) + grip;
      el.style.marginTop = `${((y1 + y2) / 2).toFixed(1)}px`;
      const sw = swings[i];
      if (sw) { sw.x1 = x1; sw.x2 = x2; sw.grip = grip; sw.pinned = !!(g3 && el.querySelectorAll('.peg').length > 1); }
      if (sw?.pinned) sw.rest = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    });
    g3?.resize();
  }
  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(layout);

  // the cursor brushing a print pushes it the way it moves
  swings.forEach((s) => {
    let px = null, py = null;
    s.el.addEventListener('pointerenter', (e) => { s.hover = true; px = e.clientX; py = e.clientY; });
    s.el.addEventListener('pointerleave', () => { s.hover = false; px = py = null; });
    s.el.addEventListener('pointermove', (e) => {
      if (px !== null) { s.vz += (e.clientX - px) * 2.2; s.vx -= (e.clientY - py) * 1.6; }
      px = e.clientX; py = e.clientY;
    });
  });

  // when the line comes into view the prints arrive with a flap, as if just pegged up
  let on = false, arrived = false, last = 0, lastScroll = scrollY;
  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on && !arrived && !reduce) { arrived = true; swings.forEach((s, i) => { s.x = 38 + i * 6; s.z = s.side * (8 + i * 3); }); }
    if (on) { last = 0; requestAnimationFrame(tick); }
  }, { threshold: 0.05 }).observe(line);

  /* ── the rope and pegs, in real 3D ──
     A transparent WebGL canvas over the line, with an orthographic camera at one unit per pixel, so
     the 3D rope and pegs sit exactly where the page's rope and prints are. The rope is a tube along
     the sag, three strands twisted round one another; each peg is a real clip model (CC0) made outdoor,
     in weathered wood with a rubber pad, lit by a soft studio environment. They tilt a little with their prints. On narrow screens the drawn pegs stay. */
  if (!reduce) (async () => {
    try {
      const THREE = await import('three');
      const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
      const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
      const canvas = document.createElement('canvas');
      canvas.className = 'line__3d';
      canvas.setAttribute('aria-hidden', 'true');
      line.append(canvas);
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.92;
      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environmentIntensity = 0.45;
      const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);
      camera.position.z = 1000;
      scene.add(new THREE.HemisphereLight(0xcfe2ff, 0x55602e, 0.7));
      const sun = new THREE.DirectionalLight(0xfff0d8, 1.7);
      sun.position.set(-0.9, 1, 0.6);
      scene.add(sun);

      // textures drawn on canvases: wood grain, twisted rope strands
      const canvasTex = (w, h, paint) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        paint(c.getContext('2d'), w, h);
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
        return t;
      };
      let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const wood = canvasTex(256, 1024, (g, w, h) => {
        const grd = g.createLinearGradient(0, 0, w, 0);
        grd.addColorStop(0, '#9c6a3a'); grd.addColorStop(.5, '#c99a64'); grd.addColorStop(1, '#a37042');
        g.fillStyle = grd; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
          const x = rnd() * w, a = .05 + rnd() * .16, wob = 2 + rnd() * 6;
          g.strokeStyle = `rgba(${90 + rnd() * 30 | 0}, ${50 + rnd() * 20 | 0}, 20, ${a * 1.5})`; g.lineWidth = .6 + rnd() * 2.2;
          g.beginPath(); for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y / (60 + rnd() * 40) + i) * wob, y); g.stroke();
        }
        g.fillStyle = 'rgba(120, 70, 30, .35)'; g.beginPath(); g.ellipse(w * .62, h * .7, 7, 22, 0, 0, Math.PI * 2); g.fill();
      });
      // cotton fibre: fine streaks along the strand, slightly uneven in tone
      const fibre = canvasTex(128, 64, (g, w, h) => {
        g.fillStyle = '#e2d3b4'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 260; i++) {
          const y = rnd() * h, light = rnd() < .5;
          g.strokeStyle = light ? `rgba(255, 250, 238, ${.25 + rnd() * .35})` : `rgba(120, 98, 66, ${.18 + rnd() * .3})`;
          g.lineWidth = .5 + rnd() * 1.2;
          g.beginPath(); g.moveTo(rnd() * w - 20, y); g.lineTo(rnd() * w + 20, y + (rnd() - .5) * 3); g.stroke();
        }
      });
      const woodMat = new THREE.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: .8, roughness: .62, metalness: 0, side: THREE.DoubleSide });

      // the clip: the trouser clip from "hanger" by maxim25 (Blend Swap, CC0), mirrored and smoothed
      // from its Blender cage (v4/models), made into an outdoor peg: weathered wood with the grain
      // running lengthways, a dark rubber pad at the jaw. Unit height, head up.
      const load = async (url) => {
        const d = await fetch(url).then((r) => r.json());
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(d.p, 3));
        g.setIndex(d.i);
        g.computeVertexNormals();
        // planar UVs from the front, so the grain runs along the clip's length
        const pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
        for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) * 1.6 + 0.5; uv[i * 2 + 1] = pos.getY(i) + 0.5; }
        g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        return g;
      };
      const [bodyGeo, padGeo] = await Promise.all([load('models/clip-body.json'), load('models/clip-pad.json')]);
      // the jaw pad in wood too, a shade darker so it reads as its own part
      const padWood = woodMat.clone(); padWood.color = new THREE.Color(0xc9a27a);
      // a steel coil spring round the neck, under the knob: one continuous oval helix
      const steel = new THREE.MeshStandardMaterial({ color: 0xc4cad0, metalness: 1, roughness: .26 });
      const springGeo = (() => {
        const pts = [], turns = 3.5, n = 140;
        for (let i = 0; i <= n; i++) {
          const t = i / n, a = t * turns * Math.PI * 2;
          pts.push(new THREE.Vector3(Math.cos(a) * 0.168, 0.05 + t * 0.1, Math.sin(a) * 0.118));
        }
        return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.014, 8, false);
      })();
      const makePeg = () => {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(bodyGeo, woodMat), new THREE.Mesh(padGeo, padWood), new THREE.Mesh(springGeo, steel));
        g.rotation.y = 0.32;                                                              // turned a touch, so it has depth
        scene.add(g);
        return g;
      };

      // pair each page peg with a 3D one; they read their place from the page
      const domPegs = [...line.querySelectorAll('.print .peg')].map((el) => ({ el, swing: swings.find((s) => s.el.contains(el)), g: makePeg(), kick: 0, vk: 0 }));
      let LW = 1, LH = 1;
      const place = () => {
        const lr = line.getBoundingClientRect();
        for (const p of domPegs) {
          const r = p.el.getBoundingClientRect();
          p.cx = r.left - lr.left + r.width / 2; p.cy = r.top - lr.top + r.height / 2; p.h = r.height;
          p.g.scale.setScalar(p.h);
          p.g.position.set(p.cx, -p.cy, 20);                                             // at the rope's depth: the rope runs through the clip, between its halves
        }
      };
      const resize = () => {
        LW = line.clientWidth; LH = line.clientHeight;
        renderer.setSize(LW, LH, false);
        canvas.style.width = `${LW}px`; canvas.style.height = `${LH}px`;
        camera.left = 0; camera.right = LW; camera.top = 0; camera.bottom = -LH; camera.updateProjectionMatrix();
        place();
        line.classList.toggle('has-3d', !narrow);
      };
      // the rope: three strands, each its own tube winding round the line (a real three-ply lay), so
      // the light falls into proper grooves between them; fine fibres run along each strand
      let lastSag = -1, strands = [];
      const strandMat = new THREE.MeshStandardMaterial({ map: fibre, bumpMap: fibre, bumpScale: 1.4, color: 0xffffff, roughness: .95, metalness: 0 });
      const buildRope = (sag) => {
        if (Math.abs(sag - lastSag) < 0.3 && strands.length) return;
        lastSag = sag;
        const R = Math.max(5, Math.min(8.5, LW * 0.0058));                              // rope radius, px
        const x0 = -40, x1 = LW + 40, len = x1 - x0;
        const lay = R * 5.2;                                                              // length of one full twist
        const N = Math.ceil(len / lay * 18);
        const T = new THREE.Vector3(), Bn = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
        for (let k = 0; k < 3; k++) {
          const pts = [];
          for (let i = 0; i <= N; i++) {
            const t = i / N, x = x0 + len * t, y = -ropeY(x, sag);
            const dy = -(ropeY(x + 1, sag) - ropeY(x - 1, sag)) / 2;
            T.set(1, dy, 0).normalize(); Bn.crossVectors(T, Z).normalize();
            const th = (len * t / lay) * Math.PI * 2 + k * (Math.PI * 2 / 3);
            pts.push(new THREE.Vector3(x, y, 20).addScaledVector(Z, Math.cos(th) * R * 0.48).addScaledVector(Bn, Math.sin(th) * R * 0.48));
          }
          const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, R * 0.56, 8, false);
          if (strands[k]) { strands[k].geometry.dispose(); strands[k].geometry = geo; }
          else { strands[k] = new THREE.Mesh(geo, strandMat); scene.add(strands[k]); }
        }
        fibre.repeat.set(len / 9, 1);
      };
      // the pegs flick open when a print comes off the line, and again when it's put back
      addEventListener('line:flick', (e) => { domPegs.forEach((p, i) => { if (e.detail.contains(p.el)) p.vk += (i % 2 ? 1 : -1) * 9; }); });

      g3 = {
        resize,
        render(sag, dt) {
          if (narrow) return;
          buildRope(sag);
          for (const p of domPegs) {
            // seat the clip so the rope runs through the gap in its head, between the front and back lobes
            p.g.position.y = -ropeY(p.cx, sag) - 0.34 * p.h;
            p.vk += (-p.kick * 260 - p.vk * 16) * dt; p.kick += p.vk * dt;               // the flick, a quick damped spring
            const z = -(p.swing ? p.swing.z : 0) * Math.PI / 180;                         // tilt with its print
            p.g.rotation.z = z + p.kick * Math.PI / 180;
            p.g.rotation.x = (p.swing ? -p.swing.x : 0) * 0.15 * Math.PI / 180;
          }
          renderer.render(scene, camera);
        },
      };
      resize();
      layout();                                                                         // re-hang the prints into the clips' jaws
      addEventListener('resize', () => { place(); });
    } catch (e) { /* no WebGL: the drawn rope and pegs stay */ }
  })();

  function tick(t) {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
    last = t;
    // wind from the scroll: Lenis velocity when it's running, otherwise the change in scrollY
    const v = window.lenis ? window.lenis.velocity : (scrollY - lastScroll) / Math.max(dt, 1e-3) / 60;
    lastScroll = scrollY;
    gust += (clamp(v / 40, -1, 1) - gust) * 0.12;
    const sagNow = SAG * (1 + Math.abs(gust) * 0.25);           // the rope bellies a little in the wind
    if (!narrow) { draw(sagNow); g3?.render(sagNow, dt); }
    for (const s of swings) {
      if (reduce) { s.sw.style.transform = `rotate(${s.rest}deg)`; continue; }
      const k = s.hover ? 90 : 34, c = s.hover ? 14 : 2.6;     // spring and damping (per second)
      const windX = gust * 26 * (1 + 0.3 * s.side), windZ = gust * 7 * s.side;
      s.vx += ((windX - s.x) * k - s.vx * c) * dt;
      s.vz += ((s.rest + windZ - s.z) * k - s.vz * c) * dt;
      s.x = clamp(s.x + s.vx * dt, -55, 55);
      s.z = clamp(s.z + s.vz * dt, -24, 24);
      let dy = 0, lift = s.hover ? ' translateZ(40px)' : '';
      if (s.pinned && !narrow) {
        // held by two clips on the rope, a print can't twist or lift: it only flaps toward and away from
        // you about its top edge, and rides up and down with the rope; its angle stays the rope's slope
        // between the clips, so both jaws keep pinching its edge
        const a1 = ropeY(s.x1, sagNow), a2 = ropeY(s.x2, sagNow);
        const rest = Math.atan2(a2 - a1, s.x2 - s.x1) * 180 / Math.PI;
        s.z = clamp(s.z, rest - 0.6, rest + 0.6); s.rest = rest;
        dy = (a1 + a2) / 2 - (ropeY(s.x1) + ropeY(s.x2)) / 2;
        lift = '';
      }
      s.sw.style.transform = `translateY(${dy.toFixed(1)}px) perspective(1400px) rotateX(${(-s.x).toFixed(2)}deg) rotateZ(${s.z.toFixed(2)}deg)${lift}`;
    }
    if (on) requestAnimationFrame(tick);
  }
}

/* ───────── a print, opened ─────────
   Click a print and it comes off the line onto the lawn, in four beats:
   1. release: the pegs flick open and the print lifts a touch as they let go
   2. fall: a copy of the print drops with gravity (accelerating), tipping back as it falls and
      growing as it nears the camera; transforms only, so nothing re-lays out mid-flight
   3. camera: at the same time the camera tips down: the sky and the line drift up out of frame
      and the lawn swings up from the horizon until it faces you, filling the screen
   4. land and unfold: it lands with a squash and a shadow, then opens out sideways into the full
      sheet (a clip on the real sheet) as the copy fades, and the case study fades in
   Closing runs the same beats backwards. */
{
  const view = document.querySelector('.view');
  const sheet = view.querySelector('.view__sheet');
  const scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.view__print');
  const veil = view.querySelector('.view__veil');
  const lawn = view.querySelector('.view__ground--back');
  const close = view.querySelector('.view__close');
  const cs = view.querySelector('.cs');
  const worldEl = document.querySelector('.world'), skyEl = document.querySelector('.sky');
  const fly = document.createElement('div');
  fly.className = 'view__fly print__paper';
  fly.setAttribute('aria-hidden', 'true');
  view.insertBefore(fly, sheet);
  let open = null, busy = false, land = null;

  const OUT = 'cubic-bezier(.23, 1, .32, 1)', INOUT = 'cubic-bezier(.65, 0, .35, 1)', GRAV = 'cubic-bezier(.55, 0, .85, .45)';
  const P = 'perspective(1600px)';
  const T = (x, y, s, rx, rz) => `${P} translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateX(${rx}deg) rotateZ(${rz}deg) scale(${s.toFixed(4)})`;
  const copyPrint = (print, into) => {
    into.replaceChildren(...[...print.querySelector('.print__paper').children].map((n) => n.cloneNode(true)));
    // the net-worth reels don't survive copying mid-roll: the copy shows the settled figure
    into.querySelectorAll('[data-odometer]').forEach((n) => { n.classList.remove('is-rolling'); n.textContent = n.dataset.odometer; });
  };
  const swingZ = (print) => parseFloat((print.querySelector('.print__swing').style.transform.match(/rotateZ\(([-\d.]+)deg/) || [0, 0])[1]);
  const pegs = (print, dir) => (dispatchEvent(new CustomEvent('line:flick', { detail: print })), print.querySelectorAll('.peg')).forEach((p, i) => p.animate(
    [{ rotate: '0deg' }, { rotate: `${(i ? 1 : -1) * 9 * dir}deg` }, { rotate: '0deg' }],
    { duration: 520, easing: 'cubic-bezier(.3, 1.6, .5, 1)' }));

  // The fall. The sheet carries an exact copy of the print at its top, scaled to the size the
  // falling print lands at, so the two are pixel-identical: the print drops (lifting as the pegs let
  // go, then tipping back as it falls) and lands flat exactly on its copy, while in the last stretch
  // of the fall the sheet's paper grows out around it to full size. No hand-over to see.
  const DUR = 900, OPEN = 0.72;   // OPEN: when the paper starts to grow out around the print
  function path(print) {
    const paper = print.querySelector('.print__paper'), pr = print.getBoundingClientRect();
    const W = paper.offsetWidth, H = paper.offsetHeight, rz = swingZ(print);
    const sr = sheet.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(scroller).paddingLeft) || 12;
    const s = Math.min((sr.width - 2 * pad) / W, (sr.height - 2 * pad) / H) * 0.96;
    slot.style.setProperty('--pw', `${W}px`); slot.style.setProperty('--ph', `${H}px`); slot.style.setProperty('--ps', s.toFixed(5));
    const tr = slot.firstElementChild.getBoundingClientRect();   // where the copy sits on the sheet
    const dx = tr.left + tr.width / 2 - (pr.left + W / 2), dy = tr.top + tr.height / 2 - (pr.top + H / 2);
    const m = 1 + (s - 1) * 0.45, mx = dx * 0.5, my = dy * 0.55 + innerHeight * 0.05;
    const clip = `inset(${(tr.top - sr.top).toFixed(1)}px ${(sr.right - tr.right).toFixed(1)}px ${(sr.bottom - tr.bottom).toFixed(1)}px ${(tr.left - sr.left).toFixed(1)}px)`;
    return { pr, W, H, rz, s, dx, dy, m, mx, my, clip };
  }
  const copySlot = (print) => {
    const c = print.querySelector('.print__paper').cloneNode(true);
    c.querySelectorAll('[data-odometer]').forEach((n) => { n.classList.remove('is-rolling'); n.textContent = n.dataset.odometer; });
    slot.replaceChildren(c);
  };

  // The opening is a set of animations (the print's fall, the paper growing, the camera tipping
  // down). Each is recorded as it's played, so closing can play the very same motion backwards, on
  // the same timing: the print rises off the lawn the way it fell, the paper shrinks back into it.
  let played = [];
  const play = (el, keyframes, options) => { played.push({ el, keyframes, options }); return el.animate(keyframes, options); };
  const cameraSpecs = () => {
    const lift = `0 ${(-innerHeight * 0.42).toFixed(0)}px`;
    return [
      [worldEl, [{ translate: '0 0' }, { translate: lift }], { duration: DUR, easing: INOUT, fill: 'forwards' }],
      [skyEl, [{ translate: '0 0' }, { translate: `0 ${(-innerHeight * 0.15).toFixed(0)}px` }], { duration: DUR, easing: INOUT, fill: 'forwards' }],
      [lawn, [{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: DUR, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' }],
    ];
  };

  async function openPrint(print) {
    if (busy || open) return;
    busy = true; open = print; played = [];
    window.lenis?.stop();
    document.documentElement.style.overflow = 'hidden';
    copySlot(print);
    copyPrint(print, fly);
    scroller.scrollTop = 0;
    view.hidden = false;
    view.classList.add('is-flying');
    const k = path(print);
    Object.assign(fly.style, { left: `${k.pr.left}px`, top: `${k.pr.top}px`, width: `${k.W}px`, height: `${k.H}px`, display: 'block', opacity: '' });
    print.querySelector('.print__swing').style.visibility = 'hidden';   // the pegs stay on the line

    if (reduce) {
      fly.style.display = 'none'; view.classList.remove('is-flying');
      view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); busy = false; scroller.focus(); return;
    }
    pegs(print, 1);
    cameraSpecs().forEach(([el, kf, o]) => play(el, kf, o));
    const fall = play(fly, [
      { transform: T(0, 0, 1, 0, k.rz), easing: OUT },
      { transform: T(0, -14, 1.01, -5, k.rz - 2), offset: .16, easing: GRAV },
      { transform: T(k.mx, k.my, k.m, 42, 3), offset: .55, easing: 'cubic-bezier(.2, .7, .3, 1)' },
      { transform: T(k.dx, k.dy, k.s, 0, 0) },
    ], { duration: DUR, fill: 'forwards' });
    play(fly, [{ boxShadow: '0 30px 50px -20px rgba(12, 30, 70, .5)' }, { boxShadow: '0 4px 10px rgba(20, 40, 10, .45)' }], { duration: DUR, easing: GRAV, fill: 'forwards' });
    // the paper grows out around the print as it comes down onto it
    const grow = play(sheet, [
      { clipPath: k.clip, opacity: 0 }, { clipPath: k.clip, opacity: 0, offset: OPEN - .001 },
      { clipPath: k.clip, opacity: 1, offset: OPEN, easing: 'cubic-bezier(.3, .7, .3, 1)' },
      { clipPath: 'inset(0px 0px 0px 0px)', opacity: 1 },
    ], { duration: DUR + 260 });
    cs.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: DUR, easing: OUT, fill: 'backwards' });
    await fall.finished;
    fly.style.display = 'none';                                  // its copy on the sheet takes over, identical
    sheet.animate([{ scale: '1.006 .988' }, { scale: '.999 1.003' }, { scale: '1 1' }], { duration: 300, easing: 'ease-out' });
    await grow.finished;
    view.classList.remove('is-flying');
    busy = false;
    scroller.focus({ preventScroll: true });
  }

  // glide the sheet back up to the photo (rather than jump), so what goes back is the print
  const toTop = () => new Promise((res) => {
    const from = scroller.scrollTop;
    if (from < 2) return res();
    const dur = Math.min(650, 220 + from * 0.12), t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      scroller.scrollTop = from * (1 - e);
      if (p < 1) requestAnimationFrame(step); else res();
    };
    requestAnimationFrame(step);
  });

  async function closePrint() {
    if (busy || !open) return;
    busy = true;
    const print = open;
    const finish = () => {
      view.hidden = true;
      [fly, sheet, cs, worldEl, skyEl, lawn].forEach((el) => el.getAnimations().forEach((an) => an.cancel()));
      fly.style.display = 'none';
      print.querySelector('.print__swing').style.visibility = '';
      document.documentElement.style.overflow = '';
      window.lenis?.start();
      view.classList.remove('is-flying');
      open = null; busy = false;
      print.focus?.({ preventScroll: true });
    };
    if (reduce || !played.length) { finish(); return; }
    // the case fades as the sheet glides back up to the photo
    cs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
    await toTop();
    view.classList.add('is-flying');
    // the opening, played backwards on its own timing: each animation runs in reverse, offset so
    // they keep the same relationship to one another as on the way in
    [fly, sheet, worldEl, skyEl, lawn].forEach((el) => el.getAnimations().forEach((an) => an.cancel()));
    fly.style.display = 'block';
    const end = Math.max(...played.map((p) => (p.options.delay || 0) + p.options.duration));
    const runs = played.map(({ el, keyframes, options }) => el.animate(keyframes, {
      ...options, direction: 'reverse', fill: 'both',
      delay: end - ((options.delay || 0) + options.duration),
    }));
    await Promise.all(runs.map((r) => r.finished));
    pegs(print, 1);                                              // the pegs catch it
    finish();
  }

  document.querySelectorAll('a.print').forEach((print) => print.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // new-tab clicks still go to the old case study
    e.preventDefault();
    openPrint(print);
  }));
  view.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closePrint));
  veil.addEventListener('click', closePrint);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') closePrint(); });
}
