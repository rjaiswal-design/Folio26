// V5 · the work section: phones carried by balloons that spell the number each project moved.
//
//   the bunch    each rig is a knot, a phone hanging from it, and balloons tied to it. Every balloon is
//                a particle pulled to its own place in the bunch, held by its string, bumping its
//                neighbours. The lettered ones sit in front, in reading order (+ 2 4 3 %).
//   playing      brush them and they sway, throw the phone and the bunch follows, click one and it
//                pops: scraps fly, the string goes limp, the phone sinks a little.
//   bringing     with none left the phone drops. A project with a case study lands on the lawn and
//   it down      opens; the other falls out of the sky and comes back up under fresh balloons.
//
// Balloons and strings are drawn by three.js with an orthographic camera at one unit per pixel (y up),
// so they line up with the page. The simulation runs in page pixels (y down), relative to the section.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const RED = '#e0170c', BLUSH = '#ffc9d6', CREAM = '#fff6ea';

export function balloons({ reduce, fine }) {
  const sec = document.querySelector('.up');
  const view = sheetView({ reduce });
  const pop = popSound(sec.querySelector('.up__sound'));
  let W = 1, H = 1, narrow = false, R = 50, gl = null;

  /* ───────── the rigs ───────── */
  const rigs = [...sec.querySelectorAll('.rig')].map((el, i) => {
    const rig = {
      i, el, phone: el.querySelector('.rig__phone'), metric: el.dataset.metric, hasCase: !!el.dataset.case,
      x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0, yaw: 0,       // the knot, and the phone's swing (rad) and turn
      hx: 0, hy: 0, pw: 1, ph: 1, gap: 1,                   // where it hangs, the phone's size, knot to phone
      state: 'wait', held: null, t: 0, b: [],
    };
    const chars = [...rig.metric];
    chars.forEach((ch, k) => rig.b.push({ rig, ch, k, n: chars.length, color: RED, front: true }));
    [[-.95, 1.3, 1, CREAM], [0, 1.72, 1.06, BLUSH], [.98, 1.26, .98, RED], [-1.75, .72, .86, BLUSH], [1.8, .66, .84, CREAM]]
      .forEach(([sx, sy, sr, color], k) => rig.b.push({ rig, ch: '', back: [sx, sy, sr], k: chars.length + k, color, front: false }));
    rig.b.forEach((b) => Object.assign(b, { x: 0, y: 0, vx: 0, vy: 0, s: 0, vs: 0, up: false, limp: false, ph: Math.random() * 9, wait: 0 }));
    return rig;
  });
  const all = rigs.flatMap((r) => r.b);
  const alive = (rig) => rig.b.filter((b) => b.up);

  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; narrow = innerWidth <= 760;
    const vh = innerHeight;
    for (const g of rigs) {
      g.pw = g.phone.offsetWidth; g.ph = g.phone.offsetHeight; g.gap = g.ph * .13;
      g.hx = narrow ? W * .7 : W * (g.i ? .72 : .28);
      g.hy = (narrow ? g.i * vh * .92 : 0) + vh * .5;       // the phone's top edge
      R = Math.min(g.ph * .158, W * (narrow ? .082 : .0455));
      // the letters, on a shallow arc in reading order; the dot is a small balloon that takes less room
      const wOf = (b) => (b.ch === '.' ? 1.02 : 1.8);
      const fr = g.b.filter((b) => b.front), total = fr.reduce((s, b) => s + wOf(b), 0);
      let run = -total / 2;
      const yBase = -(g.hy - g.gap - (narrow ? g.i * vh * .92 : 0) - vh * .265);   // the letters' line sits at 26.5vh
      for (const b of fr) {
        const w = wOf(b), sx = run + w / 2; run += w;
        b.r = R * (b.ch === '.' ? .6 : 1);
        b.sx = sx * R; b.sy = yBase + (sx * sx * .055 + (b.k % 2 ? .1 : -.1) + (b.ch === '.' ? .55 : 0)) * R;
      }
      for (const b of g.b) if (b.back) { b.r = R * b.back[2]; b.sx = b.back[0] * R; b.sy = yBase - b.back[1] * R * .92; }
      if (narrow) { const over = g.hx + total / 2 * R - (W - 10); g.shift = -Math.max(0, over); } else g.shift = 0;
      for (const b of g.b) { b.sx += g.shift; b.L = Math.hypot(b.sx, b.sy + b.r * 1.2) * 1.03; }
      if (g.state === 'wait') { g.x = g.hx; g.y = g.hy - g.gap + vh * .3; g.b.forEach((b) => { b.x = g.x + b.sx * .3; b.y = g.y + b.sy * .3; }); }
    }
    gl?.resize();
  }

  // blow the bunch up, one balloon after another
  function inflate(g, from = 0) {
    g.state = 'fly';
    [...g.b].sort((a, b) => a.front - b.front).forEach((b, i) => {
      b.limp = false; b.up = false; b.s = 0; b.vs = 0; b.wait = reduce ? 0 : from + i * .085;
      b.x = g.x + b.sx * .15; b.y = g.y - R; b.vx = b.vy = 0; b.pending = true;
    });
  }

  function popOne(b, quiet) {
    if (!b.up) return;
    const g = b.rig;
    b.up = false; b.limp = true; b.s = 0;
    gl?.burst(b);
    pop(b.r / R, quiet);
    navigator.vibrate?.(12);
    // the bang shoves its neighbours, and the phone lurches as it loses lift
    for (const o of all) if (o.up) {
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / (R * 5)) * 420;
      o.vx += dx / d * f; o.vy += dy / d * f;
    }
    g.idle = 0;
    g.vy += 120; g.va += (b.x - g.x) / (R * 4) * .9;
    if (!alive(g).length && !g.b.some((o) => o.pending)) drop(g);
  }
  function popAll(g) {
    if (g.state !== 'fly' || g.busy) return;
    if (reduce) { g.b.forEach((b) => { b.up = b.pending = false; }); drop(g); return; }
    g.busy = true;
    g.b.forEach((b) => { if (b.pending) { b.pending = false; b.up = true; b.s = .6; } });
    const left = alive(g).sort((a, b) => a.x - b.x);
    left.forEach((b, i) => setTimeout(() => popOne(b, i), i * 62));
  }

  function drop(g) {
    g.busy = false; g.held = null; g.phone.classList.remove('is-held');
    if (g.hasCase) {
      g.state = 'down';
      view.open(g, {
        pose: () => ({ x: g.x, y: g.y + g.gap + g.ph / 2, a: g.a }),
        back: () => { g.vx = 0; g.vy = 60; g.va = 0; inflate(g); last = 0; },
      });
    } else { g.state = 'fall'; g.t = 0; if (reduce) { inflate(g); } }
  }

  /* ───────── the simulation ───────── */
  const mouse = { x: -1e4, y: -1e4, vx: 0, vy: 0, t: 0 };
  let gust = 0;
  function step(dt, time) {
    mouse.vx *= Math.exp(-dt * 10); mouse.vy *= Math.exp(-dt * 10);
    for (const g of rigs) {
      if (g.state === 'wait' || g.state === 'down') continue;
      const up = alive(g).length, f = up / g.b.length, ovx = g.vx;
      if (g.state === 'fall') {
        g.t += dt; g.vy += 2600 * dt; g.y += g.vy * dt; g.x += g.vx * dt; g.a += g.va * dt;
        if (g.t > 1.7) {                                       // gone: back up from below with a new bunch
          g.x = g.hx; g.y = Math.min(H + R, g.hy + innerHeight * .75); g.vx = g.vy = g.a = g.va = 0; inflate(g);
        }
      } else {
        // left half-popped for a while, the bunch fills itself back up
        g.idle = g.busy || g.held ? 0 : (g.idle || 0) + dt;
        if (g.idle > 7 && up < g.b.length) {
          g.idle = 0;
          g.b.filter((b) => b.limp).forEach((b, i) => { b.limp = false; b.pending = true; b.wait = i * .16; b.s = b.vs = b.vx = b.vy = 0; });
        }
        const filling = g.b.some((b) => b.pending);
        // fewer balloons, less lift: it hangs lower, and slower to recover
        const tx = g.held ? g.held.x : g.hx + gust * 40 + Math.sin(time * .55 + g.i * 2) * R * .1;
        const ty = g.held ? g.held.y : g.hy - g.gap + (filling ? 0 : (1 - f) * innerHeight * .13) + Math.sin(time * .8 + g.i * 1.7) * R * .13;
        const k = g.held ? 190 : 13, c = g.held ? 20 : 3.4;
        g.vx += ((tx - g.x) * k - g.vx * c) * dt; g.vy += ((ty - g.y) * k - g.vy * c) * dt;
        g.x += g.vx * dt; g.y += g.vy * dt;
        // the phone is a pendulum under the knot: it lags when the knot moves
        const ax = clamp((g.vx - ovx) / dt, -9000, 9000);
        g.va += (-g.a * 26 - g.va * 1.9 + ax / (g.ph * .75)) * dt;
        g.a = clamp(g.a + g.va * dt, -1.25, 1.25);
      }
      g.yaw += (clamp(g.vx * .03 + Math.sin(time * .6 + g.i * 3) * 9, -32, 32) - g.yaw) * (1 - Math.exp(-dt * 5));

      for (const b of g.b) {
        if (b.pending) { b.wait -= dt; if (b.wait <= 0) { b.pending = false; b.up = true; b.s = .12; } else { b.x = g.x; b.y = g.y - 4; continue; } }
        if (b.limp) {                                          // a popped balloon's string: it falls and dangles
          b.vy += 1500 * dt; b.vx *= Math.exp(-dt * 1.6); b.vy *= Math.exp(-dt * 1.6);
        } else {
          b.vs += ((1 - b.s) * 120 - b.vs * 13) * dt; b.s += b.vs * dt;
          const lag = b.front ? 1 : .8;
          const wx = gust * 260 + Math.sin(time * 1.1 + b.ph) * 16, wy = Math.cos(time * .9 + b.ph * 1.3) * 14;
          b.vx += ((g.x + b.sx - b.x) * 34 * lag - b.vx * 3.6 + wx) * dt;
          b.vy += ((g.y + b.sy - b.y) * 34 * lag - b.vy * 3.6 + wy) * dt;
          // the cursor brushing past carries them along
          const dx = b.x - mouse.x, dy = b.y - mouse.y, d = Math.hypot(dx, dy), reach = b.r + 26;
          if (d < reach && !g.held) { const p = (1 - d / reach) * 9 * dt; b.vx += mouse.vx * p; b.vy += mouse.vy * p; }
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
        // the string only stretches so far
        const L = b.limp ? b.L * .8 : b.L * 1.12, ex = b.x - g.x, ey = b.y - g.y, e = Math.hypot(ex, ey) || 1;
        if (e > L) {
          b.x = g.x + ex / e * L; b.y = g.y + ey / e * L;
          const out = (b.vx - g.vx) * ex / e + (b.vy - g.vy) * ey / e;
          if (out > 0) { b.vx -= ex / e * out; b.vy -= ey / e * out; }
        }
      }
    }
    // balloons in the same layer push each other apart (across bunches too)
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
      const a = all[i], b = all[j];
      if (!a.up || !b.up || a.front !== b.front) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, min = (a.r * a.s + b.r * b.s) * .8;
      if (d < min) {
        const p = (min - d) * .25, ux = dx / d, uy = dy / d;
        a.x -= ux * p; a.y -= uy * p; b.x += ux * p; b.y += uy * p;
        const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
        if (rel < 0) { a.vx += ux * rel * .5; a.vy += uy * rel * .5; b.vx -= ux * rel * .5; b.vy -= uy * rel * .5; }
      }
    }
  }
  const pose = () => rigs.forEach((g) => {
    g.phone.style.visibility = g.state === 'down' || g.state === 'wait' ? 'hidden' : '';
    g.phone.style.transformOrigin = `50% ${-g.gap}px`;
    g.phone.style.transform = `translate3d(${(g.x - g.pw / 2).toFixed(2)}px, ${(g.y + g.gap).toFixed(2)}px, 0) rotate(${g.a.toFixed(4)}rad) perspective(1100px) rotateY(${g.yaw.toFixed(2)}deg)`;
  });

  /* ───────── running it ───────── */
  let on = false, last = 0;
  function tick(t) {
    if (!on) return;
    requestAnimationFrame(tick);
    if (view.covers()) { last = 0; return; }                  // the lawn is over it: nothing to draw
    let dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60;
    last = t;
    gust += (clamp((window.lenis?.velocity || 0) / 45, -1, 1) - gust) * .1;
    const n = Math.ceil(dt / (1 / 120));                       // small steps, so the springs stay steady
    if (reduce) { for (let i = 0; i < 40; i++) step(1 / 120, 0); } else for (let i = 0; i < n; i++) step(dt / n, t / 1000);
    pose();
    gl?.render(dt);
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false;
  }).observe(sec);
  // each bunch blows up and lifts its phone in once you've arrived
  const arrive = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    arrive.disconnect();
    rigs.forEach((g, i) => setTimeout(() => { if (g.state === 'wait') inflate(g); }, reduce ? 0 : i * 260));
  }), { threshold: innerWidth <= 760 ? .2 : .5 });

  /* ───────── hands ───────── */
  const at = (e) => { const r = sec.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (x, y, slack = 1) => {
    let best = null;
    for (const b of all) {
      if (!b.up) continue;
      const d = Math.hypot((b.x - x), (b.y - y) / 1.1) / (b.r * slack);
      if (d < 1 && (!best || b.front > best.b.front || (b.front === best.b.front && d < best.d))) best = { b, d };
    }
    return best?.b;
  };
  const onUI = (e) => e.target.closest?.('a, button');
  let drag = null;
  sec.addEventListener('pointermove', (e) => {
    const [x, y] = at(e), now = performance.now(), dt = Math.max(8, now - mouse.t) / 1000;
    if (mouse.t && dt < .12) { mouse.vx = clamp((x - mouse.x) / dt, -2400, 2400); mouse.vy = clamp((y - mouse.y) / dt, -2400, 2400); }
    Object.assign(mouse, { x, y, t: now });
    if (fine && !drag) sec.classList.toggle('is-aim', !onUI(e) && !!hit(x, y));
  });
  sec.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; mouse.t = 0; });
  sec.addEventListener('pointerdown', (e) => {
    if (e.button || onUI(e)) return;
    const [x, y] = at(e), touch = e.pointerType === 'touch';
    const b = !touch && hit(x, y);
    if (b) { e.preventDefault(); popOne(b); sec.classList.toggle('is-aim', !!hit(x, y)); return; }
    const g = rigs.find((r) => r.phone.contains(e.target));
    if (!g || g.state !== 'fly' || touch) return;
    e.preventDefault();
    drag = { g, dx: x - g.x, dy: y - g.y, x, y, moved: false };
    g.phone.setPointerCapture(e.pointerId); g.phone.classList.add('is-held');
  });
  addEventListener('pointermove', (e) => {
    if (!drag) return;
    const [x, y] = at(e);
    if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.moved = true;
    if (drag.moved && drag.g.state === 'fly') drag.g.held = { x: x - drag.dx, y: y - drag.dy };
  });
  const release = (e) => {
    if (!drag) return;
    const { g, moved } = drag; drag = null;
    g.held = null; g.phone.classList.remove('is-held');
    if (e.type === 'pointerup' && !moved) popAll(g);           // a plain click on the phone brings it down
  };
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  // touch: a tap, not a scroll, pops or brings down
  sec.addEventListener('click', (e) => {
    if (e.pointerType !== 'touch' || onUI(e)) return;
    const [x, y] = at(e), b = hit(x, y, 1.15);
    if (b) return popOne(b);
    const g = rigs.find((r) => r.phone.contains(e.target));
    if (g) popAll(g);
  });
  sec.querySelectorAll('[data-read]').forEach((a) => a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;          // new-tab clicks go to the full case study
    e.preventDefault();
    const g = rigs.find((r) => r.el.contains(a));
    g.from = a;
    if (g.state === 'wait') inflate(g);
    popAll(g);
  }));

  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(layout);
  scene({ sec, all, rigs, size: () => [W, H], unit: () => R })
    .then((g) => { gl = g; layout(); })
    .catch((e) => { console.warn('V5: no WebGL, phones only', e); })
    .finally(() => arrive.observe(sec));
}

