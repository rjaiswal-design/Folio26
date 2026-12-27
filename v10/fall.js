// V10 · the fall: a lake with green islands, seen from high above the clouds down to standing in front of one of them.
//
//   f runs 0 → 1 with the scroll (deck.js). The camera drops towards the middle island looking straight down, tilts up to
//   the horizon as the parachute opens, and stops at eye level. The portrait falls with it and lands in the grass.
//   Everything is made here: islands and blades of grass, water that mirrors the sky and the hills, and puffs of cloud.
import * as THREE from 'three';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const soft = (t) => t * t * (3 - 2 * t);
const span = (t, a, b) => clamp((t - a) / (b - a));
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const TOP = 140, NEAR = 7.6, BACK = 9, LAND = .93, HEAD = 1.75;      // metres, more or less: where the fall starts, and where it ends up
export const OPEN = .6, DOWN = LAND;

// the islands: the one we land on, the hills behind it, and all the others you only see from the air
const ISLES = [
  { x: 0, z: 0, r: 2.15, h: .5, flat: 3.2 }, { x: -10, z: -17, r: 7.2, h: 2.7 }, { x: 9.6, z: -19, r: 7.6, h: 2.5 }, { x: 21, z: -23, r: 7, h: 2.5 }, { x: -24, z: -22, r: 7, h: 2.2 }, { x: -8.4, z: -8.5, r: 1.7, h: .32 }, { x: 0, z: -44, r: 13, h: 2.6 },
];
for (let tries = 0; ISLES.length < 74 && tries < 900; tries++) {
  const a = rnd() * 6.283, d = 14 + 130 * Math.sqrt(rnd()), r = 2 + 9 * rnd() ** 2, x = Math.cos(a) * d, z = Math.sin(a) * d;
  if (ISLES.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + r) * 1.12) || (Math.abs(x) < 9 + r && z > -14 && z < 16 + r)) continue;
  ISLES.push({ x, z, r, h: r * (.16 + .16 * rnd()) });
}
ISLES.forEach((o, i) => { o.i = i; o.p = rnd() * 9; o.q = rnd() * 9; o.flat ??= 2; });
const shore = (o, a) => o.r * (1 + (i0(o) ? .045 : .13) * Math.sin(a * 2 + o.p) + (i0(o) ? .025 : .07) * Math.sin(a * 3 + o.q) + .02 * Math.sin(a * 7 + o.p));
const i0 = (o) => o.i === 0;
const rough = (x, z) => Math.sin(x * 1.7 + 1.3 * Math.sin(z * 1.1)) * Math.cos(z * 1.9 + Math.sin(x * .8)) * .5 + Math.sin(x * 4.1 + z * 2.3) * Math.cos(z * 4.7 - x) * .22;
const rise = (o, a, u) => { const x = Math.cos(a) * u * o.r, z = Math.sin(a) * u * o.r, k = i0(o) ? 1.5 : 5 / o.r; return o.h * (1 - u ** o.flat) * (1 + (i0(o) ? .24 : .34) * rough((x + o.p) * k, (z + o.q) * k)) - .06 * u ** 8; };

const SKY = `
  vec3 air(vec3 d){ float h = max(d.y, 0.); vec3 c = mix(vec3(.88,.955,.985), vec3(.52,.78,.965), smoothstep(0.,.16,h)); c = mix(c, vec3(.20,.54,.91), smoothstep(.12,.55,h)); return c; }
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }
  const vec3 SUN = vec3(.48,.70,.53);
  vec3 haze(vec3 c, float d){ return mix(c, vec3(.80,.915,.97), 1.-exp(-max(d-12.,0.)*.0042)); }`;

