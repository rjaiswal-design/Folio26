// V11 · everything on the other side of the glass, in one 3D scene:
//
//   up there    a deep blue sky, heaps of cumulus going by (tools/clouds.html), the wing, and a fried egg flying alongside like a
//               saucer with Saksham on it (tools/people.py)
//   down here   a grass field that runs past, slows and stops where somebody sits at a desk with an old computer
//
//   draw() is told how far along everything is (deck.js); the only thing that runs by itself is the wind.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const soft = (t) => t * t * (3 - 2 * t);
export const LENS = 1.6, EYE = 2.5;      // the same lens as the cabin's; and how high the eye is once we've landed
const breathe = () => new Promise((r) => setTimeout(r, 0));
let seed = 21; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

const NOISE = `
  float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }`;
// the field: flat where the desk is, then one long hill to the top of the picture
const HILL = 'float hill(float x, float z){ float d = max(-z-21., 0.); return 38.5*(1.-exp(-d*d/4400.)) + .5*sin(x*.021+1.)*smoothstep(0.,60.,d) + .10*sin(x*.31+z*.17)*sin(z*.23+1.); }';
const hill = (x, z) => { const d = Math.max(-z - 21, 0), k = clamp(d / 60); return 38.5 * (1 - Math.exp(-d * d / 4400)) + .5 * Math.sin(x * .021 + 1) * k * k * (3 - 2 * k) + .1 * Math.sin(x * .31 + z * .17) * Math.sin(z * .23 + 1); };
const FIELD = `
  // shade under the desk, long and soft, to the right
  float shade(vec2 p){ vec2 a = (p-vec2(.62,-15.05))/vec2(1.9,.42), b = (p-vec2(-.05,-14.9))/vec2(1.05,.48); return 1.-.42*exp(-dot(a,a)*1.3)-.40*exp(-dot(b,b)*1.5); }
  vec3 green(vec2 p, float d, float fast){
    float far = smoothstep(14.,70.,d), long_ = fbm(vec2(p.x*.055,p.y*.30)), roll = fbm(vec2(p.x*.16+9.,p.y*.62)), clump = fbm(p*vec2(.9,1.7));
    vec3 c = mix(vec3(.262,.378,.165), vec3(.415,.520,.222), smoothstep(.28,.72,long_*.55+roll*.45)); c = mix(c, vec3(.545,.590,.275), smoothstep(.52,.80,roll)*.45);
    c *= mix(.80+.42*clump, 1., .5*fast); c = mix(c, vec3(.415,.480,.215)*(.86+.28*roll), far*.55); return c; }`;

