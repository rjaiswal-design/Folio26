// V6 · the ride: the work, along the side of an airliner at altitude.
//
//   the flight   main.js holds the page still and hands over the scroll as 0 → 1. That moves a camera through
//                POSES: the whole plane, in to the first window, left past the others, out to the nose, away.
//   the plane    modelled here in metres (nose at x = 0, tail at x = 38, +z towards us): a lofted fuselage
//                whose paint, seams, rivets, doors and cockpit glass are drawn by its shader; swept wings,
//                engines, tail. The shader cuts real holes for the windows.
//   the windows  close up, the camera looks straight at the side of the plane, so page elements can be placed
//                in the scene with plain scaling. The canvas is see-through at the windows: behind it are the
//                cabin and each product (live page elements), in front of it the captions.
//   the shades   printed with each number; drag, flick or click. They also open as you come level with them.
//   opening      the camera flies in through the glass, and the phone becomes the top of the case study.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const PITCH = .508, WIN0 = 7, COUNT = 48, WY = .45, WA = .128, WB = .183, WR = .105;   // windows: spacing, first, how many, height on the side, half-sizes
const SPOTS = [9, 8, 7, 6].map((n) => WIN0 + n * PITCH);                               // INDmoney, Zepto, Zee5, NIFT
const SIDE = 1.88 * Math.sqrt(1 - (WY / 2) ** 2), TILT = .2135;                        // how far out the skin is there, and how it leans
const NEAR = 1.25, LENS = 1.6;                                                         // closest the camera hovers (m); focal length in screen heights

// p, where it looks (x, y, z), from how far, turned how much towards the nose, how high
const POSES = [
  [0, 17.2, 1.1, 0, 60, .60, .10], [.13, 14.5, .4, 0.6, 19, .34, .05], [.24, SPOTS[0], WY, SIDE, NEAR, 0, 0], [.29, SPOTS[0], WY, SIDE, NEAR, 0, 0],
  [.37, SPOTS[1], WY, SIDE, NEAR, 0, 0], [.41, SPOTS[1], WY, SIDE, NEAR, 0, 0], [.49, SPOTS[2], WY, SIDE, NEAR, 0, 0], [.53, SPOTS[2], WY, SIDE, NEAR, 0, 0],
  [.61, SPOTS[3], WY, SIDE, NEAR, 0, 0], [.65, SPOTS[3], WY, SIDE, NEAR, 0, 0], [.79, 3.7, .1, .4, 12.5, .52, .03], [.87, 2.6, .1, 0, 13.5, .74, .02], [1, 1.5, .4, 0, 24, .86, .0],
];
export const RIDE = { screens: 7, first: .265 };