const breathe = () => new Promise((r) => setTimeout(r, 0));      // built in slices, so the page behind keeps moving
export async function fall({ canvas, small, face, hat }) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' }); gl.setClearColor('#dff0f8'); gl.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .1, 700); cam.rotation.order = 'YXZ'; scene.add(cam);
  const T = { value: 0 }, HIGH = { value: 1 }, flat = (o) => new THREE.ShaderMaterial(o);

  /* ── the sky ── */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), flat({
    side: THREE.BackSide, depthWrite: false, uniforms: { T },
    vertexShader: 'varying vec3 D; void main(){ D = position; gl_Position = projectionMatrix*viewMatrix*vec4(position + cameraPosition, 1.); }',
    fragmentShader: `precision highp float; varying vec3 D; uniform float T; ${SKY}
      void main(){ vec3 d = normalize(D), c = air(d); float a = atan(d.x, -d.z), h = d.y;
        // fair-weather clouds: a few soft heaps, flat underneath
        vec2 p = vec2(a*3.4 + T*.004, h*7.5); float big = fbm(p*vec2(.62,.8)+vec2(3.7,1.2)), n = fbm(p*2.1+vec2(T*.006,4.)), m = big*.75 + n*.42;
        float band = smoothstep(.015,.07,h)*smoothstep(.30,.13,h), k = smoothstep(.60,.74,m)*band;
        float lit = smoothstep(.48,.80, m + .16*(fbm(p*2.1+vec2(.16,.34)) - .5));
        c = mix(c, mix(vec3(.83,.90,.965), vec3(1.), lit), k*.96);
        gl_FragColor = vec4(c + (hash(gl_FragCoord.xy)-.5)/200., 1.); }`,
  })); sky.frustumCulled = false; sky.renderOrder = -2; scene.add(sky);

  /* ── the water: how far each spot is from land is worked out once, into a small map ── */
  const R = 160, N = 512, data = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++) { if (j % 32 === 0) await breathe(); for (let i = 0; i < N; i++) {
    const x = (i / (N - 1) * 2 - 1) * R, z = (j / (N - 1) * 2 - 1) * R; let d = 99;
    for (const o of ISLES) { const dx = x - o.x, dz = z - o.z, q = Math.hypot(dx, dz); if (q - o.r * 1.25 < d) d = Math.min(d, q - shore(o, Math.atan2(dz, dx))); }
    data[(j * N + i) * 4] = clamp(d / 12 + .25) * 255; data[(j * N + i) * 4 + 3] = 255;
  } }
  const map = new THREE.DataTexture(data, N, N); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  const near = ISLES.slice(0, 7), main = ISLES[0];
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), flat({
    uniforms: { T, map: { value: map }, isle: { value: near.map((o) => new THREE.Vector4(o.x, o.z, o.r, o.h)) }, wob: { value: new THREE.Vector2(main.p, main.q) }, ring: { value: 0 } },
    vertexShader: 'varying vec3 P; void main(){ P = position; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec3 P; uniform float T, ring; uniform sampler2D map; uniform vec4 isle[7]; uniform vec2 wob; ${SKY}
      float wave(vec2 p){ return vn(p*vec2(.9,2.3)+vec2(T*.35,T*.22))*.55 + vn(p*vec2(2.1,5.2)-vec2(T*.5,-T*.3))*.28 + vn(p*vec2(5.5,12.)+vec2(T*.7,T*.9))*.13; }
      void main(){ vec3 V = P - cameraPosition; float dist = length(V); vec3 E = V/dist; vec2 p = P.xz;
        float sd = 12.*(texture2D(map, p/${(2 * R).toFixed(1)}+.5).r-.25); if (abs(p.x) > ${R - 2}. || abs(p.y) > ${R - 2}.) sd = 9.;
        float a = atan(p.y, p.x), sd0 = length(p) - ${main.r}*(1.+.045*sin(a*2.+wob.x)+.025*sin(a*3.+wob.y)+.02*sin(a*7.+wob.x)); if (length(p) < 6.) sd = mix(sd0, sd, smoothstep(4.,6.,length(p)));
        float e = .012+dist*.0016, w = wave(p), amp = .085/(1.+dist*.05);
        vec3 N = normalize(vec3((w-wave(p+vec2(e,0.)))/e*amp, 1., (w-wave(p+vec2(0.,e)))/e*amp));
        float shallow = exp(-max(sd,0.)/1.5), mid = exp(-max(sd,0.)/6.);
        vec3 body = mix(vec3(.22,.62,.76), vec3(.38,.78,.83), mid); body = mix(body, vec3(.62,.89,.83), shallow*.85); body *= .93 + .14*fbm(p*.22+T*.01);
        vec3 r = reflect(E, N); r.y = abs(r.y); vec3 m = air(normalize(vec3(r.x, r.y*.9+.02, r.z)));
        for (int i = 0; i < 7; i++) {      // the hills, upside down
          vec3 c = vec3(isle[i].x,0.,isle[i].y), q = vec3(isle[i].z*.96, isle[i].w*1.1+.06, isle[i].z*.96), o = (P-c)/q, d = r/q; float A = dot(d,d), B = dot(o,d), C = dot(o,o)-1., D = B*B-A*C;
          if (D > 0. && -B > 0.) { float h = clamp((o.y + d.y*((-B-sqrt(D))/A)), 0., 1.); m = mix(m, mix(vec3(.30,.55,.36), vec3(.55,.74,.38), h), smoothstep(0.,.06*A,D)*.55); }
        }
        float fr = .035+.965*pow(1.-max(dot(-E,N),0.),5.); vec3 c = mix(body, m, clamp(fr*1.05+.05,0.,1.));
        c += vec3(1.,.98,.9)*pow(max(dot(reflect(E, normalize(N*vec3(2.2,1.,2.2))), SUN),0.), 420.)*1.4;
        c += vec3(1.)*smoothstep(.66,.80,w)*.20*exp(-dist*.05);
        float foam = smoothstep(.10+.05*sin(T*.9+a*3.), .0, sd-.02-.05*vn(p*5.+T*.3)) ; c = mix(c, vec3(.95,.99,.98), foam*.75*exp(-dist*.02));
        // the splash of air as somebody lands
        float rr = length(p)-2.2-ring*3.4; c += vec3(.5)*exp(-rr*rr*9.)*step(.001,ring)*(1.-ring);
        gl_FragColor = vec4(haze(c, dist), 1.); }`,
  })); water.frustumCulled = false; scene.add(water);

  /* ── the land ── */
  { const pos = [], idx = [], A = 72, U = 22, AO = [];
    for (const o of ISLES) {
      const b = pos.length / 3; for (let u = 0; u <= U; u++) for (let a = 0; a < A; a++) { const t = a / A * 6.28319, k = (u / U) ** .8 * 1.03, s = shore(o, t) * k; pos.push(o.x + Math.cos(t) * s, rise(o, t, k), o.z + Math.sin(t) * s); AO.push(i0(o) ? 1 : 0); }
      for (let u = 0; u < U; u++) for (let a = 0; a < A; a++) { const p = b + u * A + a, q = b + u * A + (a + 1) % A; idx.push(p, q, p + A, q, q + A, p + A); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, flat({ vertexShader: 'varying vec3 P, Nn; void main(){ P = position; Nn = normal; gl_Position = projectionMatrix*viewMatrix*vec4(position,1.); }',
      side: THREE.DoubleSide, fragmentShader: `precision highp float; varying vec3 P, Nn; ${SKY}
      void main(){ vec3 N = normalize(Nn); if (N.y < 0.) N = -N; float d = length(P-cameraPosition), n = fbm(P.xz*1.4), f = vn(P.xz*9.)*.6+vn(P.xz*23.)*.4;
        N = normalize(N + vec3(vn(P.xz*7.)-.5, 0., vn(P.zx*7.+5.)-.5)*.55); float l = .42+.72*max(dot(N,SUN),0.);
        vec3 c = mix(vec3(.20,.37,.085), vec3(.52,.66,.17), smoothstep(.25,.75,n*.55+f*.5)); c *= l*(.72+.5*f);
        c = mix(vec3(.80,.80,.62), c, smoothstep(-.005,.06,P.y - .02*f));
        gl_FragColor = vec4(haze(c, d), 1.); }` })));
  }

  await breathe();
  /* ── the grass: one blade, many thousands of times ── */
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.72, .5, 0, .72, .5, 0, 0, 1, 0], 3)); blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const meadow = (list) => {
    const g = new THREE.InstancedBufferGeometry(), at = [], sh = [], up = []; g.index = blade.index; g.setAttribute('position', blade.attributes.position);
    for (const [o, count, tall, wide] of list) for (let i = 0; i < count; i++) {
      const a = rnd() * 6.28319, u = Math.sqrt(rnd()) * .995, s = shore(o, a) * u, x = o.x + Math.cos(a) * s, z = o.z + Math.sin(a) * s, y = rise(o, a, u); if (!i0(o) && z < o.z - o.r * .35) continue;      // not on the far side
      const e = .02, dx = (rise(o, a, u + e) - rise(o, a, u - e < 0 ? 0 : u - e)) / (2 * e * o.r), clump = .65 + .7 * (rough(x * 2.3 + 4, z * 2.3) * .5 + .5);
      at.push(x, y - .012, z, rnd() * 6.28319); sh.push(tall * (.55 + .75 * rnd()) * clump, wide * (.7 + .6 * rnd()), rnd(), rnd() * 6.28); up.push(-Math.cos(a) * dx, 1, -Math.sin(a) * dx);
    }
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('sh', new THREE.InstancedBufferAttribute(new Float32Array(sh), 4)); g.setAttribute('up', new THREE.InstancedBufferAttribute(new Float32Array(up), 3)); g.instanceCount = at.length / 4;
    const m = new THREE.Mesh(g, flat({ side: THREE.DoubleSide, uniforms: { T, press: { value: 0 } },
      vertexShader: `attribute vec4 at, sh; attribute vec3 up; uniform float T, press; varying float H, K; varying vec3 P, Nn;
        void main(){ H = position.y; K = sh.z; Nn = normalize(up); float c = cos(at.w), s = sin(at.w), h = sh.x;
          float d = length(at.xz), near = press*exp(-d*d*2.6)*step(d,3.); h *= 1.-.35*near;
          vec3 q = vec3(position.x*sh.y*c, H*h, position.x*sh.y*s);
          float gust = sin(T*1.5+at.x*1.1+at.z*.7)*.5+sin(T*2.7+sh.w)*.3; vec2 lean = vec2(-s,c)*(.30+.35*sh.z) + vec2(.20,.05)*gust; lean += normalize(at.xz+.0001)*near*1.1;
          q.xz += lean*H*H*h; q += Nn*vec3(1.,0.,1.)*H*h*.6; P = at.xyz+q; gl_Position = projectionMatrix*viewMatrix*vec4(P,1.); }`,
      fragmentShader: `precision highp float; varying float H, K; varying vec3 P, Nn; ${SKY}
        void main(){ float d = length(P-cameraPosition), l = .55+.62*max(dot(normalize(Nn),SUN),0.), n = vn(P.xz*1.6);
          vec3 c = mix(vec3(.17,.31,.06), mix(vec3(.40,.59,.12), vec3(.70,.81,.28), K*.7+n*.35), smoothstep(-.05,.95,H)); c *= l; c += vec3(.16,.17,.04)*H*H*K;
          gl_FragColor = vec4(haze(c, d), 1.); }` })); m.frustumCulled = false; scene.add(m); return m;
  };
  const q = small ? .5 : 1, lawn = meadow([[main, 52000 * q, .17, .0085]]);
  for (const i of [1, 2, 3, 4]) { await breathe(); meadow([[ISLES[i], 17000 * q, .25, .034]]); }
  await breathe(); meadow([[ISLES[5], 5000 * q, .20, .018]]);

  /* ── a few sprigs standing up out of the grass ── */
  { const leaf = new THREE.Shape(); leaf.moveTo(0, 0); leaf.quadraticCurveTo(.34, .4, 0, 1); leaf.quadraticCurveTo(-.34, .4, 0, 0);
    const lg = new THREE.ShapeGeometry(leaf, 5), M = [], C = [], m4 = new THREE.Matrix4(), qn = new THREE.Quaternion(), eu = new THREE.Euler(), stems = [];
    const spots = [[-1.45, .35, .95, -.22], [-1.2, -.4, 1.25, -.3], [-1.65, -.15, .6, -.35], [1.35, -.25, .85, .22], [1.6, .25, .6, .3], [1.15, -.7, 1.05, .12], [-.9, -1.0, .8, -.1]];
    for (const [x, z, tall, lean] of spots) {
      const u = Math.hypot(x, z) / main.r, y = rise(main, Math.atan2(z, x), u), at = (t) => new THREE.Vector3(x + lean * t * t * tall * 1.3, y + tall * t, z + .06 * Math.sin(t * 5));
      stems.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([0, .25, .5, .75, 1].map(at)), 14, .006, 5));
      for (let i = 0; i < 26; i++) { const t = .18 + .82 * i / 25, sd = i % 2 ? 1 : -1, s = (.07 + .10 * Math.sin(Math.PI * (1 - t * .75))) * (.8 + .4 * rnd()); eu.set((rnd() - .5) * .9, (rnd() - .5) * 1.6, -sd * (1.05 - .5 * t) - lean * t, 'YXZ'); M.push(m4.compose(at(t), qn.setFromEuler(eu), new THREE.Vector3(s * .8, s, s)).clone()); C.push(new THREE.Color().setHSL(.245 + .035 * rnd(), .62, .15 + .13 * rnd())); }
    }
    const lm = new THREE.InstancedMesh(lg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), M.length); M.forEach((m, i) => { lm.setMatrixAt(i, m); lm.setColorAt(i, C[i]); }); scene.add(lm);
    for (const s of stems) scene.add(new THREE.Mesh(s, new THREE.MeshBasicMaterial({ color: '#5f7f2c' })));
    // lily pads
    const pad = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28, .35, 5.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#6fae52' }), 11);
    [[-2.9, 1.3, .13], [-2.65, 1.5, .09], [2.8, 1.9, .10], [3.4, .3, .13], [-3.9, .1, .11], [1.7, 3.3, .12], [-1.6, 3.4, .10], [-1.35, 3.55, .07], [3.9, 2.6, .14], [-4.6, 2.3, .15], [4.7, -1.2, .16]].forEach(([x, z, s], i) => pad.setMatrixAt(i, m4.compose(new THREE.Vector3(x, .012, z), qn.setFromEuler(eu.set(0, i * 1.7, 0)), new THREE.Vector3(s, 1, s)).clone())); scene.add(pad);
  }

  /* ── clouds to fall through ── */
  const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 90; i++) { const a = rnd() * 6.28, d = 78 * Math.sqrt(rnd()), r = 22 + 34 * rnd() * (1 - d / 120), px = 128 + Math.cos(a) * d, py = 132 + Math.sin(a) * d * .72, g = x.createRadialGradient(px, py, 0, px, py, r), v = Math.round(mix(255, 226, clamp((py - 90) / 110))); g.addColorStop(0, `rgba(${v},${v + 4 > 255 ? 255 : v + 4},255,.30)`); g.addColorStop(1, `rgba(${v},${v},255,0)`); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    const t = new THREE.CanvasTexture(c); return t; })();
  { const L = []; for (let i = 0; i < 74; i++) { const deep = i < 40, y = deep ? 92 + 46 * rnd() : 24 + 66 * rnd(), a = rnd() * 6.28, d = (deep ? 30 : 34) * Math.sqrt(rnd()) + (deep ? 0 : 9); L.push([Math.cos(a) * d, y, Math.sin(a) * d, (deep ? 30 : 19) * (.7 + .7 * rnd()), rnd() * 6.28]); }
    L.sort((a, b) => a[1] - b[1]); const g = new THREE.InstancedBufferGeometry(), pl = new THREE.PlaneGeometry(1, 1); g.index = pl.index; g.setAttribute('position', pl.attributes.position); g.setAttribute('uv', pl.attributes.uv);
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((l) => l.slice(0, 4))), 4)); g.setAttribute('turn', new THREE.InstancedBufferAttribute(new Float32Array(L.map((l) => l[4])), 1)); g.instanceCount = L.length;
    const m = new THREE.Mesh(g, flat({ transparent: true, depthWrite: false, uniforms: { map: { value: puffTex }, high: HIGH },
      vertexShader: 'attribute vec4 at; attribute float turn; varying vec2 u; varying float A, S; void main(){ u = uv; S = turn*7.; vec4 v = viewMatrix*vec4(at.xyz,1.); float c = cos(turn), s = sin(turn); v.xy += mat2(c,s,-s,c)*position.xy*at.w; A = smoothstep(1.5,13.,-v.z)*(1.-smoothstep(90.,150.,-v.z)); gl_Position = projectionMatrix*v; }',
      fragmentShader: 'precision highp float; uniform sampler2D map; uniform float high; varying vec2 u; varying float A, S; ' + SKY + ' void main(){ vec4 c = texture2D(map,u); float n = fbm(u*4.5+S), m = fbm(u*11.+S); float a = smoothstep(.30,1.05, c.a*1.05 + (n-.5)*1.15 + (m-.5)*.3)*smoothstep(0.,.35,c.a); gl_FragColor = vec4(mix(vec3(.87,.92,.98), vec3(1.), smoothstep(.35,.7,n+c.a*.15)), a*A*.95*high); }' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }

  /* ── who is falling: the portrait and the hat, as one picture ── */
  const pic = document.createElement('canvas'); pic.width = 1000; pic.height = 1057; const pen = pic.getContext('2d'), tex = new THREE.CanvasTexture(pic); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const snap = () => { if (!face.naturalWidth) return; const z = Math.max(546 / face.naturalWidth, 791 / face.naturalHeight), w = 546 / z, h = 791 / z; pen.clearRect(0, 0, 1000, 1057); pen.drawImage(face, (face.naturalWidth - w) / 2, face.naturalHeight - h, w, h, 227, 266, 546, 791); pen.drawImage(hat, 0, 0, 1000, 760); tex.needsUpdate = true; };
  const tall = HEAD * 1057 / 880, who = new THREE.Mesh(new THREE.PlaneGeometry(tall * 1000 / 1057, tall).translate(0, tall / 2, 0), new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: .03 })); who.renderOrder = 4; scene.add(who);

  /* ── the parachute ── */
  const chute = new THREE.Group(); scene.add(chute); const GORES = 14, cloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true });
  { const pos = [], col = [], idx = [], A = GORES * 8, V = 16, red = new THREE.Color('#e5342a'), white = new THREE.Color('#ffffff'), rim = [];
    const pt = (a, v) => { const g = Math.abs(Math.sin(a / A * GORES * Math.PI)), t = a / A * 6.28319, th = v * 1.42, r = 1.55 * Math.sin(th) * (1 + .055 * g * v), y = 1.12 * Math.cos(th) + .10 * g * v ** 4; return [Math.cos(t) * r, y, Math.sin(t) * r]; };
    for (let a = 0; a < A; a++) { const c = Math.floor(a / 8) % 2 ? red : white, b = pos.length / 3; for (let v = 0; v <= V; v++) { pos.push(...pt(a, .03 + .97 * v / V), ...pt(a + 1, .03 + .97 * v / V)); col.push(...c, ...c); } for (let v = 0; v < V; v++) { const p = b + v * 2; idx.push(p, p + 1, p + 2, p + 1, p + 3, p + 2); } if (a % 8 === 0) rim.push(pt(a, 1)); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); chute.add(new THREE.Mesh(g, cloth));
    const line = []; rim.forEach(([x, y, z]) => line.push(x, y, z, Math.sign(x) * .22, -1.55, .02)); const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(line, 3)); chute.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .8 })));
  }
  chute.traverse((m) => { m.renderOrder = 3; }); const strings = chute.children[1].material;
  scene.add(new THREE.HemisphereLight('#ffffff', '#9fc3dd', 2.3)); const sun = new THREE.DirectionalLight('#fff4e0', 1.9); sun.position.set(4.8, 7, 5.3); scene.add(sun);

  let W = 1, H = 1, ratio = 1, slow = .012, shift = .4; const v = new THREE.Vector3(), w = new THREE.Vector3(), roll = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  return {
    resize(a, b) { W = a; H = b; const asp = W / H; ratio = Math.min(devicePixelRatio, small ? 2 : 1.75); gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = asp; cam.fov = 2 * Math.atan(Math.max(Math.tan(17.5 * Math.PI / 180), .295 / asp)) * 180 / Math.PI; shift = asp < 1 ? .30 : .4; snap(); },
    snap,
    // get everything ready while nothing is moving, so the fall starts without a hitch
    async warm() { snap(); await gl.compileAsync(scene, cam); await breathe(); this.draw({ f: .3, clock: 0, dt: .016, ptr: { x: 0, y: 0 } }); this.draw({ f: 1, clock: 0, dt: .016, ptr: { x: 0, y: 0 } }); },
    // it returns where the portrait is on the screen
    draw({ f, clock, dt, ptr }) {
      slow = mix(slow, dt, .05); if (slow > .027 && ratio > .8) { ratio *= .84; slow = .012; gl.setPixelRatio(ratio); gl.setSize(W, H, false); }
      // the camera stays with whoever is falling: from above at first, swinging round to eye level
      T.value = clock; const a = span(f, 0, LAND), alt = TOP * (1 - a) ** 2.6, tilt = ease(span(f, .38, .88)), still = 1 - tilt, land = span(f, LAND, LAND + .05), sink = 1 - a, come = 1 - (1 - span(f, .05, .30)) ** 3;
      HIGH.value = 1 - soft(span(f, .52, .74));      // the clouds we fell through don't hang over the ending
      const pitch = mix(-1.5, 0, tilt), yaw = (1 - soft(span(f, 0, .88))) * 1.7, back = mix(NEAR, BACK, tilt), base = rise(main, .3, .1) + .03;
      w.set(Math.sin(clock * .9) * .3 * Math.min(1, sink * 3) * tilt, base + alt, 0); const cy = base + HEAD / 2 + alt;
      cam.rotation.set(pitch + ptr.y * -.012, yaw - ptr.x * .015, Math.sin(clock * .7) * .05 * still);
      cam.position.set(Math.sin(yaw) * Math.cos(pitch) * back + ptr.x * .22 * tilt, cy - Math.sin(pitch) * back - ptr.y * .08 * tilt, Math.cos(yaw) * Math.cos(pitch) * back);
      cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] = shift * tilt; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();

      // in from the top of the screen, floating a little, then down onto the grass
      const free = 1 - soft(span(f, OPEN - .05, OPEN + .1));
      v.set((Math.sin(clock * 1.1) * .16) * free + mix(.7, 0, come), mix(4.4, 0, come) + Math.sin(clock * 1.7) * .08 * free, 0).applyQuaternion(cam.quaternion); w.add(v);
      v.set(0, 1, 0).applyQuaternion(cam.quaternion).multiplyScalar(-HEAD / 2); who.position.copy(w).add(v); who.position.y += HEAD / 2 + .10 * Math.sin(land * Math.PI * 2) * (1 - land);
      const wobble = (Math.sin(clock * 2.3) * .10 + Math.sin(clock * 3.7) * .05) * free + mix(-.35, 0, come) + Math.sin(clock * 1.2) * .09 * Math.min(1, sink * 3) * (1 - free) + Math.sin(clock * .9) * .012;
      who.quaternion.copy(cam.quaternion).multiply(roll.setFromAxisAngle(Z, wobble)); const squash = Math.sin(clamp(land * 1.6) * Math.PI) * .06; who.scale.set(1 + squash, 1 - squash, 1); who.visible = f > .04;

      const open = span(f, OPEN, OPEN + .10), pop = open === 1 ? 1 : 1 - Math.exp(-6 * open) * Math.cos(open * 8), away = span(f, LAND - .005, 1), lift = HEAD + 1.42;
      chute.visible = open > 0 && away < 1; chute.position.copy(who.position).add(v.set(0, HEAD * .5, 0).applyQuaternion(cam.quaternion)); chute.position.y += lift - HEAD * .5; chute.rotation.set(Math.sin(clock * 1.1) * .05, clock * .08, wobble * .9 - away * .9); chute.position.x += away ** 1.5 * 9; chute.position.y += Math.sin(away * 1.6) * 1.6; chute.position.z -= away * 7;
      const s = Math.max(.001, pop); chute.scale.set(s * (1 - .3 * away), mix(1.5, 1, Math.min(1, pop)) * (1 - .35 * away), s); cloth.opacity = 1 - span(away, .55, 1); strings.opacity = .8 * (1 - span(away, 0, .3));
      lawn.material.uniforms.press.value = land; water.material.uniforms.ring.value = span(f, LAND, 1) % 1;
      gl.render(scene, cam);
      v.copy(who.position).project(cam); w.set(0, HEAD, 0).applyQuaternion(cam.quaternion).add(who.position).project(cam); return { x: (v.x + 1) / 2 * W, y: (1 - (v.y + w.y) / 2) / 2 * H, h: (w.y - v.y) / 2 * H };
    },
  };
}