export async function outside(sec) {
  const canvas = document.createElement('canvas'); canvas.className = 'outside'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.setClearColor('#2f78b4');
  const scene = new THREE.Scene(), eye = new THREE.PerspectiveCamera(2 * Math.atan(.5 / LENS) * 180 / Math.PI, 1, .1, 900), high = new THREE.Group(), low = new THREE.Group(); scene.add(high, low);
  const T = { value: 0 }, WARM = { value: 0 }, mat = (o) => new THREE.ShaderMaterial(o);
  const load = (url) => new THREE.TextureLoader().loadAsync(new URL(url, import.meta.url).href);
  const person = async (name) => {
    const b = await (await fetch(new URL(`assets/${name}.bin`, import.meta.url))).arrayBuffer(), [v, i] = new Uint32Array(b, 0, 2), g = new THREE.BufferGeometry(); let o = 8;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(b, o, v * 3), 3)); o += v * 12; g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(b, o, v * 4), 4, true)); o += v * 4; g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(b, o, v * 4), 4, true)); o += v * 4; g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, i), 1)); return g;
  };
  const [heaps, walker, sitter] = await Promise.all([load('assets/clouds.webp'), person('walker'), person('sitter')]); heaps.anisotropy = 4; heaps.colorSpace = THREE.NoColorSpace; heaps.premultiplyAlpha = true; heaps.needsUpdate = true;

  /* ───────── sky ───────── */
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ depthTest: false, depthWrite: false, uniforms: { WARM, inv: { value: new THREE.Matrix4() } },
    vertexShader: 'varying vec4 F; uniform mat4 inv; void main(){ F = inv*vec4(position.xy, 1., 1.); gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `precision highp float; varying vec4 F; uniform float WARM; ${NOISE} void main(){ vec3 d = normalize(F.xyz/F.w); float h = d.y;
      vec3 c = mix(vec3(.60,.76,.88), vec3(.235,.535,.775), smoothstep(-.16,.05,h)); c = mix(c, vec3(.115,.385,.640), smoothstep(.0,.30,h));
      vec3 w = mix(vec3(.945,.890,.745), vec3(.925,.862,.690), smoothstep(0.,.30,h)); gl_FragColor = vec4(mix(c, w, WARM) + (hash(gl_FragCoord.xy)-.5)/190., 1.); }` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  /* ───────── clouds: far ones slow, near ones fast, each wrapping round where nobody sees ───────── */
  const L = []; const put = (n, z0, z1, y0, y1, s0, s1) => { for (let i = 0; i < n; i++) { const z = mix(z0, z1, (i + rnd()) / n), s = mix(s0, s1, rnd()); L.push({ x: rnd(), y: mix(y0, y1, rnd()), z, s, id: Math.floor(rnd() * 8), flip: rnd() < .5 ? -1 : 1 }); } };
  put(24, 640, 340, -98, -80, 80, 130);      // the bank along the horizon
  put(30, 340, 110, -84, -62, 55, 92);        // the floor of cloud
  put(5, 330, 200, -66, -44, 78, 112);         // towers, up to eye level
  put(4, 90, 56, -26, -19, 14, 24);           // and close by
  put(3, 260, 200, 34, 52, 26, 44);
  L.sort((a, b) => b.z - a.z); const drift = new THREE.InstancedBufferGeometry(), card = new THREE.PlaneGeometry(1, 1); drift.index = card.index; drift.setAttribute('position', card.attributes.position); drift.setAttribute('uv', card.attributes.uv);
  drift.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((c) => [c.x, c.y, -c.z, c.s])), 4)); drift.setAttribute('kind', new THREE.InstancedBufferAttribute(new Float32Array(L.flatMap((c) => [c.id, c.flip])), 2)); drift.instanceCount = L.length;
  const gone = { value: 0 }, sink = { value: 0 }, wide = { value: 1 }, clouds = new THREE.Mesh(drift, mat({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: heaps }, gone, sink, wide, WARM },
    vertexShader: 'attribute vec4 at; attribute vec2 kind; uniform float gone, sink, wide; varying vec2 u; varying float D, V; void main(){ u = (vec2(uv.x*kind.y+.5*(1.-kind.y), uv.y)*.992+.004+vec2(mod(kind.x,4.), floor(kind.x/4.)))/vec2(4.,2.); D = -at.z; V = uv.y; float l = (D*.3125*wide+at.w*.62)*2.*1.25; float x = mod(at.x*l*7.31 - gone, l)-l*.5; gl_Position = projectionMatrix*viewMatrix*vec4(x+position.x*at.w*1.35, at.y+sink+(position.y+.5)*at.w*.80, at.z, 1.); }',
    fragmentShader: `precision highp float; uniform sampler2D map; uniform float WARM; varying vec2 u; varying float D, V; void main(){ vec4 c = texture2D(map, u, -.4); vec3 air = mix(vec3(.60,.76,.88), vec3(.945,.89,.745), WARM); float h = 1.-exp(-max(D-60.,0.)*.0019); c.rgb = mix(c.rgb, air*c.a, h*(.85-.35*V)); c *= smoothstep(26.,44.,D); gl_FragColor = c; }` })); clouds.frustumCulled = false; clouds.renderOrder = -5; high.add(clouds);

  /* ───────── light, and something for shiny things to mirror ───────── */
  { const s = new THREE.Scene(), p = new THREE.PMREMGenerator(gl); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), mat({ side: THREE.BackSide, vertexShader: 'varying vec3 D; void main(){ D = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 D; void main(){ vec3 d = normalize(D); vec3 c = mix(vec3(.80,.86,.92), vec3(.22,.46,.78), smoothstep(-.02,.5,d.y)); c = mix(c, vec3(.74,.78,.84), smoothstep(.0,-.25,d.y)); c += vec3(9.,8.2,7.)*smoothstep(.965,.985,dot(d, normalize(vec3(.55,.68,.50)))); gl_FragColor = vec4(c, 1.); }' }))); scene.environment = p.fromScene(s, .01).texture; scene.environmentIntensity = .55; p.dispose(); }
  const sun = new THREE.DirectionalLight('#fff1dc', 2.7), fill = new THREE.HemisphereLight('#cfe2f7', '#a99f90', .55); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; sun.shadow.radius = 4; Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 22 }); scene.add(sun, sun.target, fill);
  // the figures carry their own colours, and how tucked away each spot is
  const cloth = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: 0 }); m.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb *= pow(vColor.rgb, vec3(2.2))*mix(.35, 1., vColor.a);'); }; return m; };
  const add = (g, m, into, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; };

  /* ───────── the egg ───────── */
  const egg = new THREE.Group(), saucer = new THREE.Group(); egg.add(saucer); high.add(egg);
  const rim = (a) => 2.10 * (1 + .075 * Math.sin(a * 2 + .6) + .045 * Math.sin(a * 3 + 2.1) + .022 * Math.sin(a * 5 + 1) + .012 * Math.sin(a * 9) + .007 * Math.sin(a * 23 + 2) + .005 * Math.sin(a * 41));
  const lumps = (x, z) => Math.sin(x * 9 + 2 * Math.sin(z * 5)) * Math.sin(z * 8.3 + 1.7 * Math.sin(x * 6)) * .5 + Math.sin(x * 19 + z * 7) * Math.sin(z * 17 - x * 5) * .3;
  const top = (r, a, x, z) => { const e = Math.max(0, (r - .80) / .20); return .075 + .035 * Math.exp(-(((r * 2.1 - .85) / .22) ** 2)) - .20 * r ** 2.2 + .07 * Math.sin(a * 2 + 1.2) * r * r + .035 * Math.sin(a * 5) * r ** 4 + lumps(x, z) * (.006 + .034 * e * (1 - e * .55)) + .035 * Math.sin(Math.PI * Math.min(1, e)) ; };
  { const pos = [], col = [], idx = [], A = 360, U = 70, white = [.80, .785, .745], gold = [.80, .42, .07], burnt = [.30, .12, .02];
    for (let side = 0; side < 2; side++) for (let u = 0; u <= U; u++) for (let a = 0; a < A; a++) { const t = a / A * 6.28319, r = side ? 1 - (u / U) * .72 : (u / U) ** .85, R = rim(t) * r, x = Math.cos(t) * R, z = Math.sin(t) * R * .92, y = top(r, t, x, z), e = clamp((r - .93) / .07);
      const thick = .012 + .085 * (1 - ((1 - Math.min(1, (1 - r) / .16)) ** 2)); pos.push(x, side ? y - thick - .012 : y - .02 * e ** 3, z);
      const n = .5 + .5 * Math.sin(t * 31 + 3 * Math.sin(t * 7)), k = side ? clamp(1.15 - (1 - r) * 5 + n * .25) : clamp(e ** 5 * (.35 + .9 * n)), q = side ? clamp(1 - (1 - r) * 16) * n * .8 : 0, spot = side ? 0 : Math.max(0, lumps(x * .55 + 4, z * .55) - .42) * .9 * clamp((r - .5) * 3);
      col.push(...[0, 1, 2].map((i) => mix(mix(white[i], gold[i], clamp(k + spot)), burnt[i], q))); }
    for (let side = 0; side < 2; side++) for (let u = 0; u < U; u++) for (let a = 0; a < A; a++) { const o = side * (U + 1) * A, p = o + u * A + a, q = o + u * A + (a + 1) % A; idx.push(p, q, p + A, q, q + A, p + A); } for (let a = 0; a < A; a++) { const p = U * A + a, q = U * A + (a + 1) % A, r = (U + 1) * A + a, s = (U + 1) * A + (a + 1) % A; idx.push(p, q, r, q, s, r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
    add(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .42, clearcoat: .55, clearcoatRoughness: .28 }), saucer); }
  const yolk = (c, e) => new THREE.MeshPhysicalMaterial({ color: c, emissive: e, emissiveIntensity: .35, roughness: .26, clearcoat: 1, clearcoatRoughness: .07 }), ball = new THREE.SphereGeometry(1, 72, 48);
  add(ball, yolk('#ff8a0c', '#d23c00'), saucer, .16, .04, -.42).scale.set(.80, .47, .66); add(ball, yolk('#ffab14', '#b45400'), saucer, .06, -.06, -.1).scale.set(.84, .74, .80);
  const me = add(walker, cloth(), saucer, -.10, .105, .66); me.rotation.y = -.10; me.scale.setScalar(1.02);

  /* ───────── the wing ───────── */
  const wing = new THREE.Group(); scene.add(wing);
  { const skin = document.createElement('canvas'); skin.width = 1024; skin.height = 2048; const x = skin.getContext('2d'); x.fillStyle = '#dfe3ea'; x.fillRect(0, 0, 1024, 2048); for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${rnd() < .5 ? '255,255,255' : '90,105,130'},.03)`; x.fillRect(rnd() * 1024, rnd() * 2048, 2 + rnd() * 5, 30 + rnd() * 160); }
    x.strokeStyle = 'rgba(58,68,86,.75)'; x.lineWidth = 3; const line = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }; line([330, 0], [330, 2048]); line([720, 0], [720, 2048]); for (const y of [240, 620, 1010, 1390, 1740]) line([0, y], [330, y]); line([330, 860], [720, 860]); line([330, 1500], [720, 1500]); x.lineWidth = 1.5; x.strokeStyle = 'rgba(58,68,86,.35)'; for (let y = 60; y < 2048; y += 118) line([330, y], [720, y]);
    x.fillStyle = 'rgba(40,48,62,.35)'; for (let y = 0; y < 2048; y += 15) { x.fillRect(343, y, 2, 2); x.fillRect(707, y, 2, 2); } const m = new THREE.CanvasTexture(skin); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 8;
    const pos = [], uv = [], idx = [], S = 40, C = 48; for (let s = 0; s <= S; s++) { const t = s / S, z = mix(-1.5, -26, t), chord = mix(5.2, 1.25, t ** .9), back = mix(-.1, -7.4, t), y = mix(-3.0, -3.0, t) + .30 * t * t; for (let c = 0; c <= C; c++) { const a = c / C * 6.28319, k = (1 - Math.cos(a)) / 2, th = .11 * chord * (Math.sqrt(k) * 1.4 - 1.2 * k - .2 * k * k * k), up = a < Math.PI ? 1 : -.7; pos.push(back - k * chord + chord * .62, y + th * up, z); uv.push(1 - k, t); } }
    for (let s = 0; s < S; s++) for (let c = 0; c < C; c++) { const p = s * (C + 1) + c; idx.push(p, p + 1, p + C + 1, p + 1, p + C + 2, p + C + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const o = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: m, side: THREE.DoubleSide, roughness: .42, metalness: .12 })); wing.add(o); }

  /* ───────── the field ───────── */
  await breathe(); const roam = { value: 0 }, fast = { value: 0 }, grade = 'c = mix(c, vec3(.90,.84,.66), 1.-exp(-max(d-38.,0.)*.0030)); c *= vec3(1.06,1.0,.92); c += (hash(gl_FragCoord.xy+T)-.5)*.055;';
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 176, 130, 150).rotateX(-Math.PI / 2).translate(0, 0, -82), mat({ uniforms: { T, roam, fast }, vertexShader: `varying vec3 P; ${HILL} void main(){ P = (modelMatrix*vec4(position,1.)).xyz; P.y = hill(P.x, P.z); gl_Position = projectionMatrix*viewMatrix*vec4(P,1.); }`,
    fragmentShader: `precision highp float; varying vec3 P; uniform float T, roam, fast; ${NOISE}${FIELD} void main(){ float d = length(P-cameraPosition); vec2 p = vec2(P.x+roam, P.z); vec3 c = green(p, d, fast)*shade(P.xz);
      float near = 1.-smoothstep(16.,80.,d), g = vn(p*vec2(mix(34.,3.,fast),16.))*.6 + vn(p*vec2(mix(80.,7.,fast),38.))*.4; c *= 1.+(g-.5)*mix(.18,.75,near); gl_FragColor = vec4(1.); ${grade} gl_FragColor.rgb = c; }` })); ground.frustumCulled = false; low.add(ground);
  { const g = new THREE.InstancedBufferGeometry(), b = new THREE.BufferGeometry(), at = [], sh = []; b.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); g.index = b.index; g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.75, .5, 0, .75, .5, 0, 0, 1, 0], 3));
    const small = innerWidth < 761, n = small ? 60000 : 120000; for (let i = 0; i < n; i++) { const d = 4.5 + 25 * rnd() ** 1.25, w = d * (small ? .34 : .62) + 1.5, x = (rnd() * 2 - 1) * w, z = -d; at.push(x, hill(x, z), z, rnd() * 6.283); sh.push(.075 + .085 * rnd(), .0045 + .00042 * d, rnd(), rnd() * 6.28); }
    g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); g.setAttribute('sh', new THREE.InstancedBufferAttribute(new Float32Array(sh), 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, mat({ side: THREE.DoubleSide, uniforms: { T, roam, fast }, vertexShader: 'attribute vec4 at, sh; uniform float T; varying vec3 P; varying float H, K; void main(){ H = position.y; K = sh.z; float c = cos(at.w)*.8+.2, s = sin(at.w), wind = sin(T*1.3+at.x*.6+at.z*.4)*.5+sin(T*2.6+sh.w)*.25; vec3 q = vec3(position.x*sh.y*c, H*sh.x, position.x*sh.y*s); q.x += (.25*s+.22*wind+.15)*H*H*sh.x; q.z += .3*c*H*H*sh.x; P = at.xyz+q; gl_Position = projectionMatrix*viewMatrix*vec4(P,1.); }',
      fragmentShader: `precision highp float; varying vec3 P; varying float H, K; uniform float T, roam, fast; ${NOISE}${FIELD} void main(){ float d = length(P-cameraPosition); vec3 c = green(vec2(P.x+roam,P.z), d, fast)*shade(P.xz)*mix(.62,1.38,H)*(.80+.42*K); c += vec3(.12,.11,.03)*H*H*K; gl_FragColor = vec4(1.); ${grade} gl_FragColor.rgb = c; }` })); m.frustumCulled = false; low.add(m); low.blades = m; }

  /* ───────── the desk ───────── */
  await breathe(); const desk = new THREE.Group(); desk.position.set(0, hill(0, -15), -15); low.add(desk);
  const wood = new THREE.MeshStandardMaterial({ color: '#5b3017', roughness: .55 }), dark = new THREE.MeshStandardMaterial({ color: '#3a1d10', roughness: .6 }), beige = new THREE.MeshStandardMaterial({ color: '#d9cba4', roughness: .62 }), shadeOf = new THREE.MeshStandardMaterial({ color: '#b7a981', roughness: .7 });
  const bx = (w, h, d, r = .008) => new RoundedBoxGeometry(w, h, d, 3, r);
  add(bx(1.36, .035, .66), wood, desk, .30, .735, -.42); add(bx(1.26, .13, .02), dark, desk, .30, .655, -.13); add(bx(1.26, .13, .02), dark, desk, .30, .655, -.71); for (const x of [-.33, .93]) for (const z of [-.14, -.70]) add(bx(.055, .72, .055), wood, desk, x, .36, z);
  const seat = new THREE.Group(); seat.position.set(-.16, 0, .16); desk.add(seat); add(bx(.44, .035, .42, .012), wood, seat, 0, .425, 0); for (const x of [-.19, .19]) for (const z of [-.18, .18]) add(bx(.04, .42, .04), wood, seat, x, .21, z); for (const y of [.13, .27]) { add(bx(.36, .025, .022), dark, seat, 0, y, .18); add(bx(.022, .025, .34), dark, seat, -.19, y, 0); add(bx(.022, .025, .34), dark, seat, .19, y, 0); }
  const sit = add(sitter, cloth(), desk, -.16, -.035, .16); sit.rotation.y = -.10;
  const pc = new THREE.Group(); pc.position.set(.62, .7525, -.46); pc.rotation.y = -.34; desk.add(pc); add(bx(.54, .115, .46, .014), beige, pc, 0, .058, 0); add(bx(.16, .012, .006, .002), dark, pc, .13, .075, .231); add(bx(.50, .42, .10, .02), beige, pc, 0, .345, .15); add(bx(.44, .36, .32, .04), shadeOf, pc, 0, .335, -.04); add(bx(.20, .03, .20), shadeOf, pc, 0, .128, 0);
  const glow = document.createElement('canvas'); glow.width = 512; glow.height = 384; { const x = glow.getContext('2d'), g = x.createRadialGradient(256, 190, 20, 256, 190, 330); g.addColorStop(0, '#45545a'); g.addColorStop(1, '#1b2326'); x.fillStyle = g; x.fillRect(0, 0, 512, 384); x.fillStyle = '#b9f2c4'; x.font = '600 54px ui-monospace, Menlo, monospace'; x.fillText('> hello_', 62, 104); x.fillStyle = 'rgba(0,0,0,.16)'; for (let y = 0; y < 384; y += 4) x.fillRect(0, y, 512, 1.5); }
  const lit = new THREE.CanvasTexture(glow); lit.colorSpace = THREE.SRGBColorSpace; add(bx(.42, .325, .012, .02), dark, pc, 0, .355, .198); const screen = new THREE.Mesh(new THREE.PlaneGeometry(.375, .28), new THREE.MeshBasicMaterial({ map: lit })); screen.position.set(0, .358, .2055); pc.add(screen);
  add(bx(.46, .028, .17, .01), beige, pc, -.02, .016, .36).rotation.x = .06; add(bx(.42, .012, .12, .004), shadeOf, pc, -.02, .034, .36).rotation.x = .06;
  sec.append(canvas);

  let W = 1, H = 1, ratio = 1, slow = .012, travel = 0, ran = 0; const v = new THREE.Vector3();
  const size = () => { gl.setPixelRatio(ratio); gl.setSize(W, H, false); };
  const api = {
    canvas,
    resize(a, b) { [W, H] = [a, b]; ratio = Math.min(devicePixelRatio, W < 761 ? 2 : 1.75); size(); eye.aspect = W / H; wide.value = Math.max(1, W / H); eye.updateProjectionMatrix(); },
    async warm() { low.visible = high.visible = true; await gl.compileAsync(scene, eye); await breathe(); api.draw({ dt: 0, clock: 0, ptr: { x: 0, y: 0 }, near: 0, away: 0, sink: 0, landed: 0, height: EYE, run: 0, speed: 0, out: 0 }); api.draw({ dt: 0, clock: 0, ptr: { x: 0, y: 0 }, near: 0, away: 0, sink: 0, landed: -1 }); },
    // near: how far we've leaned in, metres. away: 0 alongside, 1 the egg has gone. sink: how far we've come down through the clouds.
    // landed: below zero while we're still up there. height, run: where the eye is over the field, and how far the desk still is. out: 1 outside
    draw({ dt, clock, ptr, near, away, sink: fell, landed, height = 0, run = 0, speed = 0, rush = 0, out = 0, bump = 0, lift = 0 }) {
      if (dt) { slow = mix(slow, dt, .05); if (slow > .026 && ratio > .7) { ratio *= .85; slow = .012; size(); } }
      T.value = clock; travel += dt * (9 + rush * 90); gone.value = travel; const down = landed >= 0; low.visible = down; high.visible = !down; WARM.value = down ? 1 : 0;
      if (!down) {
        eye.position.set(ptr.x * .05, -ptr.y * .03, -near); eye.rotation.set(0, 0, Math.sin(clock * .31) * .006); sink.value = fell; const k = away * away * (3 - 2 * away), h = Math.sin(clock * .9) * .06 + Math.sin(clock * 1.7) * .02;
        egg.visible = away < 1; egg.position.set(mix(.02 + Math.sin(clock * .43) * .05, 13, k ** 1.4), mix(-.12 + h, 3.4, k), -12 - 26 * k ** 1.5); egg.scale.setScalar(W / H < 1.35 ? .53 : .66); saucer.rotation.set(.19 + Math.sin(clock * .7) * .018, .12 + Math.sin(clock * .3) * .10, Math.sin(clock * .8 + 1) * .022 - .34 * Math.sin(Math.PI * Math.min(1, away * 1.3)));
        sun.color.set('#fff1dc'); sun.intensity = 2.5; fill.intensity = .42; sun.target.position.copy(egg.position); sun.position.copy(egg.position).add(v.set(5.2, 7.2, 5.4)); eye.projectionMatrix.elements[9] = -lift;
      } else {
        ran += dt * speed; roam.value = ran; fast.value = clamp(speed / 26); const x = -run; ground.position.x = x; low.blades.visible = run < 34; desk.visible = run < 40;
        eye.position.set(x + ptr.x * .16 * out, height + bump - ptr.y * .05 * out, -.9 - near - 1.4 * out); eye.rotation.set(0, 0, 0); eye.updateProjectionMatrix(); eye.projectionMatrix.elements[9] = mix(0, W / H < 1 ? .07 : .16, landed);
        sun.color.set('#ffdf9e'); sun.intensity = 3.1; fill.intensity = .7; sun.target.position.copy(desk.position); sun.position.copy(desk.position).add(v.set(-6, 5.4, 5.2));
      }
      // the wing goes where we go, and is left behind when we step out
      wing.visible = out < .8; wing.position.set(9.6 + (down ? eye.position.x : 0) + 26 * out ** 1.6, Math.sin(clock * 1.9) * .014 + (down ? height + 2.3 * out + bump * .4 : 0), down ? eye.position.z + near : 0); wing.rotation.z = Math.sin(clock * 1.1) * .003 - bump * .02;
      eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert(); eye.updateMatrixWorld(); sky.material.uniforms.inv.value.copy(eye.projectionMatrixInverse).premultiply(new THREE.Matrix4().extractRotation(eye.matrixWorld)); sky.material.uniforms.inv.value.copy(new THREE.Matrix4().extractRotation(eye.matrixWorld).multiply(eye.projectionMatrixInverse));
      gl.render(scene, eye); if (!down) return null;
      v.set(.25, desk.position.y + 1.42, -15).project(eye); const k = H * LENS / (15 - .9 - near - 1.4 * out + .01); return { x: (v.x + 1) / 2 * W, y: (1 - v.y) / 2 * H, k };
    },
  };
  return api;
}
