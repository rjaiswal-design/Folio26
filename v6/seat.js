// V6 · the work section: a piece of aeroplane cabin with a window for each project.
//
//   the shades   closed, each is printed with the number the project moved. Drag one up (it has weight, and
//                keeps going if you flick it), or click it. Light comes in and the product is outside.
//   the view     one sky behind both windows: a raymarched sea of cloud, the phones cruising over it, and a
//                small plane that passes one window and then the other. Scrolling banks the horizon.
//   the depth    the camera follows the cursor, but its frustum is skewed so the cabin wall stays exactly
//                where the page puts it: only what's in front of or behind the wall appears to move.
//   opening      the camera flies out through the glass, and the phone it finds there becomes the top of the
//                case study. Closing is the same flight backwards.
//
// Units are page pixels. In the cabin scene the wall's face is z = 0, x and y are measured from the
// section's centre (y up), and the eye sits D in front.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const D = 1500, SHADE_Z = -80, FAR = -560;         // the eye, the shade, how far out the phones fly

export function seat({ reduce, fine }) {
  const sec = document.querySelector('.seat'), tow = sec.querySelector('.seat__tow');
  const phones = [...sec.querySelectorAll('.seat__phone')];
  const sound = cabinSound(sec.querySelector('.seat__sound'));
  const view = sheetView({ reduce });
  let W = 1, H = 1, narrow = false, gl = null;

  const wins = [...sec.querySelectorAll('.pane')].map((el, i) => {
    const hit = document.createElement('div'); hit.className = 'pane__hit'; el.prepend(hit);
    return {
      i, el, hit, phone: phones[i], cap: el.querySelector('.pane__cap'), btn: el.querySelector('[data-shade]'), hasCase: !!el.dataset.case, data: el.dataset,
      p: 0, v: 0, goal: null, held: false, notch: 0,     // the shade: 0 down, 1 up; where it's heading, if anywhere
      x: 0, y: 0, a: 1, b: 1, r: 1, touched: false,
    };
  });

  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; narrow = innerWidth <= 760;
    const vh = innerHeight, gh = parseFloat(getComputedStyle(phones[0]).height) / .58;
    for (const w of wins) {
      w.x = narrow ? W / 2 : W * (w.i ? .705 : .295);
      w.y = narrow ? vh * (w.i ? 1.31 : .45) : vh * .45;
      w.b = gh / 2; w.a = gh * .36; w.r = w.a * .86;
      const k = D / (D - SHADE_Z), gw = (w.a - gh * .04) * 2 * k, gg = (w.b - gh * .04) * 2 * k;
      Object.assign(w.hit.style, { left: `${w.x - gw / 2}px`, top: `${w.y - gg / 2}px`, width: `${gw}px`, height: `${gg}px` });
      w.travel = gg * .93;
      w.cap.style.left = `${w.x - w.cap.offsetWidth / 2}px`;
      w.pw = w.phone.offsetWidth; w.ph = w.phone.offsetHeight;
    }
    gl?.resize();
  }

  /* ───────── the shades ───────── */
  const say = (w) => {
    const up = (w.goal ?? w.p) > .5;
    w.btn.textContent = up ? 'Close shade ↓' : 'Open shade ↑'; w.btn.setAttribute('aria-expanded', up);
    w.hit.classList.toggle('is-clear', w.p > .6 && w.hasCase);
  };
  const go = (w, to) => { w.goal = to; if (reduce) { w.p = to; w.goal = null; w.v = 0; } say(w); };
  const toggle = (w) => { w.touched = true; go(w, (w.goal ?? w.p) > .5 ? 0 : 1); };
  let chimed = false;
  function shade(w, dt) {
    if (w.held) return;
    if (w.goal !== null) {
      w.v += ((w.goal - w.p) * 62 - w.v * 11.5) * dt; w.p += w.v * dt;
      if (Math.abs(w.goal - w.p) < .0006 && Math.abs(w.v) < .004) { w.p = w.goal; w.v = 0; w.goal = null; }
    } else if (w.v) { w.v *= Math.exp(-dt * 7); w.p += w.v * dt; if (Math.abs(w.v) < .01) w.v = 0; }
    // the stops at either end
    if (w.p > 1) { if (w.v > .9) sound.thud(); w.p = 1; w.v *= -.22; } else if (w.p < 0) { if (w.v < -.9) sound.thud(); w.p = 0; w.v *= -.22; }
  }
  const ratchet = (w) => {
    const n = Math.floor(w.p * 15);
    if (n !== w.notch) { w.notch = n; if (w.touched) { sound.tick(Math.abs(w.v)); if (w.held) navigator.vibrate?.(4); } say(w); }
    if (!chimed && wins.every((o) => o.p > .9) && wins.some((o) => o.touched)) { chimed = true; sound.chime(); }
  };

  const onGlass = (w) => w.p > .6;
  for (const w of wins) {
    let y0 = 0, p0 = 0, moved = false, lt = 0;
    w.hit.addEventListener('pointerdown', (e) => {
      if (e.button || e.pointerType === 'touch') return;
      e.preventDefault(); w.hit.setPointerCapture(e.pointerId); w.hit.classList.add('is-held');
      y0 = e.clientY; p0 = w.p; moved = false; lt = performance.now(); w.held = true; w.goal = null; w.v = 0; w.touched = true;
    });
    w.hit.addEventListener('pointermove', (e) => {
      if (!w.held) return;
      if (Math.abs(e.clientY - y0) > 5) moved = true;
      if (!moved) return;
      const now = performance.now(), dt = Math.max(4, now - lt) / 1000, np = clamp(p0 - (e.clientY - y0) / w.travel);
      w.v = mix(w.v, clamp((np - w.p) / dt, -7, 7), .5); w.p = np; lt = now;
    });
    const up = (e) => {
      if (!w.held) return;
      w.held = false; w.hit.classList.remove('is-held');
      if (e.type === 'pointercancel') { say(w); return; }
      if (!moved) { w.v = 0; if (onGlass(w) && w.hasCase) open(w); else toggle(w); return; }
      if (performance.now() - lt > 90) w.v = 0;
      // flicked, it runs to the end; let go gently, it stays (unless it's nearly there anyway)
      if (w.v > 1.1 || (w.p > .8 && w.v > -1.1)) go(w, 1); else if (w.v < -1.1 || w.p < .08) go(w, 0); else { w.v = 0; say(w); }
    };
    w.hit.addEventListener('pointerup', up); w.hit.addEventListener('pointercancel', up);
    w.hit.addEventListener('click', (e) => { if (e.pointerType === 'touch') { if (onGlass(w) && w.hasCase) open(w); else toggle(w); } });
    w.btn.addEventListener('click', () => toggle(w));
    w.el.querySelector('[data-read]')?.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;      // new-tab clicks go to the full case study
      e.preventDefault(); w.from = e.currentTarget; open(w);
    });
  }

  /* ───────── out through the window ───────── */
  const cam = { t: 0, from: 0, to: 0, at: 0, dur: 1, w: null };
  const fly = (w, to, dur, delay = 0) => { cam.w = w; cam.from = cam.t; cam.to = to; cam.at = performance.now() + delay; cam.dur = dur; };
  function open(w) {
    if (view.busy() || cam.t) return;
    w.touched = true;
    const wait = w.p < .85 && !reduce ? 420 : 0;
    go(w, 1);
    // the sky you fly into has to fill the screen: square the section up with it on the way
    const r = sec.getBoundingClientRect(), y = clamp(w.y - innerHeight * .45, 0, Math.max(0, H - innerHeight));
    if (Math.abs(r.top + y) > 1) window.lenis?.scrollTo(scrollY - (r.top + y), { duration: .4, force: true, lock: true });
    setTimeout(() => view.open(w, {
      rect: () => w.phone.getBoundingClientRect(),
      start: () => fly(w, 1, 900), end: () => fly(w, 0, 900, 330),
      hide: (on) => { w.phone.style.visibility = on ? 'hidden' : ''; },
      done: () => { cam.t = 0; cam.w = null; last = 0; },
    }), Math.max(wait, Math.abs(r.top + y) > 1 ? 430 : 0));
  }

  /* ───────── running it ───────── */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine && !reduce) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });
  let on = false, last = 0, clock = 20, bank = 0, towAt = 3;
  function tick(t) {
    if (!on) return;
    requestAnimationFrame(tick);
    if (view.covers()) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t;
    if (!reduce) clock += dt;
    for (const w of wins) { const n = 4; for (let i = 0; i < n; i++) shade(w, dt / n); ratchet(w); }
    if (cam.w && cam.at <= performance.now()) cam.t = mix(cam.from, cam.to, ease(clamp((performance.now() - cam.at) / cam.dur)));
    ptr.x += (ptr.tx - ptr.x) * .07; ptr.y += (ptr.ty - ptr.y) * .07;
    bank += (clamp((window.lenis?.velocity || 0) / 50, -1, 1) * .11 - bank) * .06;
    const ox = ptr.x * 150 * (1 - cam.t), oy = -ptr.y * 90 * (1 - cam.t);

    // the phones hang in the air beyond the glass, sliding against the frame as the eye moves
    const k = D / (D - FAR);
    for (const w of wins) {
      const bx = Math.sin(clock * .5 + w.i * 2.1) * w.a * .05, by = Math.sin(clock * .72 + w.i * 1.3) * w.b * .03;
      const x = w.x + ox * (1 - k) + bx, y = w.y - oy * (1 - k) + by - w.b * .04 + (1 - w.p) * w.b * .1;
      const rot = (w.i ? 3.5 : -3.5) + Math.sin(clock * .43 + w.i) * 1.6 + bank * 40;
      w.phone.style.transform = `translate3d(${(x - w.pw / 2).toFixed(2)}px, ${(y - w.ph / 2).toFixed(2)}px, 0) perspective(900px) rotateY(${(Math.sin(clock * .37 + w.i * 2) * 7 + ptr.x * 7).toFixed(2)}deg) rotate(${rot.toFixed(2)}deg)`;
    }
    // the little plane: across both windows, then a rest
    if (!narrow && !reduce) {
      towAt += dt / 17; const q = towAt % 1.5, x = mix(-W * .3, W * 1.02, q);
      tow.style.opacity = q < 1 ? 1 : 0;
      tow.style.transform = `translate3d(${(x + ox * .4).toFixed(1)}px, ${(Math.sin(clock * 1.4) * 5 - oy * .4).toFixed(1)}px, 0) rotate(${(Math.sin(clock * 1.1) * 1.5 - 2).toFixed(2)}deg)`;
    }
    gl?.render({ dt, clock, ox, oy, bank, cam });
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false;
  }).observe(sec);
  // settled in: the first shade goes up by itself, and the second lets in a crack of light
  const arrive = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    arrive.disconnect();
    setTimeout(() => { if (!wins[0].touched) go(wins[0], 1); }, 350);
    setTimeout(() => { if (!wins[1].touched) go(wins[1], .13); }, 900);
  }), { threshold: innerWidth <= 760 ? .3 : .7 });

  layout();
  addEventListener('resize', layout);
  document.fonts?.ready.then(layout);
  scene({ sec, wins, size: () => [W, H], isNarrow: () => narrow })
    .then((g) => { gl = g; layout(); })
    .catch((e) => { console.warn('V6: no WebGL', e); sec.classList.add('no-3d'); wins.forEach((w) => { w.touched = true; go(w, 1); }); })
    .finally(() => arrive.observe(sec));
}