export function ride({ reduce, fine, sound }) {
  const sec = document.querySelector('.ride'), phones = [...sec.querySelectorAll('.ride__phone')];
  const view = sheetView({ reduce });
  let W = 1, H = 1, F = 1, S = 1, gl = null, P = 0;       // F: focal length in px; S: px per metre at the closest

  const wins = [...sec.querySelectorAll('.pane')].map((el, i) => {
    const hit = document.createElement('div'); hit.className = 'pane__hit'; el.prepend(hit);
    return { i, el, hit, X: SPOTS[i], phone: phones[i], btn: el.querySelector('[data-shade]'), hasCase: !!el.dataset.case, data: el.dataset, p: 0, v: 0, goal: null, held: false, notch: 0, touched: false, dwell: 0, k: 1, ph: 1, pw: 1 };
  });
  function layout() {
    W = sec.clientWidth; H = sec.clientHeight; F = H * LENS; S = F / NEAR;
    for (const w of wins) {
      const gw = (WA - .012) * 2 * S, gh = (WB - .012) * 2 * S;
      Object.assign(w.hit.style, { left: `${-gw / 2}px`, top: `${-gh / 2}px`, width: `${gw}px`, height: `${gh}px` });
      w.travel = gh * .93; w.pw = w.phone.offsetWidth; w.ph0 = w.phone.offsetHeight;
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
      const now = performance.now(), dt = Math.max(4, now - lt) / 1000, np = clamp(p0 - (e.clientY - y0) / (w.travel * w.k));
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

  /* ───────── in through the window ───────── */
  const dive = { t: 0, from: 0, to: 0, at: 0, w: null };
  const fly = (w, to, delay = 0) => { dive.w = w; dive.from = dive.t; dive.to = to; dive.at = performance.now() + delay; };
  function open(w) {
    if (view.busy() || dive.t) return;
    w.touched = true; const wait = w.p < .85 && !reduce ? 420 : 0; go(w, 1);
    setTimeout(() => view.open(w, {
      rect: () => w.phone.getBoundingClientRect(),
      start: () => fly(w, 1), end: () => fly(w, 0, 330),
      hide: (on) => { w.hidden = on; w.phone.style.opacity = on ? 0 : ''; },
      done: () => { dive.t = 0; dive.w = null; last = 0; },
    }), wait);
  }

  /* ───────── the camera ───────── */
  const cam = { x: 0, y: 0, z: 0, d: 60, yaw: 0, pitch: 0, away: 0, close: 0 };
  function aim(p) {
    let i = 0; while (i < POSES.length - 2 && p > POSES[i + 1][0]) i++;
    const a = POSES[i], b = POSES[i + 1], t = smooth(clamp((p - a[0]) / (b[0] - a[0])));
    // on a tall screen step back far enough to still get the plane in
    const wide = (d) => (d > 8 ? d * Math.max(1, 1.25 / (W / H)) : d);
    [cam.x, cam.y, cam.z] = [1, 2, 3].map((k) => mix(a[k], b[k], t));
    cam.d = Math.exp(mix(Math.log(wide(a[4])), Math.log(wide(b[4])), t));
    cam.close = clamp((3.2 - cam.d) / 1.2);                              // 1 beside the windows, 0 from 3.2 m out
    // it only turns once the page elements have gone from the windows
    const turn = clamp((cam.d - 3.2) / 6); cam.yaw = mix(a[5], b[5], t) * turn; cam.pitch = mix(a[6], b[6], t) * turn;
    cam.away = clamp((p - .88) / .12) ** 2.2;                            // and then it leaves
  }

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine && !reduce) addEventListener('pointermove', (e) => { ptr.tx = e.clientX / innerWidth * 2 - 1; ptr.ty = e.clientY / innerHeight * 2 - 1; });
  let on = false, last = 0, clock = 20, speed = 0, p0 = 0;
  function tick(t) {
    if (!on) return;
    requestAnimationFrame(tick);
    if (view.covers()) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 1 / 60; last = t; if (!reduce) clock += dt;
    ptr.x += (ptr.tx - ptr.x) * .07; ptr.y += (ptr.ty - ptr.y) * .07;
    speed = mix(speed, clamp(Math.abs(P - p0) / dt * 3.2), .06); p0 = P;
    aim(P);
    if (dive.w && dive.at <= performance.now()) dive.t = mix(dive.from, dive.to, ease(clamp((performance.now() - dive.at) / 900)));
    const q = dive.t, near = cam.close;
    let ex = cam.x + ptr.x * .035 * near, ey = cam.y - ptr.y * .02 * near, ed = cam.d;
    if (dive.w) { ex = mix(ex, dive.w.X, q); ey = mix(ey, WY, q); ed = mix(ed, -.4, q); }
    const ez = cam.z + ed;

    for (const w of wins) {
      for (let i = 0; i < 4; i++) shade(w, dt / 4);
      ratchet(w);
      // level with a window for a moment, its shade goes up by itself; the next one along is left ajar
      const off = Math.abs(w.X - cam.x);
      if (near > .97 && !w.touched && !reduce) {
        if (off < .12) { w.dwell += dt; if (w.dwell > (w.i ? .7 : .25) && w.goal !== 1 && w.p < 1) go(w, 1); }
        else if (off < .7 && w.p === 0 && w.goal === null) go(w, .13);
      }
      if (reduce && near > .5) { w.p = 1; }
      const show = near > .02 && off < 1.6;
      w.el.style.visibility = show ? 'visible' : 'hidden'; w.phone.style.visibility = show && near > .4 ? 'visible' : 'hidden';
      if (!show) continue;
      // straight-on camera: a point at depth z is F / (distance) pixels per metre
      const k = F / (ez - SIDE) / S; w.k = k;
      if (k > 0) { w.el.style.transform = `translate(${(W / 2 + (w.X - ex) * k * S).toFixed(2)}px, ${(H / 2 - 0 + (ey - WY) * k * S).toFixed(2)}px) scale(${k.toFixed(4)})`; w.el.style.opacity = smooth(clamp((k - .62) / .3)); }
      w.el.style.pointerEvents = near > .9 ? 'auto' : 'none';
      const zc = F / (ez - (SIDE - .32)); w.ph = w.ph0 * zc / S;
      if (zc > 0 && !w.hidden) {
        const bx = Math.sin(clock * .5 + w.i * 2.1) * .004, by = Math.sin(clock * .72 + w.i * 1.3) * .005 - (1 - w.p) * .02;
        w.phone.style.transform = `translate(${(W / 2 + (w.X + bx - ex) * zc).toFixed(2)}px, ${(H / 2 - (WY + by - .004 - ey) * zc).toFixed(2)}px) scale(${(zc / S).toFixed(4)}) perspective(900px) rotateY(${(Math.sin(clock * .37 + w.i * 2) * 6 + ptr.x * 6).toFixed(2)}deg) rotate(${(-2 + Math.sin(clock * .43 + w.i) * 1.4).toFixed(2)}deg) translate(-50%, -50%)`;
      }
    }
    sound.follow(clamp(1.25 - Math.log10(Math.max(1, cam.d)) * .7), Math.max(speed, cam.away), Math.max(q, 0));
    document.documentElement.classList.toggle('is-aloft', cam.d > 6 && sec.getBoundingClientRect().top < 60 && sec.getBoundingClientRect().bottom > 60);
    gl?.render({ dt, clock, ex, ey, ez, ptr, q });
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) { on = false; document.documentElement.classList.remove('is-aloft'); }
  }, { rootMargin: '30% 0px' }).observe(sec);

  layout();
  addEventListener('resize', layout);
  scene({ sec, wins, cam, size: () => [W, H, F, S] })
    .then((g) => { gl = g; layout(); })
    .catch((e) => { console.warn('V6: no WebGL', e); wins.forEach((w) => { w.touched = true; go(w, 1); }); });
  return { progress(p) { P = p; } };
}

