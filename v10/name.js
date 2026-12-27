// V10 · the name on the first fold, made of cloud. The letters are the page's own type, turned into a map of how far every spot
// is from an edge; the shader blows that up into round tubes, roughs them up with noise and marches light through them.
// They gather out of loose mist, never quite hold still, and part for the cursor. Without WebGL the plain text stays.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const X = 20, Y = 430, W = 1880, H = 290, MID = 586, SIDE = 118, ROOM = 566, FAR = 26;      // in the hero's own 1920 × 1080: the strip, the line, the margin, the space beside the face

export async function cloudName(stage, { reduce, fine }) {
  const THREE = await import('three'), names = [...stage.querySelectorAll('.stage__name')], type = getComputedStyle(names[0]).fontFamily;
  const font = (px) => `600 expanded ${px}px ${type}`; await Promise.allSettled(type.split(',').map((f) => document.fonts.load(`600 expanded 100px ${f}`, 'SakshmJwl')));      // the first one may not be installed
  const ink = document.createElement('canvas'); ink.width = W; ink.height = H; const pen = ink.getContext('2d', { willReadFrequently: true }); pen.textBaseline = 'alphabetic'; pen.fillStyle = '#fff';
  const wide = (t, px) => [...t].reduce((x, c) => x + pen.measureText(c).width + px * .004, 0);
  pen.font = font(100); const size = Math.min(124, 100 * ROOM / wide(names[0].textContent, 100)); pen.font = font(size);
  const write = (t, x) => { for (const c of t) { pen.fillText(c, x, MID - Y + size * .36); x += pen.measureText(c).width + size * .004; } };
  write(names[0].textContent, SIDE - X); write(names[1].textContent, 1920 - SIDE - X - wide(names[1].textContent, size));

  // how far each spot is from the edge of a letter, inside and out (Felzenszwalb & Huttenlocher)
  const px = pen.getImageData(0, 0, W, H).data, BIG = 1e9;
  const reach = (inside) => {
    const g = new Float64Array(W * H), n = Math.max(W, H), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < W * H; i++) { const a = px[i * 4 + 3] / 255, k = inside ? a : 1 - a; g[i] = k <= 0 ? 0 : k >= 1 ? BIG : (k - .5 > 0 ? k - .5 : 0) ** 2; }
    const line = (o, step, len) => {
      for (let i = 0; i < len; i++) f[i] = g[o + i * step]; let k = 0; v[0] = 0; z[0] = -BIG; z[1] = BIG;
      for (let q = 1; q < len; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * (q - r)); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = BIG; }
      k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; g[o + q * step] = (q - v[k]) ** 2 + f[v[k]]; }
    };
    for (let x = 0; x < W; x++) line(x, W, H); for (let y = 0; y < H; y++) line(y * W, 1, W); return g;
  };
  const a = reach(true), b = reach(false), near = new Uint8Array(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = ((H - 1 - y) * W + x) * 4; near[o] = clamp((Math.sqrt(a[i]) - Math.sqrt(b[i])) / (2 * FAR) + .5) * 255; near[o + 3] = 255; }
  const map = new THREE.DataTexture(near, W, H); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
  let n = 11; const noise = new Uint8Array(256 * 256 * 4), rnd = new Uint8Array(65536).map(() => { n = (n * 16807) % 2147483647; return n / 2147483647 * 256; });
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const o = (y * 256 + x) * 4; noise[o + 1] = rnd[y * 256 + x]; noise[o] = rnd[((y + 239) & 255) * 256 + ((x + 37) & 255)]; noise[o + 3] = 255; }
  const grain = new THREE.DataTexture(noise, 256, 256); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.magFilter = grain.minFilter = THREE.LinearFilter; grain.needsUpdate = true;

  const canvas = document.createElement('canvas'); canvas.className = 'stage__cloud'; canvas.setAttribute('aria-hidden', 'true'); canvas.style.cssText = `left: ${X}px; top: ${Y}px; width: ${W}px; height: ${H}px;`;
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, premultipliedAlpha: true }); gl.setClearColor(0, 0);
  const U = { map: { value: map }, N: { value: grain }, T: { value: 0 }, form: { value: 0 }, calm: { value: 0 }, poke: { value: new THREE.Vector3(-999, 0, 0) } };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, blending: THREE.NoBlending,
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `precision highp float; varying vec2 u; uniform sampler2D map, N; uniform float T, form, calm; uniform vec3 poke;
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); vec2 q = i.xy + vec2(37.,239.)*i.z + f.xy; vec2 g = texture2D(N, (q+.5)/256.).yx; return mix(g.x, g.y, f.z); }
      const mat3 TURN = mat3(.36,.48,-.80, -.80,.60,0., .48,.64,.60);
      float inn(vec2 p){ return (texture2D(map, p/vec2(${W}.,${H}.)).r-.5)*${2 * FAR}.; }
      float cloud(vec3 p, bool fineBits){
        vec2 k = (p.xy-poke.xy)/vec2(62.,52.); float away = poke.z*exp(-dot(k,k)), loose = 1.-form + away*.75;
        // billows: round bumps, big ones first
        vec3 q = TURN*p*.056; q.x -= T*.13; q.y -= T*.04; float f = .62*abs(n3(q)*2.-1.); q = TURN*q*2.05+3.; q.y -= T*.09; f += .34*abs(n3(q)*2.-1.); q = TURN*q*2.1+7.; f += fineBits ? .16*abs(n3(q)*2.-1.) + .05*n3(q*2.2) : .07;
        vec2 blow = (vec2(n3(vec3(p.xy*.018, T*.1)), n3(vec3(p.yx*.018+9., T*.1)))-.5)*(2.+75.*loose);
        float d = min(inn(p.xy + blow), 11.), tube = length(vec2(p.z*.80, 11.-d)) - 11.;
        return clamp((-tube + 1.9 - 17.*loose + (f-.30)*mix(16.+18.*loose, 9., calm))*.20, 0., 1.);
      }
      void main(){
        vec2 p = u*vec2(${W}.,${H}.); if (form < .002 || inn(p) < -${FAR - 1}. + 0. && form > .98 && poke.z < .02) { gl_FragColor = vec4(0.); return; }
        vec3 sun = normalize(vec3(.38,.86,.34)); float a = 0.; vec3 acc = vec3(0.); float z = 21. - 2.*texture2D(N, gl_FragCoord.xy/256.).x;
        for (int i = 0; i < 20; i++) {
          if (a > .98) break; vec3 q = vec3(p, z); float den = cloud(q, true);
          if (den > .01) {
            float s1 = cloud(q+sun*4.5, false), s2 = cloud(q+sun*11., false), s3 = cloud(q+sun*20., false), lit = exp(-(s1*.55+s2*.75+s3*.55)), up = clamp((den-s1)*1.1+.35, 0., 1.);
            vec3 c = mix(vec3(.50,.63,.87), vec3(1.0,.995,.98), smoothstep(.10, .92, lit*.85+up*.38)); float al = den*.46; acc += c*al*(1.-a); a += al*(1.-a);
          }
          z -= 2.1;
        }
        a *= smoothstep(0.,.35,form); acc *= smoothstep(0.,.35,form); gl_FragColor = vec4(acc, a);
      }` }));
  sheet.frustumCulled = false; const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(sheet);
  names[0].before(canvas); stage.classList.add('has-cloud');

  let scale = 1, slow = .012, going = false, t = 0, T = 0, rect = null, mx = -1e4, my = 0, was = [0, 0], push = 0, drawn = false;
  const fit = () => { const s = stage.getBoundingClientRect().width / 1920 || 1, k = s * Math.min(devicePixelRatio, 2) * scale; U.calm.value = clamp((.55 - s) / .3); gl.setPixelRatio(1); gl.setSize(Math.round(W * k), Math.round(H * k), false); rect = null; drawn = false; };
  if (fine && !reduce) addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; }, { passive: true });
  fit();
  return {
    resize: fit,
    gather() { going = true; t = reduce ? 9 : 0; drawn = false; },
    away() { going = false; U.form.value = 0; drawn = false; },
    draw(dt, seen) {
      if (!seen) { rect = null; return; } if (reduce && drawn) return;
      if (going) { t += dt; U.form.value = 1 - (1 - clamp(t / 1.9)) ** 3; } else if (drawn) return;
      if (going && t > 2) { slow += (dt - slow) * .05; if (slow > .026 && scale > .45) { scale *= .8; slow = .012; fit(); } }
      T += reduce ? 0 : dt; U.T.value = T;
      rect = canvas.getBoundingClientRect(); const x = (mx - rect.left) / rect.width * W, y = (1 - (my - rect.top) / rect.height) * H, fast = Math.hypot(x - was[0], y - was[1]) / Math.max(dt, .004); was = [x, y];
      // it parts while the cursor moves, and closes again once it rests
      const on = x > -60 && x < W + 60 && y > -40 && y < H + 40; const want = on ? Math.min(.7, fast / 420) : 0; push += (want - push) * (1 - Math.exp(-dt * (want > push ? 11 : 1.1)));
      if (on) U.poke.value.set(x, y, push); else U.poke.value.z = push;
      gl.render(scene, cam); drawn = true;
    },
  };
}