/* ───────── drawing ───────── */
async function scene({ sec, wins, size, isNarrow }) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const make = (cls, o) => {
    const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); sec.append(c);
    return new THREE.WebGLRenderer({ canvas: c, alpha: true, ...o });
  };

  /* the view outside: flying over a sea of cloud, marched through a layer of noise. It's soft, so half
     resolution is plenty, and only the pixels behind the glass are worked out (all of them once you're out) */
  const out = make('seat__out', { antialias: false });
  const NS = 256, nd = new Uint8Array(NS * NS * 4), rnd = new Uint8Array(NS * NS).map(() => Math.random() * 256);
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const o = (y * NS + x) * 4; nd[o] = rnd[y * NS + x]; nd[o + 1] = rnd[((y - 239 + NS) % NS) * NS + (x - 37 + NS) % NS]; nd[o + 3] = 255; }
  const nt = new THREE.DataTexture(nd, NS, NS); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = nt.minFilter = THREE.LinearFilter; nt.needsUpdate = true;
  const U = { N: { value: nt }, res: { value: new THREE.Vector2() }, T: { value: 0 }, look: { value: new THREE.Vector2() }, bank: { value: 0 }, all: { value: 0 }, w0: { value: new THREE.Vector4() }, w1: { value: new THREE.Vector4() }, unit: { value: 1 }, mid: { value: new THREE.Vector2() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, transparent: true,
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 uv0;
      uniform sampler2D N; uniform vec2 res, look, mid; uniform float T, bank, all, unit; uniform vec4 w0, w1;
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); vec2 u = i.xy + vec2(37.,239.)*i.z + f.xy; vec2 g = texture2D(N, (u+.5)/256.).yx; return mix(g.x, g.y, f.z); }
      float cloud(vec3 p, int oct){
        vec3 q = p*vec3(.8,1.05,.8); q.x += T*.5; float f = .5*n3(q); q = q*2.02 + vec3(0.,T*.03,0.); f += .25*n3(q); q *= 2.03; f += .125*n3(q);
        if (oct > 3) { q *= 2.01; f += .0625*n3(q); q *= 2.02; f += .031*n3(q); }
        float big = n3(vec3(p.x*.13 + T*.081, 3.7, p.z*.13));
        return clamp((-1.02 - p.y + 2.5*f + (big-.5)*1.7)*1.7, 0., 1.);
      }
      void main(){
        vec2 px = vec2(uv0.x, 1.-uv0.y)*res;
        vec2 d0 = abs(px-w0.xy)-w0.zw, d1 = abs(px-w1.xy)-w1.zw;
        if (all < .5 && max(d0.x,d0.y) > 0. && max(d1.x,d1.y) > 0.) { gl_FragColor = vec4(0.); return; }
        vec2 p = (px-mid)/unit; p.y = -p.y;
        float c = cos(bank), s = sin(bank); p = mat2(c,-s,s,c)*p;
        vec3 ro = vec3(look.x*.3, 2.3 + look.y*.15, 0.), rd = normalize(vec3(p.x, p.y - .08, 1.2));
        vec3 sun = normalize(vec3(.72, .34, .45));
        float h = rd.y, sd = clamp(dot(rd, sun), 0., 1.);
        vec3 hz = vec3(.70,.83,.98);
        vec3 col = mix(hz, vec3(.30,.53,.93), smoothstep(-.02,.13,h)); col = mix(col, vec3(.07,.22,.68), smoothstep(.06,.42,h));
        col += vec3(1.,.86,.62)*(.22*pow(sd,7.) + .4*pow(sd,60.));
        if (h < -.004) {
          float t = (1.5-ro.y)/h, end = min((-1.2-ro.y)/h, 46.); float a = 0.; vec3 acc = vec3(0.);
          t += .12*texture2D(N, (px+vec2(T*60.,0.))/256.).x*(1.+t*.1);
          for (int i = 0; i < 64; i++) {
            if (t > end || a > .985) break;
            vec3 q = ro + rd*t; float den = cloud(q, t < 14. ? 5 : 3);
            if (den > .01) {
              float dif = clamp((den - cloud(q + sun*.38, 3))/.6, 0., 1.);
              float up = smoothstep(-1.1, 1.1, q.y); vec3 lin = mix(vec3(.40,.53,.82), vec3(.80,.88,1.), up) + vec3(.62,.47,.27)*dif;
              vec3 k = mix(vec3(1.04), vec3(.86,.89,.95), den)*lin; k = mix(k, hz, 1.-exp(-.0011*t*t));
              float al = den*.5*(1.-smoothstep(36.,46.,t)*.6); acc += k*al*(1.-a); a += al*(1.-a);
            }
            t += max(.075, .034*t);
          }
          col = mix(col, hz, .55*smoothstep(-.10,0.,h)); col = col*(1.-a) + acc;
        }
        gl_FragColor = vec4(pow(clamp(col,0.,1.), vec3(1.04)), 1.);
      }`,
  }));
  sky.frustumCulled = false;
  const skyScene = new THREE.Scene(), flat = new THREE.Camera(); skyScene.add(sky);

  /* the cabin */
  const cab = make('seat__cabin', { antialias: true });
  cab.toneMapping = THREE.NeutralToneMapping; cab.localClippingEnabled = true;
  cab.shadowMap.enabled = true; cab.shadowMap.type = THREE.PCFSoftShadowMap;
  const world = new THREE.Scene(), eye = new THREE.PerspectiveCamera();
  eye.matrixAutoUpdate = true;
  {   // soft white cabin light all round, a little brighter overhead
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#e6e6ea'); g.addColorStop(1, '#a9a29c'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#fff'; x.fillRect(60, 34, 150, 26); x.fillRect(300, 34, 150, 26);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    world.environment = new THREE.PMREMGenerator(cab).fromEquirectangular(t).texture;
  }
  const key = new THREE.DirectionalLight(0xfff6ea, 1.5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0015; key.shadow.normalBias = 1.5;
  world.add(key, key.target);

  // moulded plastic: a very fine pebble
  const grain = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = 118 + Math.random() * 20; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 256, 1 / 256); return t; })();
  const wallMat = new THREE.MeshStandardMaterial({ color: '#f5f0e7', roughness: .62, bumpMap: grain, bumpScale: .5 });
  const trimMat = new THREE.MeshPhysicalMaterial({ color: '#f4f0e9', roughness: .42, clearcoat: .25, clearcoatRoughness: .5, side: THREE.DoubleSide });
  const sealMat = new THREE.MeshStandardMaterial({ color: '#8d9096', roughness: .7, side: THREE.DoubleSide });

  // the outline of a window: a rounded rectangle, pulled in by o
  const outline = (w, o, n = 26) => {
    const a = w.a - o, b = w.b - o, r = Math.max(2, w.r - o), pts = [];
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; pts.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]); } });
    return pts;
  };
  // a moulding: that outline swept through a profile of [inset, depth]
  const loft = (w, profile) => {
    const pos = [], idx = []; let n = 0;
    profile.forEach(([o, z]) => { const p = outline(w, o); n = p.length; p.forEach(([x, y]) => pos.push(x, y, z)); });
    for (let k = 0; k < profile.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; idx.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const bend = (pts, n = 7) => new THREE.CatmullRomCurve3(pts.map(([o, z]) => new THREE.Vector3(o, z, 0)), false, 'centripetal').getPoints(pts.length * n).map((v) => [v.x, v.y]);

  // what's printed on a shade
  const print = (w) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1480; const x = c.getContext('2d'), F = '"Helvetica Neue", Helvetica, Arial, sans-serif';
    x.fillStyle = '#f0ebe2'; x.fillRect(0, 0, 1024, 1480);
    for (let y = 0; y < 1480; y += 37) { const g = x.createLinearGradient(0, y, 0, y + 37); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.12, 'rgba(255,255,255,0)'); g.addColorStop(.86, 'rgba(90,70,50,0)'); g.addColorStop(1, 'rgba(90,70,50,.2)'); x.fillStyle = g; x.fillRect(0, y, 1024, 37); }
    x.textAlign = 'center'; x.fillStyle = '#e0261a';
    try { x.letterSpacing = '-14px'; } catch { /* older browsers */ }
    let s = 300; do { s -= 6; x.font = `500 ${s}px ${F}`; } while (x.measureText(w.data.metric).width > 740);
    x.fillText(w.data.metric, 506, 700);
    try { x.letterSpacing = '-2px'; } catch { /* same */ }
    x.fillStyle = '#4d4743'; x.font = `500 50px ${F}`; x.fillText(w.data.label, 512, 790);
    x.strokeStyle = '#4d4743'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(512, 1200); x.lineTo(512, 1110); x.moveTo(478, 1144); x.lineTo(512, 1110); x.lineTo(546, 1144); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  // the pane: a faint reflection, and the breather hole with its frost
  const paneTex = (() => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 720; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 512, 620); [[0, .20], [.2, .12], [.23, .02], [.42, .0], [.45, .09], [.54, .07], [.57, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 512, 720);
    for (let i = 0; i < 620; i++) { const a = Math.random() * 6.28, r = 5 + Math.random() ** 2 * 44; x.strokeStyle = `rgba(255,255,255,${.5 * (1 - r / 52)})`; x.lineWidth = .8; x.beginPath(); x.moveTo(256 + Math.cos(a) * r, 628 + Math.sin(a) * r); x.lineTo(256 + Math.cos(a) * r + (Math.random() - .5) * 9, 628 + Math.sin(a) * r + (Math.random() - .5) * 9); x.stroke(); }
    x.fillStyle = 'rgba(40,60,100,.75)'; x.beginPath(); x.arc(256, 628, 3.4, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(226,238,255,.75)'); g.addColorStop(.5, 'rgba(226,238,255,.22)'); g.addColorStop(1, 'rgba(226,238,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c); })();
  wins.forEach((w) => { w.tex = print(w); });

  let built = null;
  const build = () => {
    const [W, H] = size(), vh = innerHeight;
    if (built) { world.remove(built); built.traverse((o) => o.geometry?.dispose()); }
    built = new THREE.Group(); world.add(built);
    const u = wins[0].b / 240;                                 // one unit of detail, for the window's size
    // the wall: one moulded panel, its corners as round as the windows'
    const mx = W * (isNarrow() ? .025 : .018), my = vh * .025, x = W / 2 - mx, y = H / 2 - my, r = Math.min(W * .07, 110), S = new THREE.Shape();
    S.moveTo(-x + r, -y); S.lineTo(x - r, -y); S.quadraticCurveTo(x, -y, x, -y + r); S.lineTo(x, y - r); S.quadraticCurveTo(x, y, x - r, y); S.lineTo(-x + r, y); S.quadraticCurveTo(-x, y, -x, y - r); S.lineTo(-x, -y + r); S.quadraticCurveTo(-x, -y, -x + r, -y);
    for (const w of wins) { const cx = w.x - W / 2, cy = H / 2 - w.y, h = new THREE.Path(); outline(w, -7 * u).forEach(([a, b], i) => (i ? h.lineTo(cx + a, cy + b) : h.moveTo(cx + a, cy + b))); h.closePath(); S.holes.push(h); }
    const wg = new THREE.ExtrudeGeometry(S, { depth: 70, bevelEnabled: true, bevelThickness: 16, bevelSize: 12, bevelOffset: -12, bevelSegments: 8, curveSegments: 24 }); wg.translate(0, 0, -86);
    const wall = new THREE.Mesh(wg, wallMat); wall.receiveShadow = true; built.add(wall);
    for (const w of wins) {
      const g = new THREE.Group(); g.position.set(w.x - W / 2, H / 2 - w.y, 0); built.add(g);
      const frame = new THREE.Mesh(loft(w, bend([[-19, -2], [-17.5, 5], [-11, 9], [-4, 8], [2, 0], [7, -18], [12, -46], [16, -62], [21, -69], [27, -70], [30, -76]].map(([o, z]) => [o * u, z]))), trimMat);
      frame.castShadow = frame.receiveShadow = true;
      const seal = new THREE.Mesh(loft(w, [[23, -86], [29, -87], [32, -92], [34, -100], [37, -104]].map(([o, z]) => [o * u, z])), sealMat);
      const gw = (w.a - 19 * u) * 2, gh = (w.b - 19 * u) * 2;
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshBasicMaterial({ map: paneTex, transparent: true, depthWrite: false, toneMapped: false })); glass.position.z = -99;
      // the shade: a stiff sheet with a grip along its bottom edge, cut off where it slides up behind the frame
      const clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), g.position.y + w.b - 14 * u)];
      const sh = new THREE.Group(); sh.position.z = SHADE_Z;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh * 1.02), new THREE.MeshStandardMaterial({ map: w.tex, bumpMap: w.tex, bumpScale: 1.5, roughness: .6, emissive: '#ffe9cc', emissiveMap: w.tex, emissiveIntensity: .12, side: THREE.DoubleSide, clippingPlanes: clip })); sheet.receiveShadow = true;
      const gripMat = new THREE.MeshPhysicalMaterial({ color: '#f7f3ec', roughness: .4, clearcoat: .3, clippingPlanes: clip });
      const rail = new THREE.Mesh(new RoundedBoxGeometry(gw, 13 * u, 7, 4, 3), gripMat); rail.position.set(0, -gh / 2 + 20 * u, 3);
      const grip = new THREE.Mesh(new RoundedBoxGeometry(gw * .36, 17 * u, 17, 5, 7 * Math.min(1, u)), gripMat); grip.position.set(0, -gh / 2 + 25 * u, 8); grip.castShadow = rail.castShadow = true;
      sh.add(sheet, rail, grip);
      // daylight: it falls on the inside of the frame, and blooms a little
      const day = new THREE.PointLight(0xe6f0ff, 0, 0, 0); day.position.set(0, w.b * .1, -96);
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(w.a * 4.4, w.b * 3.6), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, depthTest: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.position.z = 14; glow.renderOrder = 5;
      g.add(frame, seal, glass, sh, day, glow);
      w.g3 = { sh, day, glow, gh, u };
    }
    key.position.set(-W * .22, H * .5, 900); key.target.position.set(0, -H * .05, 0);
    Object.assign(key.shadow.camera, { left: -W * .62, right: W * .62, top: H * .7, bottom: -H * .7, near: 10, far: 2600 }); key.shadow.camera.updateProjectionMatrix();
  };

  let W = 1, H = 1, scale = .5, slow = 0;
  return {
    resize() {
      [W, H] = size();
      cab.setPixelRatio(Math.min(devicePixelRatio, 2)); cab.setSize(W, H, false);
      out.setPixelRatio(scale * Math.min(devicePixelRatio, 2)); out.setSize(W, H, false);
      U.res.value.set(W, H); U.unit.value = innerHeight * .62;
      wins.forEach((w, i) => U[`w${i}`].value.set(w.x, w.y, w.a * .96, w.b * .96));
      build();
    },
    render({ dt, clock, ox, oy, bank, cam }) {
      // on a slower machine the clouds give up some sharpness first
      slow = mix(slow, dt, .05); if (slow > .026 && scale > .26 && clock > 23) { scale -= .1; slow = .016; out.setPixelRatio(scale * Math.min(devicePixelRatio, 2)); out.setSize(W, H, false); }
      const t = cam.t, w = cam.w || wins[0], tx = w.x - W / 2, ty = H / 2 - w.y;
      U.T.value = clock; U.look.value.set(ox / 150, oy / 90); U.bank.value = bank + Math.sin(clock * .23) * .012; U.all.value = t > .02 ? 1 : 0;
      U.mid.value.set(W / 2, isNarrow() ? (cam.w ? w.y : clampMid(sec, H)) : H * .45);
      out.render(skyScene, flat);

      let light = 0;
      for (const o of wins) {
        const { sh, day, glow, gh } = o.g3;
        sh.position.y = o.p * gh * .93; day.intensity = .1 + o.p * .75; glow.material.opacity = o.p * .07; light += o.p / wins.length;
      }
      world.environmentIntensity = .66 + light * .16; key.intensity = 1.25 + light * .35;
      cab.domElement.style.visibility = t > .985 ? 'hidden' : '';
      if (t > .985) return;
      // the eye: offset with the cursor, or on its way out through the window
      eye.position.set(mix(ox, tx, t), mix(oy, ty, t), mix(D, -130, t));
      const n = 4, k = n / D, sx = ox * (1 - t), sy = oy * (1 - t);
      eye.updateMatrixWorld();
      eye.projectionMatrix.makePerspective((-W / 2 - sx) * k, (W / 2 - sx) * k, (H / 2 - sy) * k, (-H / 2 - sy) * k, n, 4000);
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      cab.render(world, eye);
    },
  };
}
// stacked on a narrow screen, the horizon belongs to whichever window is in view
const clampMid = (sec, H) => clamp(-sec.getBoundingClientRect().top + innerHeight * .45, innerHeight * .45, H);

/* ───────── what a cabin sounds like: the shade's ratchet, its stops, and the chime ───────── */
function cabinSound(btn) {
  let ctx = null, on = true, noise = null, lastTick = 0;
  try { on = localStorage.getItem('v6-sound') !== 'off'; } catch { /* private window */ }
  const label = () => { btn.textContent = on ? 'Sound on' : 'Sound off'; btn.setAttribute('aria-pressed', on); };
  label();
  btn.addEventListener('click', () => { on = !on; label(); try { localStorage.setItem('v6-sound', on ? 'on' : 'off'); } catch { /* fine */ } });
  const ready = () => {
    if (!on) return null;
    try {
      ctx ||= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
      if (!noise) { noise = ctx.createBuffer(1, ctx.sampleRate * .2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      return ctx;
    } catch { return null; }
  };
  const puff = (f, q, vol, len) => {
    const c = ready(); if (!c) return;
    const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime;
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(b).connect(g).connect(c.destination); s.start(t); s.stop(t + len);
  };
  return {
    tick(v) { const n = performance.now(); if (n - lastTick < 24) return; lastTick = n; puff(1500 + Math.random() * 500, 2.2, .06 + Math.min(.1, v * .03), .035); },
    thud() { puff(210, 1.1, .55, .11); },
    chime() {
      const c = ready(); if (!c) return;
      [[659.3, .12], [523.3, .52]].forEach(([f, at]) => [[1, .1], [2, .025], [3.01, .01]].forEach(([m, vol]) => {
        const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at; o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + 1.5); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.6);
      }));
    },
  };
}

/* ───────── opened: the phone you flew out to becomes the top of the case study ───────── */
function sheetView({ reduce }) {
  const view = document.querySelector('.view'), sheet = view.querySelector('.view__sheet'), scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.land__slot'), cs = view.querySelector('.cs'), world = document.querySelector('.world'), top = document.querySelector('.top');
  const words = document.querySelectorAll('.seat__title, .pane, .seat__sound, .seat__phone, .seat__tow');   // what steps aside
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
    const dx = r.left + r.width / 2 - (t.left + t.width / 2), dy = r.top + r.height / 2 - (t.top + t.height / 2), k = w.ph / t.height, tilt = w.i ? 3.5 : -3.5;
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