/* ───────── drawing ───────── */
async function scene({ sec, wins, cam, size }) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  await Promise.race([document.fonts.load('200px "Sloop Script"', 'Saksham'), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  const canvas = (cls) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); sec.append(c); return c; };
  const make = (cls, o) => new THREE.WebGLRenderer({ canvas: canvas(cls), alpha: true, ...o });

  /* the view outside: flying over a sea of cloud, marched through a layer of noise. It's soft, so less than half
     resolution is plenty, and it's skipped while the plane fills the screen */
  const out = make('ride__sky', { antialias: false });
  const NS = 256, nd = new Uint8Array(NS * NS * 4), rnd = new Uint8Array(NS * NS).map(() => Math.random() * 256);
  for (let y = 0; y < NS; y++) for (let x = 0; x < NS; x++) { const o = (y * NS + x) * 4; nd[o] = rnd[y * NS + x]; nd[o + 1] = rnd[((y - 239 + NS) % NS) * NS + (x - 37 + NS) % NS]; nd[o + 3] = 255; }
  const nt = new THREE.DataTexture(nd, NS, NS); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.magFilter = nt.minFilter = THREE.LinearFilter; nt.needsUpdate = true;
  const U = { N: { value: nt }, res: { value: new THREE.Vector2() }, T: { value: 0 }, look: { value: new THREE.Vector2() }, bank: { value: 0 }, unit: { value: 1 }, mid: { value: new THREE.Vector2() } };
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, transparent: true,
    vertexShader: 'varying vec2 uv0; void main(){ uv0 = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      precision highp float; varying vec2 uv0;
      uniform sampler2D N; uniform vec2 res, look, mid; uniform float T, bank, unit;
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); vec2 u = i.xy + vec2(37.,239.)*i.z + f.xy; vec2 g = texture2D(N, (u+.5)/256.).yx; return mix(g.x, g.y, f.z); }
      float cloud(vec3 p, int oct){
        vec3 q = p*vec3(.8,1.05,.8); q.x += T*.5; float f = .5*n3(q); q = q*2.02 + vec3(0.,T*.03,0.); f += .25*n3(q); q *= 2.03; f += .125*n3(q);
        if (oct > 3) { q *= 2.01; f += .0625*n3(q); q *= 2.02; f += .031*n3(q); }
        float big = n3(vec3(p.x*.13 + T*.081, 3.7, p.z*.13));
        return clamp((-1.02 - p.y + 2.5*f + (big-.5)*1.7)*1.7, 0., 1.);
      }
      void main(){
        vec2 px = vec2(uv0.x, 1.-uv0.y)*res;
        vec2 p = (px-mid)/unit; p.y = -p.y;
        float c = cos(bank), s = sin(bank); p = mat2(c,-s,s,c)*p;
        vec3 ro = vec3(look.x*.3, 2.3 + look.y*.15, 0.), rd = normalize(vec3(p.x, p.y - .08, 1.2));
        vec3 sun = normalize(vec3(.72, .34, .45));
        float h = rd.y, sd = clamp(dot(rd, sun), 0., 1.);
        vec3 hz = vec3(.70,.83,.98);
        vec3 col = mix(hz, vec3(.30,.53,.93), smoothstep(-.02,.13,h)); col = mix(col, vec3(.13,.32,.78), smoothstep(.06,.42,h)); col = mix(col, vec3(.60,.73,.92), smoothstep(.44,.66,h));   // past the top of the screen it turns into the page's own sky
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

  /* the inside of the cabin, seen past each product: the far wall and its bright windows, seats, soft light */
  const inside = canvas('ride__inside'), IN = { x0: SPOTS[3] - 1.35, w: SPOTS[0] - SPOTS[3] + 2.7, h: 1.7, z: SIDE - 1.5 };
  {
    const k = 420; inside.width = IN.w * k; inside.height = IN.h * k; const x = inside.getContext('2d'), X = (m) => (m - IN.x0) * k, Y = (m) => (WY + IN.h / 2 - m) * k;
    const g = x.createLinearGradient(0, 0, 0, inside.height); g.addColorStop(0, '#fff3de'); g.addColorStop(.3, '#efe3d2'); g.addColorStop(.62, '#cdbfae'); g.addColorStop(1, '#6d6058'); x.fillStyle = g; x.fillRect(0, 0, inside.width, inside.height);
    x.fillStyle = 'rgba(255,250,235,.9)'; x.fillRect(0, Y(WY + .62), inside.width, .05 * k);
    for (let n = -1; n < 9; n++) {
      const c = SPOTS[3] - PITCH * 1.5 + n * PITCH, s = x.createLinearGradient(0, Y(WY + .22), 0, Y(WY - .12)); s.addColorStop(0, '#3f7ee0'); s.addColorStop(.55, '#b9d6fa'); s.addColorStop(.7, '#fff'); s.addColorStop(1, '#dbe6f7');
      x.fillStyle = 'rgba(255,255,255,.75)'; x.beginPath(); x.roundRect(X(c - .15), Y(WY + .25), .3 * k, .42 * k, .13 * k); x.fill();
      x.fillStyle = s; x.beginPath(); x.roundRect(X(c - .11), Y(WY + .21), .22 * k, .34 * k, .1 * k); x.fill();
      const e = c + PITCH * .5, b = x.createLinearGradient(X(e - .2), 0, X(e + .2), 0); b.addColorStop(0, '#1c2a52'); b.addColorStop(.5, '#33467f'); b.addColorStop(1, '#17223f');
      x.fillStyle = b; x.beginPath(); x.roundRect(X(e - .19), Y(WY - .02), .38 * k, 1.1 * k, .09 * k); x.fill();
      x.fillStyle = '#e8e4dc'; x.beginPath(); x.roundRect(X(e - .15), Y(WY - .04), .3 * k, .17 * k, .05 * k); x.fill();
    }
    inside.style.filter = 'blur(3px)';
  }

  const cab = make('ride__plane', { antialias: true });
  cab.toneMapping = THREE.NeutralToneMapping; cab.localClippingEnabled = true; cab.shadowMap.enabled = true; cab.shadowMap.type = THREE.PCFSoftShadowMap;
  const world = new THREE.Scene(), eye = new THREE.PerspectiveCamera(2 * Math.atan(.5 / LENS) * 180 / Math.PI, 1, .02, 400), jet = new THREE.Group(); world.add(jet);
  {   // what the paint reflects: deep sky, a bright horizon, cloud below, the sun
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#2a5fc4'); g.addColorStop(.34, '#7fabec'); g.addColorStop(.47, '#dcebfc'); g.addColorStop(.52, '#ffffff'); g.addColorStop(.7, '#d3def2'); g.addColorStop(1, '#93a7cf'); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 90; i++) { const cx = Math.random() * 1024, cy = 268 + Math.random() ** 1.5 * 190, r = 12 + Math.random() * 46, q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(120,145,200,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(cx - r, cy - r, r * 2, r * 2); }
    const q = x.createRadialGradient(640, 120, 4, 640, 120, 90); q.addColorStop(0, '#fff'); q.addColorStop(.2, 'rgba(255,246,225,.9)'); q.addColorStop(1, 'rgba(255,240,210,0)'); x.fillStyle = q; x.fillRect(540, 20, 200, 200);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    world.environment = new THREE.PMREMGenerator(cab).fromEquirectangular(t).texture; world.environmentIntensity = .72;
  }
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.3); sun.position.set(-4, 34, 32); sun.target.position.set(18, 0, 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0012; sun.shadow.normalBias = .05; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 22, bottom: -22, near: 1, far: 110 }); sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; jet.add(sun, sun.target);

  /* ── the fuselage ── cross-sections along its length: [x, top, bottom, half-width] */
  const ST = [[0, -.5, -.6, .05], [.06, -.29, -.82, .27], [.25, -.03, -1.07, .53], [.6, .22, -1.29, .81], [1.1, .46, -1.49, 1.07], [1.6, .69, -1.62, 1.26], [2.1, 1.06, -1.71, 1.41], [2.6, 1.42, -1.8, 1.55], [3.2, 1.7, -1.88, 1.69], [4, 1.89, -1.95, 1.8], [5, 1.98, -1.99, 1.86], [6, 2, -2, 1.88], [16, 2, -2, 1.88], [25, 2, -2, 1.88], [27.5, 2, -1.8, 1.84], [30, 1.99, -1.27, 1.68], [32.5, 1.94, -.57, 1.34], [35, 1.8, .18, .86], [37, 1.6, .8, .42], [38, 1.42, 1.1, .16]];
  const line = (c) => {   // smooth through the stations without overshooting (Fritsch–Carlson)
    const n = ST.length, x = ST.map((s) => s[0]), y = ST.map((s) => s[c]), d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (y[i + 1] - y[i]) / (x[i + 1] - x[i]);
    m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
    return (q) => { let i = 0; while (i < n - 2 && q > x[i + 1]) i++; const h = x[i + 1] - x[i], t = clamp((q - x[i]) / h), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * y[i] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * y[i + 1] + (t3 - t2) * h * m[i + 1]; };
  };
  const top = line(1), bot = line(2), half = line(3);
  const hull = (() => {
    const xs = []; for (let i = 0; i <= 90; i++) xs.push(6 * (i / 90) ** 1.9); for (let i = 1; i <= 40; i++) xs.push(6 + 19 * i / 40); for (let i = 1; i <= 60; i++) xs.push(25 + 13 * i / 60);
    const N = 160, pos = [], idx = [];
    xs.forEach((x) => { const t = top(x), b = bot(x), w = half(x); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; pos.push(x, (t + b) / 2 + Math.sin(a) * (t - b) / 2, Math.cos(a) * w); } });
    for (let k = 0; k < xs.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = k * N + i, b = k * N + j; idx.push(a, a + N, b, b, a + N, b + N); }
    const end = pos.length / 3; pos.push(-.02, -.55, 0); for (let i = 0; i < N; i++) idx.push(end, i, (i + 1) % N);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const title = (() => { const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '400 390px "Sloop Script"'; x.textBaseline = 'middle'; const w = x.measureText('Saksham').width; x.setTransform(Math.min(1, 1960 / w), 0, 0, 1, 40, 0); x.fillText('Saksham', 0, 262); const t = new THREE.CanvasTexture(c); t.anisotropy = 16; return t; })();
  const closeU = { value: 0 };
  const paint = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .32, clearcoat: .7, clearcoatRoughness: .2, side: THREE.DoubleSide });
  paint.onBeforeCompile = (s) => {
    s.uniforms.title = { value: title }; s.uniforms.close = closeU;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vO; uniform sampler2D title; uniform float close;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float seam(float d, float w, float f){ return (1.-smoothstep(max(w-f*.5,0.), w+f*.7, abs(d)))*min(1., w*2.2/f); }
      float quad(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){   // signed distance to a convex four-sided pane (clockwise)
        vec2 e; float m = 0.; e = b-a; m += exp(30.*dot(p-a, normalize(vec2(-e.y,e.x)))); e = c-b; m += exp(30.*dot(p-b, normalize(vec2(-e.y,e.x)))); e = d-c; m += exp(30.*dot(p-c, normalize(vec2(-e.y,e.x)))); e = a-d; m += exp(30.*dot(p-d, normalize(vec2(-e.y,e.x)))); m = log(m)/30.; return m; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 o = vO; float fx = max(fwidth(o.x),1e-5), fy = max(fwidth(o.y),1e-5), glassy = 0.;
        vec3 red = vec3(.80,.022,.010), col = vec3(.90,.905,.915);
        // livery: a red belly that sweeps up over the tail, with a thin line above it
        float by = -1.05 + 3.9*smoothstep(19.,34.5,o.x) - .12*smoothstep(7.,1.,o.x), g = by+.17+.12*smoothstep(19.,30.,o.x);
        col = mix(col, red, smoothstep(by+fy, by-fy, o.y)); col = mix(col, red, seam(o.y-g, .028, fy));
        vec2 tu = vec2((o.x-6.3)/5.5, (o.y-.78)/1.12); if (o.z > 0. && tu.x > 0. && tu.x < 1. && tu.y > 0. && tu.y < 1.) col = mix(col, red, texture2D(title, tu).a);
        // skin joints, rivets, a little weather
        float jx = mod(o.x-7.254+1.27, 2.54)-1.27, dark = .5*seam(jx, .0016, fx)*step(1.6,o.x);
        for (int i = 0; i < 3; i++) { float ly = i == 0 ? .93 : i == 1 ? -.42 : -1.24; dark = max(dark, .42*seam(o.y-ly, .0016, fy)*step(3.4,o.x)*step(o.x,31.)); }
        float rf = 1.-smoothstep(.0018,.0060,fx);
        if (rf > 0. && o.x > 5.8 && o.x < 32.) {
          float dc = mod(o.x-7.254+.254, .508)-.254; vec2 rv = vec2(abs(dc)-.011, mod(o.y,.022)-.011);
          for (int i = 0; i < 2; i++) { float r = length(rv), dot0 = 1.-smoothstep(.0022-fx,.0022+fx, r), ring = (1.-smoothstep(.0004,.0004+fx*1.6,abs(r-.0026))); col += rf*(dot0*rv.y*14. - ring*.075); rv = vec2(mod(o.x,.022)-.011, abs(o.y-(o.y > .2 ? .93 : -.42))-.014); }
        }
        col *= 1.-dark;
        col *= .965+.05*vn(o.xy*vec2(1.3,2.2)) - .035*smoothstep(.45,.9,vn(vec2(o.x*17.,o.y*1.1)))*smoothstep(1.,-1.6,o.y);
        // doors
        for (int i = 0; i < 2; i++) { vec2 q = o.xy-vec2(i == 0 ? 5.15 : 31.6, -.02); float d = rr(q, vec2(.43,.93), .13); col = mix(col, vec3(.16), .75*seam(d,.006,fx)); col = mix(col, red, seam(d-.035,.012,fx)*.9);
          float w = rr(q-vec2(0.,.52), vec2(.085,.12), .07); col = mix(col, vec3(.02,.025,.035), 1.-smoothstep(-fx,fx,w)); glassy = max(glassy, 1.-smoothstep(-fx,fx,w)); col = mix(col, vec3(.3), .7*seam(rr(q-vec2(.0,.08), vec2(.12,.035), .02),.005,fx)); }
        // the radome's joint, and the cockpit's glass
        col *= 1.-.35*seam(o.x-1.02-.05*o.y, .004, fx);
        float ck = quad(o.xy, vec2(1.72,.60), vec2(2.16,1.03), vec2(2.42,1.0), vec2(2.36,.52));
        ck = min(ck, quad(o.xy, vec2(2.42,.51), vec2(2.48,1.0), vec2(2.98,1.0), vec2(2.98,.50)));
        ck = min(ck, quad(o.xy, vec2(3.04,.50), vec2(3.04,1.0), vec2(3.24,.98), vec2(3.46,.62)));
        float fr = 1.-smoothstep(-fx,fx,ck-.032), gl0 = 1.-smoothstep(-fx,fx,ck); col = mix(col, vec3(.045), fr); col = mix(col, vec3(.012,.018,.028), gl0); glassy = max(glassy, gl0);
        // the passenger windows: cut out, with a soft shadow where the frame meets the skin
        float n = clamp(floor((o.x-${WIN0.toFixed(1)})/${PITCH}+.5), 0., ${COUNT - 1}.), wd = rr(vec2(o.x-${WIN0.toFixed(1)}-n*${PITCH}, (o.y-${WY})*1.024), vec2(${WA},${WB}), ${WR});
        if (o.z > 0. && wd < -.004) discard;
        if (o.z < 0. && close > .4) discard;
        col *= 1.-.32*exp(-max(wd-.014,0.)*70.);
        diffuseColor.rgb = col;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor + .12*vn(vO.xy*6.), .04, glassy);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { // sheet metal is never quite flat: it ripples between the frames
          vec2 q = vO.xy*vec2(6.18,3.1); vec3 rp = vec3(cos(q.x*2.)*.5+vn(vO.xy*3.1)-.5, cos(q.y*2.3+1.)*.35+vn(vO.xy*2.7+9.)-.5, 0.); normal = normalize(normal + rp*.018*(1.-glassy)); }`);
  };
  const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; jet.add(o); return o; };
  add(hull, paint);

  /* ── wings, tail, engines ── aerofoil sections joined up: [x of the leading edge, y, z, chord, thickness] */
  const foil = (secs, upright) => {
    const N = 40, pos = [], idx = [], uv = [];
    const prof = Array.from({ length: N }, (_, i) => { const a = i / N * Math.PI * 2, x = (1 + Math.cos(a)) / 2, t = 5 * (.2969 * Math.sqrt(x) - .126 * x - .3516 * x * x + .2843 * x ** 3 - .1036 * x ** 4); return [x, (a < Math.PI ? 1 : -1) * t]; });
    secs.forEach(([lx, y, z, c, th]) => prof.forEach(([x, t]) => { const h = t * th * c, X = lx + x * c; if (upright) pos.push(X, y, z + h); else pos.push(X, y + h, z); uv.push(x, 0); }));
    for (let k = 0; k < secs.length - 1; k++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = k * N + i, b = k * N + j; idx.push(a, a + N, b, b, a + N, b + N); }
    const e = (secs.length - 1) * N; for (let i = 1; i < N - 1; i++) idx.push(e, e + i, e + i + 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const wingTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 8; const x = c.getContext('2d'); x.fillStyle = '#c3c8cf'; x.fillRect(0, 0, 1024, 8); x.fillStyle = '#e9edf2'; x.fillRect(0, 0, 90, 8); x.fillStyle = '#6d747d'; [92, 640, 742, 748].forEach((p) => x.fillRect(p, 0, 3, 8)); x.fillStyle = '#b3b9c1'; x.fillRect(745, 0, 279, 8); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; })();
  const metal = new THREE.MeshPhysicalMaterial({ map: wingTex, roughness: .4, metalness: .25, clearcoat: .4, clearcoatRoughness: .25, side: THREE.DoubleSide });
  const redPaint = new THREE.MeshPhysicalMaterial({ color: '#dd2a1c', roughness: .32, clearcoat: .9, clearcoatRoughness: .1, side: THREE.DoubleSide });
  const whitePaint = new THREE.MeshPhysicalMaterial({ color: '#f0f1f3', roughness: .32, clearcoat: .9, clearcoatRoughness: .1, side: THREE.DoubleSide });
  const chrome = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 1, roughness: .14, side: THREE.DoubleSide });
  for (const s of [1, -1]) {
    add(foil([[13.1, -1.42, 1.2 * s, 8.2, .15], [14.2, -1.3, 2.4 * s, 7.0, .14], [16.6, -1.02, 5.6 * s, 4.5, .12], [19.6, -.55, 11 * s, 2.9, .11], [22.4, -.05, 16.2 * s, 1.6, .1]]), metal);
    add(foil([[22.4, -.05, 16.2 * s, 1.6, .1], [22.75, .12, 16.62 * s, 1.45, .1], [23.4, .95, 16.95 * s, 1.1, .09], [24.4, 2.35, 17.25 * s, .6, .08]], true), redPaint);
    add(foil([[33.4, 1.05, .4 * s, 3.7, .1], [36.9, 1.62, 6.7 * s, 1.35, .09]]), metal);
    // flap-track fairings under the wing
    for (const [x, y, z, l] of [[20.1, -1.32, 4.6, 2.3], [20.4, -1.05, 7.6, 2], [21.4, -.72, 10.8, 1.7]]) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), metal); f.scale.set(l * .62, .17, .15); f.position.set(x, y, z * s); f.castShadow = true; jet.add(f); }
    // the engine: cowl, polished lip, fan, core
    const E = new THREE.Group(); E.position.set(12.3, -2.12, 5.1 * s); jet.add(E);
    const lathe = (p, m) => { const o = new THREE.Mesh(new THREE.LatheGeometry(new THREE.CatmullRomCurve3(p.map(([x, r]) => new THREE.Vector3(r, x, 0)), false, 'centripetal').getPoints(60).map((v) => new THREE.Vector2(Math.max(.001, v.x), v.y)), 72), m); o.rotation.z = -Math.PI / 2; o.castShadow = o.receiveShadow = true; E.add(o); return o; };
    lathe([[.16, 1.04], [.6, 1.15], [1.5, 1.2], [2.5, 1.12], [3.5, .93]], redPaint); lathe([[.4, .83], [.1, .86], [0, .93], [.03, 1.0], [.16, 1.04]], chrome); lathe([[.4, .83], [.9, .84]], new THREE.MeshStandardMaterial({ color: '#50555c', roughness: .5, side: THREE.DoubleSide }));
    lathe([[2.6, .84], [3.6, .72], [4.5, .5]], new THREE.MeshStandardMaterial({ color: '#8b8580', metalness: .9, roughness: .35, side: THREE.DoubleSide })); lathe([[4.1, .4], [4.8, .28], [5.3, .02]], new THREE.MeshStandardMaterial({ color: '#5c5650', metalness: .9, roughness: .45 }));
    const back = new THREE.Mesh(new THREE.CircleGeometry(.85, 48), new THREE.MeshBasicMaterial({ color: '#0b0d11' })); back.position.x = .95; back.rotation.y = -Math.PI / 2; E.add(back);
    const fan = new THREE.Group(); fan.position.x = .72; E.add(fan); E.fan = fan; const blade = new THREE.PlaneGeometry(.15, .72), bm = new THREE.MeshStandardMaterial({ color: '#7d848d', metalness: .9, roughness: .3, side: THREE.DoubleSide });
    for (let i = 0; i < 24; i++) { const h = new THREE.Group(), b = new THREE.Mesh(blade, bm); b.position.y = .47; b.rotation.y = Math.PI / 2 - .7; h.rotation.x = i / 24 * Math.PI * 2; h.add(b); fan.add(h); }
    const spin = new THREE.Mesh(new THREE.ConeGeometry(.24, .42, 32), new THREE.MeshStandardMaterial({ color: '#e9ebee', roughness: .4 })); spin.rotation.z = Math.PI / 2; spin.position.x = -.12; fan.add(spin);
    jet[s > 0 ? 'fanA' : 'fanB'] = fan;
    add(foil([[12.9, -1.3, 5.1 * s, 4.4, .07], [13.7, -1.08, 5.1 * s, 4.5, .07], [15.6, -.94, 5.1 * s, 3.2, .06]], true), whitePaint);
  }
  const fin = add(foil([[27.6, 1.86, 0, 9.4, .015], [30.4, 2.25, 0, 6.6, .07], [31.2, 3.0, 0, 5.75, .095], [35.7, 8.35, 0, 2.35, .09], [36.0, 8.55, 0, 1.9, .05]], true), redPaint);
  { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '400 430px "Sloop Script"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S', 256, 262); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .35, depthWrite: false })); m.position.set(35.1, 5, .34); m.rotation.x = -.028; jet.add(m); }
  // wing-to-body fairing
  { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), redPaint); f.scale.set(6.2, .82, 1.95); f.position.set(17.6, -1.52, 0); f.castShadow = f.receiveShadow = true; jet.add(f); }

  /* ── the small things ── aerials, probes, lights */
  for (const [x, h] of [[8.6, .34], [14.8, .3], [21.5, .34]]) add(foil([[x, 1.97, 0, .42, .09], [x + .22, 1.97 + h, 0, .2, .09]], true), whitePaint);
  add(foil([[10.4, -2.24, 0, .24, .09], [10.1, -1.96, 0, .42, .09]], true), whitePaint);
  for (const s of [1, -1]) for (const y of [-.36, -.6]) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.011, .018, .26, 12), chrome); q.rotation.z = Math.PI / 2; q.position.set(2.05, y, (half(2.1) * Math.sqrt(1 - ((y - (top(2.1) + bot(2.1)) / 2) / ((top(2.1) - bot(2.1)) / 2)) ** 2) + .07) * s); q.castShadow = true; jet.add(q); }
  const lamp = (c, x, y, z, r = .07) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); o.position.set(x, y, z); jet.add(o); return o; };
  lamp('#ff3a2a', 22.5, 0, 16.3); lamp('#4dff9a', 22.5, 0, -16.3); const beacon = lamp('#ff4a30', 17.2, 2.03, 0, .09);
  {   // the engines' panel joints
    const m = new THREE.MeshBasicMaterial({ color: '#5a0d07', transparent: true, opacity: .5 });
    for (const z of [5.1, -5.1]) for (const [x, R] of [[.62, 1.152], [2.0, 1.176]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(R, .006, 6, 90), m); t.rotation.y = Math.PI / 2; t.position.set(12.3 + x, -2.12, z); jet.add(t); }
  }

  /* ── the windows ── */
  const outline = (o, n = 20) => { const a = WA - o, b = WB - o, r = Math.max(.002, WR - o), pts = []; [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, q]) => { for (let i = 0; i <= n; i++) { const t = (q + i / n) * Math.PI / 2; pts.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]); } }); return pts; };
  const loft = (profile) => { const pos = [], idx = []; let n = 0; profile.forEach(([o, z]) => { const p = outline(o); n = p.length; p.forEach(([x, y]) => pos.push(x, y, z)); }); for (let k = 0; k < profile.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; idx.push(a, a + n, b, b, a + n, b + n); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const bend = (p, n = 6) => new THREE.CatmullRomCurve3(p.map(([o, z]) => new THREE.Vector3(o, z, 0)), false, 'centripetal').getPoints(p.length * n).map((v) => [v.x, v.y]);
  const rim = loft(bend([[-.0175, -.014], [-.017, -.001], [-.014, .0032], [-.006, .0036], [.0005, .0024], [.0035, -.004], [.0055, -.011], [.009, -.0125]]));
  const seal = loft([[.0085, -.0125], [.0125, -.0115], [.0145, -.016], [.0145, -.022]]), reveal = loft(bend([[.0145, -.02], [.016, -.034], [.0225, -.045], [.030, -.047]]));
  const alu = new THREE.MeshPhysicalMaterial({ color: '#d5d9de', metalness: .55, roughness: .3, clearcoat: .5, side: THREE.DoubleSide }), rubber = new THREE.MeshStandardMaterial({ color: '#26292e', roughness: .75, side: THREE.DoubleSide }), trim = new THREE.MeshStandardMaterial({ color: '#efe9df', roughness: .55, side: THREE.DoubleSide });
  const every = (g, m) => { const I = new THREE.InstancedMesh(g, m, COUNT), M = new THREE.Matrix4().makeRotationX(-TILT); for (let i = 0; i < COUNT; i++) { M.setPosition(WIN0 + i * PITCH, WY, SIDE); I.setMatrixAt(i, M); } I.receiveShadow = true; I.frustumCulled = false; jet.add(I); return I; };
  every(rim, alu); every(seal, rubber); every(reveal, trim);
  const paneTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 720; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 512, 620); [[0, .26], [.2, .15], [.23, .03], [.42, 0], [.45, .12], [.54, .09], [.57, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(255,255,255,${a})`)); x.fillStyle = g; x.fillRect(0, 0, 512, 720); x.fillStyle = 'rgba(40,40,50,.6)'; x.beginPath(); x.arc(256, 640, 3, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  every(new THREE.PlaneGeometry((WA - .012) * 2, (WB - .012) * 2).translate(0, 0, -.017), new THREE.MeshBasicMaterial({ map: paneTex, transparent: true, depthWrite: false, toneMapped: false })).receiveShadow = false;
  // behind every window that isn't one of ours: a shade that's down, or a dim cabin
  { const I = every(new THREE.PlaneGeometry(WA * 2, WB * 2).translate(0, 0, -.052), new THREE.MeshStandardMaterial({ roughness: .6 })), C = new THREE.Color(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < COUNT; i++) { I.setColorAt(i, C.set((i * 7) % 5 < 2 || Math.abs(i - 7.5) < 4 ? '#ddd6ca' : i % 3 ? '#1b2333' : '#2a3040')); if (i > 5 && i < 10) I.setMatrixAt(i, Z); } }

  const print = (w) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1480; const x = c.getContext('2d'), Fn = '"Helvetica Neue", Helvetica, Arial, sans-serif';
    x.fillStyle = '#f0ebe2'; x.fillRect(0, 0, 1024, 1480);
    for (let y = 0; y < 1480; y += 37) { const g = x.createLinearGradient(0, y, 0, y + 37); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.12, 'rgba(255,255,255,0)'); g.addColorStop(.86, 'rgba(90,70,50,0)'); g.addColorStop(1, 'rgba(90,70,50,.2)'); x.fillStyle = g; x.fillRect(0, y, 1024, 37); }
    x.textAlign = 'center'; x.fillStyle = '#e0261a'; try { x.letterSpacing = '-14px'; } catch { /* older browsers */ }
    let s = 290; do { s -= 6; x.font = `500 ${s}px ${Fn}`; } while (x.measureText(w.data.metric).width > 740); x.fillText(w.data.metric, 506, 700);
    try { x.letterSpacing = '-2px'; } catch { /* same */ }
    x.fillStyle = '#4d4743'; x.font = `500 52px ${Fn}`; x.fillText(w.data.label, 512, 795);
    x.strokeStyle = '#4d4743'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(512, 1200); x.lineTo(512, 1110); x.moveTo(478, 1144); x.lineTo(512, 1110); x.lineTo(546, 1144); x.stroke();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };
  const GW = (WA - .008) * 2, GH = (WB - .008) * 2, clip = [new THREE.Plane(new THREE.Vector3(0, -1, 0), WY + WB)];
  for (const w of wins) {
    const g = new THREE.Group(); g.position.set(w.X, WY, SIDE); g.rotation.x = -TILT; jet.add(g);
    const sh = new THREE.Group(); sh.position.z = -.054; g.add(sh);
    const tex = print(w), gm = new THREE.MeshPhysicalMaterial({ color: '#f7f3ec', roughness: .4, clearcoat: .3, clippingPlanes: clip });
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(GW, GH * 1.02), new THREE.MeshStandardMaterial({ map: tex, roughness: .6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: .22, side: THREE.DoubleSide, clippingPlanes: clip }));
    const rail = new THREE.Mesh(new RoundedBoxGeometry(GW, .010, .005, 3, .002), gm); rail.position.set(0, -GH / 2 + .022, .003);
    const grip = new THREE.Mesh(new RoundedBoxGeometry(GW * .36, .013, .013, 4, .005), gm); grip.position.set(0, -GH / 2 + .026, .007); sh.add(sheet, rail, grip);
    // from further off the products are gone, so a lit cabin stands in
    const lit = new THREE.Mesh(new THREE.PlaneGeometry(WA * 2, WB * 2), new THREE.MeshBasicMaterial({ color: '#f3dfbf', transparent: true, opacity: 0 })); lit.position.z = -.07; g.add(lit);
    w.g3 = { sh, lit };
  }

  let W = 1, H = 1, Fpx = 1, scale = .42, slow = .01;
  const ratio = () => Math.min(devicePixelRatio, 2), at = new THREE.Vector3();
  const skySize = () => { out.setPixelRatio(scale * ratio()); out.setSize(W, Math.round(H * 1.5), false); };
  return {
    resize() {
      [W, H, Fpx] = size(); cab.setPixelRatio(ratio()); cab.setSize(W, H, false); skySize();
      U.res.value.set(W, H * 1.5); U.mid.value.set(W / 2, H * .72); U.unit.value = H * .8; eye.aspect = W / H; eye.updateProjectionMatrix();
    },
    render({ dt, clock, ex, ey, ez, ptr, q }) {
      closeU.value = cam.close;
      const wide = clamp((cam.d - 3) / 9);
      // the clouds, only when they can be seen
      const see = cam.d > 1.6 && q === 0; out.domElement.style.visibility = see ? '' : 'hidden';
      if (see) {
        slow = mix(slow, dt, .05); if (slow > .026 && scale > .22) { scale -= .07; slow = .012; skySize(); }
        U.T.value = clock * 1.3; U.look.value.set(ptr.x, -ptr.y); U.bank.value = Math.sin(clock * .23) * .014; out.render(skyScene, flat);
      }
      // the cabin behind the glass
      const zi = Fpx / (ez - IN.z); inside.style.visibility = cam.close > .4 ? '' : 'hidden';
      if (zi > 0) inside.style.transform = `translate(${(W / 2 + (IN.x0 - ex) * zi).toFixed(2)}px, ${(H / 2 - (WY + IN.h / 2 - ey) * zi).toFixed(2)}px) scale(${(zi * IN.w / inside.width).toFixed(4)})`;
      for (const w of wins) { w.g3.sh.position.y = w.p * GH * .93; w.g3.lit.material.opacity = clamp(1 - (cam.close - .4) * 2); w.g3.lit.visible = cam.close < .9; }

      beacon.material.color.set(clock % 1.3 < .12 ? '#ff8a70' : '#7a1409');
      jet.fanA.rotation.x = jet.fanB.rotation.x = clock * 9;
      jet.position.set(-cam.away * 75, Math.sin(clock * .7) * .16 * wide + cam.away * 7, 0);
      jet.rotation.set(Math.sin(clock * .5) * .012 * wide, 0, -cam.away * .08);
      jet.updateMatrixWorld(true); if (!sun.shadow.needsUpdate) sun.shadow.updateMatrices(sun);   // drawn once, but it moves with the plane
      const yaw = cam.yaw + ptr.x * .05 * wide, pitch = cam.pitch - ptr.y * .03 * wide;
      if (wide > 0 && q === 0) { eye.position.set(ex - Math.sin(yaw) * Math.cos(pitch) * cam.d, ey + Math.sin(pitch) * cam.d, cam.z + Math.cos(yaw) * Math.cos(pitch) * cam.d); eye.lookAt(at.set(ex, ey, cam.z)); }
      else { eye.position.set(ex, ey, ez); eye.rotation.set(0, 0, 0); }
      const reach = cam.close > .9 ? 2.6 : 400; if (eye.far !== reach) { eye.far = reach; eye.updateProjectionMatrix(); }   // close up, nothing beyond the near wall
      cab.domElement.style.visibility = q > .99 ? 'hidden' : '';
      if (q <= .99) cab.render(world, eye);
    },
  };
}

/* ───────── opened: the phone you flew in to becomes the top of the case study ───────── */
function sheetView({ reduce }) {
  const view = document.querySelector('.view'), sheet = view.querySelector('.view__sheet'), scroller = view.querySelector('.view__scroll');
  const slot = view.querySelector('.land__slot'), cs = view.querySelector('.cs'), world = document.querySelector('.world'), top = document.querySelector('.top');
  const words = document.querySelectorAll('.pane, .ride__phone');   // what steps aside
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
    const dx = r.left + r.width / 2 - (t.left + t.width / 2), dy = r.top + r.height / 2 - (t.top + t.height / 2), k = w.ph / t.height, tilt = -2;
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