/* ───────── drawing: three.js ───────── */
async function scene({ sec, all, rigs, size, unit }) {
  const THREE = await import('three');
  const canvas = document.createElement('canvas');
  canvas.className = 'up__3d'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  sec.append(canvas);
  const world = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -2000, 2000);

  // what the rubber reflects: sky above, cloud all around and below (it's high up), and a bright window of light
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#dfeaff'); g.addColorStop(.3, '#a8c3f2'); g.addColorStop(.52, '#e6eefc'); g.addColorStop(.75, '#c9d6ee'); g.addColorStop(1, '#8fa3cc');
    x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    const glow = (cx, cy, r, a) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); };
    for (let i = 0; i < 26; i++) glow((i * 397) % 1024, 170 + (i * 53) % 190, 60 + (i * 29) % 70, .4);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    const pm = new THREE.PMREMGenerator(renderer);
    world.environment = pm.fromEquirectangular(t).texture; world.environmentIntensity = .62;
  }
  const sun = new THREE.DirectionalLight(0xfff4e2, 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.002; sun.shadow.normalBias = 2;
  world.add(sun, sun.target);

  // a balloon, one unit in radius: round on top, drawn down to a neck, with a rolled lip
  const prof = [];
  for (let i = 0; i <= 60; i++) {
    const th = i / 60 * Math.PI;
    const y = -Math.cos(th), q = Math.max(0, -y);
    prof.push(new THREE.Vector2(Math.max(.0001, Math.sin(th) * (1 - .13 * q * q)), y * (y < 0 ? 1.2 : 1.03)));
  }
  prof[0].x = .05;
  const bodyGeo = new THREE.LatheGeometry(prof, 64); bodyGeo.rotateY(Math.PI);        // the seam goes to the back
  const lipGeo = new THREE.LatheGeometry([[.03, -1.16], [.06, -1.21], [.085, -1.27], [.125, -1.33], [.13, -1.355], [.1, -1.36], [.02, -1.31]].map((p) => new THREE.Vector2(...p)), 24);

  // its skin: the colour, with the letter printed on the front
  const skin = (b) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = b.color; x.fillRect(0, 0, 1024, 512);
    if (b.ch && b.ch !== '.') {
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      x.font = `700 ${b.ch === '%' ? 205 : 250}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      const m = x.measureText(b.ch), h = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent;
      x.fillText(b.ch, 512, 246 + h / 2);
    } else if (b.ch === '.') { x.fillStyle = '#fff'; x.beginPath(); x.arc(512, 256, 74, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  for (const b of all) {
    const g = new THREE.Group();
    const mat = new THREE.MeshPhysicalMaterial({ map: skin(b), roughness: .3, clearcoat: 1, clearcoatRoughness: .07, emissive: b.color, emissiveIntensity: b.color === RED ? .22 : .06 });
    const body = new THREE.Mesh(bodyGeo, mat);
    const lip = new THREE.Mesh(lipGeo, new THREE.MeshPhysicalMaterial({ color: b.color, roughness: .4, clearcoat: .6, side: THREE.DoubleSide }));
    body.castShadow = body.receiveShadow = lip.castShadow = true;
    g.add(body, lip); g.visible = false; world.add(g);
    b.mesh = g; b.spin = (Math.random() - .5) * .3; b.z = b.front ? (b.ch === '.' ? 260 : 160 + (b.k % 2) * 40) : -60 - (b.k % 3) * 30;
  }

  // the strings (and each phone's sling): one ribbon mesh, rewritten every frame
  const SEG = 14, LINES = all.length + rigs.length * 2;
  const pos = new Float32Array(LINES * (SEG + 1) * 2 * 3), idx = [];
  for (let l = 0; l < LINES; l++) for (let s = 0; s < SEG; s++) { const o = (l * (SEG + 1) + s) * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const strGeo = new THREE.BufferGeometry();
  strGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); strGeo.setIndex(idx);
  const strings = new THREE.Mesh(strGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, toneMapped: false }));
  strings.frustumCulled = false; world.add(strings);
  // a quadratic curve from a to b by way of c, w px wide (page coordinates in, y flipped)
  const ribbon = (l, ax, ay, cx, cy, bx, by, w, z) => {
    for (let s = 0; s <= SEG; s++) {
      const t = s / SEG, u = 1 - t;
      const x = u * u * ax + 2 * u * t * cx + t * t * bx, y = u * u * ay + 2 * u * t * cy + t * t * by;
      let tx = u * (cx - ax) + t * (bx - cx), ty = u * (cy - ay) + t * (by - cy); const n = Math.hypot(tx, ty) || 1; tx /= n; ty /= n;
      const o = (l * (SEG + 1) + s) * 6, h = w / 2;
      pos[o] = x - ty * h; pos[o + 1] = -(y + tx * h); pos[o + 2] = z; pos[o + 3] = x + ty * h; pos[o + 4] = -(y - tx * h); pos[o + 5] = z;
    }
  };
  const knots = rigs.map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshPhysicalMaterial({ color: RED, roughness: .4, clearcoat: .5 })); world.add(m); return m; });

  // scraps of rubber, and the letter's white with them
  const N = 260, scrap = new THREE.BufferGeometry();
  scrap.setAttribute('position', new THREE.Float32BufferAttribute([-.5, -.4, 0, .6, -.2, .22, .1, .7, -.12, -.6, .3, .2], 3)); scrap.setIndex([0, 1, 2, 0, 2, 3]); scrap.computeVertexNormals();
  const scraps = new THREE.InstancedMesh(scrap, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .4 }), N);
  scraps.frustumCulled = false; world.add(scraps);
  const bits = Array.from({ length: N }, () => ({ life: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  let head = 0;
  for (let i = 0; i < N; i++) { M.makeScale(0, 0, 0); scraps.setMatrixAt(i, M); scraps.setColorAt(i, C.set(RED)); }
  // the flash: a ring that snaps outward
  const rings = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, toneMapped: false })); m.visible = false; m.life = 0; world.add(m); return m; });
  let ringAt = 0;

  return {
    resize() {
      const [W, H] = size();
      renderer.setSize(W, H, false); canvas.style.width = `${W}px`; canvas.style.height = `${H}px`;
      camera.right = W; camera.bottom = -H; camera.updateProjectionMatrix();
      sun.target.position.set(W / 2, -H * .35, 0); sun.position.set(W / 2 - 420, -H * .35 + 620, 760);
      Object.assign(sun.shadow.camera, { left: -W * .6, right: W * .6, top: H * .5, bottom: -H * .5, near: 1, far: 2400 }); sun.shadow.camera.updateProjectionMatrix();
    },
    burst(b) {
      const R = unit();
      for (let i = 0; i < 20; i++) {
        const p = bits[head], a = Math.random() * 6.283, v = (240 + Math.random() * 620) * (b.r / 60 + .35), o = Math.sqrt(Math.random()) * b.r;
        Object.assign(p, { life: 1, x: b.x + Math.cos(a) * o, y: b.y + Math.sin(a) * o, vx: Math.cos(a) * v + b.vx * .4, vy: Math.sin(a) * v - 160 + b.vy * .4, s: R * (.1 + Math.random() * .26), rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6, wx: (Math.random() - .5) * 22, wy: (Math.random() - .5) * 22, wz: (Math.random() - .5) * 14 });
        scraps.setColorAt(head, C.set(b.ch && i % 4 === 0 ? '#ffffff' : b.color)); head = (head + 1) % N;
      }
      scraps.instanceColor.needsUpdate = true;
      const r = rings[ringAt++ % rings.length]; r.life = 1; r.r = b.r; r.position.set(b.x, -b.y, 400); r.visible = true;
    },
    render(dt) {
      const R = unit(), w = Math.max(1.1, R * .026);
      let l = 0;
      for (const b of all) {
        const g = b.rig, gone = g.state === 'wait' || g.state === 'down', m = b.mesh;
        m.visible = b.up && !gone;
        // leaning along its string, a touch of its own turn
        const lean = Math.atan2(b.x - g.x, -(b.y - g.y)) * .42 + clamp(b.vx * .0007, -.35, .35);
        const s = b.r * b.s;
        if (m.visible) {
          const sq = clamp(Math.hypot(b.vx, b.vy) * .00009, 0, .08);
          m.position.set(b.x, -b.y, b.z); m.rotation.set(clamp(b.vy * .0004, -.3, .3), b.spin + clamp(b.vx * .0009, -.5, .5), -lean); m.scale.set(s * (1 - sq), s * (1 + sq), s);
        }
        if (gone || b.pending || !(b.up || b.limp)) { ribbon(l++, 0, 9e3, 0, 9e3, 0, 9e3, 0, 0); continue; }
        // from the lip to the knot, slack when it isn't pulled tight
        const ex = b.up ? b.x - Math.sin(lean) * s * 1.33 : b.x, ey = b.up ? b.y + Math.cos(lean) * s * 1.33 : b.y;
        const slack = b.limp ? .2 : clamp(1 - Math.hypot(ex - g.x, ey - g.y) / b.L, 0, .3);
        const mx = (ex + g.x) / 2 - (b.vx - g.vx) * .03 + (b.k % 2 ? 1 : -1) * slack * R, my = (ey + g.y) / 2 + slack * b.L * .5;
        ribbon(l++, ex, ey, mx, my, g.x, g.y, w, b.front ? 60 : -200);
      }
      rigs.forEach((g, i) => {
        const gone = g.state === 'wait' || g.state === 'down', c = Math.cos(g.a), s = Math.sin(g.a);
        knots[i].visible = !gone; knots[i].position.set(g.x, -g.y, 70); knots[i].scale.setScalar(R * .09);
        for (const side of [-1, 1]) {                            // the sling: knot to the phone's shoulders
          const px = side * g.pw * .34 * Math.cos(g.yaw * Math.PI / 180), py = g.gap + g.ph * .012;
          const x = g.x + px * c - py * s, y = g.y + px * s + py * c;
          if (gone) ribbon(l++, 0, 9e3, 0, 9e3, 0, 9e3, 0, 0); else ribbon(l++, g.x, g.y, (g.x + x) / 2, (g.y + y) / 2, x, y, w * 1.5, 65);
        }
      });
      strGeo.attributes.position.needsUpdate = true;
      bits.forEach((p, i) => {
        if (p.life <= 0) return;
        p.life -= dt / 1.5; const d = Math.exp(-dt * 2.6);
        p.vx *= d; p.vy = p.vy * d + 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rx += p.wx * dt; p.ry += p.wy * dt; p.rz += p.wz * dt;
        const s = p.life <= 0 ? 0 : p.s * Math.min(1, p.life * 3);
        M.compose(V.set(p.x, -p.y, 380), Q.setFromEuler(E.set(p.rx, p.ry, p.rz)), S.set(s, s, s)); scraps.setMatrixAt(i, M);
      });
      scraps.instanceMatrix.needsUpdate = true;
      for (const r of rings) if (r.visible) { r.life -= dt / .15; if (r.life <= 0) { r.visible = false; continue; } r.scale.setScalar(r.r * (1 + (1 - r.life * r.life) * .35)); r.material.opacity = r.life * .6; }
      renderer.render(world, camera);
    },
  };
}

/* ───────── the pop: a snap of noise over a quick falling thump, pitched by size ───────── */
function popSound(btn) {
  let ctx = null, on = true, noise = null;
  try { on = localStorage.getItem('v5-sound') !== 'off'; } catch { /* private window */ }
  const label = () => { btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); };
  label();
  btn.addEventListener('click', () => { on = !on; label(); try { localStorage.setItem('v5-sound', on ? 'on' : 'off'); } catch { /* fine */ } });
  return (size = 1) => {
    if (!on) return;
    try {
      ctx ||= new AudioContext();
      if (ctx.state === 'suspended') ctx.resume();
      if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * .12, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * .014)); }
      const t = ctx.currentTime, k = (.9 + Math.random() * .25) / Math.max(.6, size);
      const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
      n.buffer = noise; n.playbackRate.value = k; nf.type = 'bandpass'; nf.frequency.value = 1700 * k; nf.Q.value = .5; ng.gain.value = .32;
      n.connect(nf).connect(ng).connect(ctx.destination); n.start(t);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(420 * k, t); o.frequency.exponentialRampToValueAtTime(70, t + .09);
      og.gain.setValueAtTime(.22, t); og.gain.exponentialRampToValueAtTime(.001, t + .11);
      o.connect(og).connect(ctx.destination); o.start(t); o.stop(t + .12);
    } catch { /* no audio: the pop is still a pop */ }
  };
}

/* ───────── brought down: the phone lands on the lawn and the case study opens around it ─────────
   A copy of the phone falls from exactly where the real one was let go, while the camera tips from the
   sky down to the grass. It lands on its twin at the top of the sheet, whose paper grows out around
   it. Closing plays the same animations backwards, then hands the phone to a fresh bunch of balloons. */
function sheetView({ reduce }) {
  const view = document.querySelector('.view'), sheet = view.querySelector('.view__sheet'), scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.land__slot'), lawn = view.querySelector('.view__ground--back'), cs = view.querySelector('.cs');
  const world = document.querySelector('.world'), sky = document.querySelector('.sky'), sec = document.querySelector('.up'), top = document.querySelector('.top');
  const fly = document.createElement('div'); fly.className = 'view__fly'; fly.setAttribute('aria-hidden', 'true'); view.insertBefore(fly, sheet);
  const OUT = 'cubic-bezier(.23, 1, .32, 1)', INOUT = 'cubic-bezier(.65, 0, .35, 1)', GRAV = 'cubic-bezier(.45, 0, .9, .55)', DUR = 950;
  let cur = null, busy = false, played = [];
  const play = (el, kf, o) => { played.push({ el, kf, o }); return el.animate(kf, o); };
  const copy = (g, into) => {
    const c = g.phone.firstElementChild.cloneNode(true);
    c.querySelectorAll('[data-odometer]').forEach((n) => { n.classList.remove('is-rolling'); n.textContent = n.dataset.odometer; });
    into.replaceChildren(c);
  };

  async function open(g, h) {
    if (busy || cur) return;
    busy = true; cur = { g, h }; played = [];
    window.lenis?.stop(); document.documentElement.style.overflow = 'hidden';
    view.hidden = false; view.classList.add('is-flying'); scroller.scrollTop = 0; world.inert = true; top.inert = true;
    copy(g, slot);
    if (reduce) { view.classList.remove('is-flying'); fly.style.display = 'none'; busy = false; scroller.focus({ preventScroll: true }); return; }
    copy(g, fly);
    const p = h.pose(), o = sec.getBoundingClientRect(), t = slot.getBoundingClientRect(), s = sheet.getBoundingClientRect();
    // the phone turns about its knot: find its centre on screen
    const arm = g.gap + g.ph / 2, cx = o.left + p.x - Math.sin(p.a) * arm, cy = o.top + g.y + Math.cos(p.a) * arm;
    Object.assign(fly.style, { display: 'block', left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px` });
    const dx = cx - (t.left + t.width / 2), dy = cy - (t.top + t.height / 2), k = g.ph / t.height, a = p.a * 180 / Math.PI, side = dx < 0 ? 1 : -1;
    const T = (x, y, sc, rx, rz) => `perspective(1600px) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotateX(${rx}deg) rotateZ(${rz.toFixed(2)}deg) scale(${sc.toFixed(4)})`;
    const clip = `inset(${(t.top - s.top + 8).toFixed(1)}px ${(s.right - t.right + 8).toFixed(1)}px ${(s.bottom - t.bottom + 8).toFixed(1)}px ${(t.left - s.left + 8).toFixed(1)}px round ${(t.width * .13).toFixed(1)}px)`;
    play(world, [{ translate: '0 0' }, { translate: `0 ${(-innerHeight * .42).toFixed(0)}px` }], { duration: DUR, easing: INOUT, fill: 'forwards' });
    play(sky, [{ translate: '0 0' }, { translate: `0 ${(-innerHeight * .15).toFixed(0)}px` }], { duration: DUR, easing: INOUT, fill: 'forwards' });
    play(lawn, [{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: DUR, easing: 'cubic-bezier(.5, 0, .2, 1)', fill: 'forwards' });
    const fall = play(fly, [
      { transform: T(dx, dy, k, 0, a), easing: GRAV },
      { transform: T(dx * .45, dy + (innerHeight * .16), k + (1 - k) * .5, 34, a + 16 * side), offset: .58, easing: 'cubic-bezier(.2, .7, .3, 1)' },
      { transform: T(0, 0, 1, 0, 0) },
    ], { duration: DUR, fill: 'forwards' });
    const grow = play(sheet, [
      { clipPath: clip, opacity: 0 }, { clipPath: clip, opacity: 0, offset: .7 }, { clipPath: clip, opacity: 1, offset: .74, easing: 'cubic-bezier(.3, .7, .3, 1)' },
      { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 },
    ], { duration: DUR + 320, fill: 'both' });
    cs.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: DUR, easing: OUT, fill: 'backwards' });
    await fall.finished;
    fly.style.display = 'none';
    slot.animate([{ scale: '1.03 .965' }, { scale: '.99 1.012' }, { scale: '1 1' }], { duration: 360, easing: 'ease-out' });
    slot.style.transformOrigin = '50% 100%';
    await grow.finished; grow.cancel();
    view.classList.remove('is-flying'); busy = false; scroller.focus({ preventScroll: true });
  }

  const toTop = () => new Promise((res) => {
    const from = scroller.scrollTop; if (from < 2) return res();
    const dur = Math.min(650, 220 + from * .12), t0 = performance.now();
    const go = (now) => { const p = Math.min(1, (now - t0) / dur), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; scroller.scrollTop = from * (1 - e); if (p < 1) requestAnimationFrame(go); else res(); };
    requestAnimationFrame(go);
  });
  async function close() {
    if (busy || !cur) return;
    busy = true;
    if (!reduce && played.length) {
      cs.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, easing: 'ease-out', fill: 'forwards' });
      await toTop();
      view.classList.add('is-flying');
      [fly, sheet, world, sky, lawn].forEach((el) => el.getAnimations().forEach((n) => n.cancel()));
      fly.style.display = 'block';
      const end = Math.max(...played.map((p) => p.o.duration));
      await Promise.all(played.map(({ el, kf, o }) => el.animate(kf, { ...o, direction: 'reverse', fill: 'both', delay: end - o.duration }).finished));
    }
    const { g, h } = cur;
    h.back();
    g.phone.style.visibility = '';
    view.hidden = true; fly.style.display = 'none'; view.classList.remove('is-flying');
    [fly, sheet, cs, world, sky, lawn].forEach((el) => el.getAnimations().forEach((n) => n.cancel()));
    document.documentElement.style.overflow = ''; world.inert = false; top.inert = false; window.lenis?.start();
    cur = null; busy = false;
    g.from?.focus({ preventScroll: true }); g.from = null;
  }
  view.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
  view.querySelector('.view__veil').addEventListener('click', close);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  return { open, covers: () => !!cur && !busy };
}
