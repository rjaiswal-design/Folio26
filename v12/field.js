// V12 · the hill we land on: a green hill under a blue sky, like the old desktop wallpaper, in three.js. Every blade of grass moves in
// the wind. The man at the desk is a flat cut-out from the photo (assets/man.webp), standing in it, so the grass grows over his feet.
import * as THREE from 'three';

const TAN = Math.tan(17.5 * Math.PI / 180), DESK = 8.5;      // DESK: how far off he sits, in metres
const LAND = `
  uniform float T, asp, px; uniform vec3 eye;
  float hs(vec2 p){ p = fract(p*vec2(123.34, 345.45)); p += dot(p, p+34.345); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hs(i), hs(i+vec2(1,0)), f.x), mix(hs(i+vec2(0,1)), hs(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a*vn(p); p = p*2.03 + 7.1; a *= .5; } return s; }
  // the hill: flat at the desk, up to a crest 46 m away that is high on the left, dips, and comes up again on the right
  float hill(float x, float d){
    float n = x/(46.*${TAN.toFixed(4)}*asp);
    float crest = 2.0 + 2.5*smoothstep(.35,-1.15,n) + 1.3*smoothstep(-.05,1.1,n);
    float y = smoothstep(9.,47.,d)*crest + smoothstep(9.,20.,d)*(.13*sin(x*.31+d*.17) + .10*sin(x*.13-d*.29+2.));
    return y - .012*pow(max(d-46.,0.),2.);
  }
  // h: how far up the blade; k: this blade's own shade
  vec3 grass(float x, float d, float h, float k){
    float m = fbm(vec2(x*.10+3., d*.22)), f = fbm(vec2(x*.55, d*1.1+9.));
    vec3 c = mix(vec3(.13,.37,.07), vec3(.31,.60,.12), smoothstep(.25,.62,m*.6+f*.4)); c = mix(c, vec3(.52,.74,.17), smoothstep(.50,.78,m)*.75);
    c *= .80 + .40*k; c *= mix(.50, 1.16, h);
    c *= mix(1., .74, smoothstep(.50,.66,fbm(vec2(x*.035-T*.025, d*.05+4.)))*smoothstep(10.,24.,d));      // the shadow of a cloud going over
    vec2 a = (vec2(x,d)-vec2(.95,${(DESK - .1).toFixed(2)}))/vec2(1.25,.26), b = (vec2(x,d)-vec2(-.02,${(DESK - .05).toFixed(2)}))/vec2(.62,.24);
    c *= 1. - .48*exp(-dot(a,a)) ; c *= 1. - .42*exp(-dot(b,b));
    return mix(c, vec3(.50,.74,.52), .30*smoothstep(14.,52.,d));
  }`;

export async function hill(box, { small, reduce }) {
  const canvas = document.createElement('canvas'); canvas.className = 'field__hill';
  const out = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, .5, 120);
  const map = await new THREE.TextureLoader().loadAsync(new URL('./assets/man.webp', import.meta.url).href); map.anisotropy = 4;
  const U = { T: { value: 0 }, asp: { value: 1 }, px: { value: .001 }, eye: { value: cam.position } };
  const mat = (o) => new THREE.ShaderMaterial({ uniforms: U, ...o });

  // the ground under the grass. Like the blades, it's laid out by where it is on the screen: x across, and nearer means finer
  const FAR = `float x = q.x*1.18*d*${TAN.toFixed(4)}*asp + eye.x;`;
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 90, 120), mat({ side: THREE.DoubleSide,
    vertexShader: `${LAND} varying vec2 g; void main(){ vec2 q = vec2(position.x, position.y+.5); float d = pow(mix(.50,.128,q.y), -2.); ${FAR} g = vec2(x,d); gl_Position = projectionMatrix*viewMatrix*vec4(x, hill(x,d), -d, 1.); }`,
    fragmentShader: `precision highp float; ${LAND} varying vec2 g; void main(){ gl_FragColor = vec4(grass(g.x, g.y, .35, vn(g*vec2(9.,5.))), 1.); }` }));
  soil.frustumCulled = false; scene.add(soil);

  const N = small ? 46000 : 110000, blades = new THREE.InstancedBufferGeometry(), a = new Float32Array(N * 4), b = new Float32Array(N);
  for (let i = 0; i < N; i++) { a[i * 4] = Math.random() * 2 - 1; a[i * 4 + 1] = Math.random(); a[i * 4 + 2] = Math.random(); a[i * 4 + 3] = Math.random(); b[i] = Math.random(); }
  blades.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.7, .55, 0, .7, .55, 0, 0, 1, 0], 3)); blades.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  blades.setAttribute('a', new THREE.InstancedBufferAttribute(a, 4)); blades.setAttribute('b', new THREE.InstancedBufferAttribute(b, 1)); blades.instanceCount = N;
  const lawn = new THREE.Mesh(blades, mat({ side: THREE.DoubleSide,
    vertexShader: `attribute vec4 a; attribute float b; ${LAND} varying vec3 c;
      void main(){
        vec2 q = a.xy; float d = pow(mix(.47,.141,q.y), -2.); ${FAR}
        float h = position.y, r = (a.z-.5)*2.2, tall = .105*(.55+.8*a.w)*(.65+.7*vn(vec2(x,d)*1.7))*(1.+d*.022), wide = max(.0042, d*px*.95);
        float gust = vn(vec2(x*.35-T*1.1, d*.35+T*.25))*1.5-.45 + .16*sin(T*3.1+b*40.);
        vec3 p = vec3(x, hill(x,d)-.01, -d) + vec3(position.x*wide*cos(r), h*tall, position.x*wide*sin(r));
        p.x += h*h*tall*((a.w-.5)*1.1 + gust*.75); p.z += h*h*tall*(b-.5)*1.1;
        c = grass(x, d, h, b); c += vec3(.20,.24,.13)*h*smoothstep(.90,1.,a.z)*smoothstep(26.,8.,d); c *= 1. + .16*h*gust;
        gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.);
      }`,
    fragmentShader: 'precision highp float; varying vec3 c; void main(){ gl_FragColor = vec4(c, 1.); }' }));
  lawn.frustumCulled = false; lawn.renderOrder = 1; scene.add(lawn);

  // the sky: blue, paler towards the hill, with a few clouds going by
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat({ depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, .99999, 1.); }',
    fragmentShader: `precision highp float; varying vec2 v; ${LAND}
      float cl(vec2 p){ return fbm(p*vec2(2.3,4.6)+vec2(T*.012,3.)) + .22*vn(p*vec2(.9,1.2)+vec2(T*.008,8.)); }
      void main(){
        float y = v.y; vec3 c = mix(vec3(.71,.87,.98), vec3(.42,.70,.96), smoothstep(.45,.72,y)); c = mix(c, vec3(.23,.53,.90), smoothstep(.62,1.,y));
        vec2 p = vec2((v.x-.5)*max(asp,.9), y); float edge = .53 + .26*smoothstep(.66,.90,y) + .26*(1.-smoothstep(.27,.47,abs(v.x-.5)))*smoothstep(.56,.64,y), n = cl(p), k = smoothstep(edge, edge+.13, n);
        float lit = clamp((n-cl(p+vec2(-.03,.045)))*3.2+.62, 0., 1.);
        c = mix(c, mix(vec3(.76,.85,.95), vec3(1.), lit), k*.92); gl_FragColor = vec4(c, 1.);
      }` }));
  sky.frustumCulled = false; sky.renderOrder = 2; scene.add(sky);

  const tall = 1.36, man = new THREE.Mesh(new THREE.PlaneGeometry(tall * map.image.width / map.image.height, tall), new THREE.ShaderMaterial({ uniforms: { map: { value: map } }, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }',
    fragmentShader: 'precision highp float; uniform sampler2D map; varying vec2 v; void main(){ vec4 t = texture2D(map, v); gl_FragColor = vec4(t.rgb*mix(.72, 1., smoothstep(0., .16, v.y)), t.a); }' }));
  man.position.set(0, tall / 2 - .05, -DESK); man.renderOrder = 3; scene.add(man);

  let W = 1, H = 1, q = 1, slow = .01, wait = 30;
  const fit = () => { out.setPixelRatio(Math.min(devicePixelRatio, 1.75) * q); out.setSize(W, H, false); U.px.value = TAN / (H * Math.min(devicePixelRatio, 1.75) * q); };
  const api = {
    resize(w, h) { [W, H] = [w, h]; cam.aspect = U.asp.value = w / h; cam.updateProjectionMatrix(); fit(); },
    // high: how far we still have to come down, 1 → 0
    render(dt, clock, ptr, high) {
      if (!reduce && (wait -= 1) < 0) { slow = slow * .95 + dt * .05; if (slow > .036 && q > .55) { q -= .15; slow = .012; wait = 30; fit(); } }
      U.T.value = clock; cam.position.set(ptr.x * .22, 1.7 + high * 3.4 - ptr.y * .05, 0); out.render(scene, cam);
    },
  };
  api.resize(box.clientWidth, box.clientHeight); await out.compileAsync(scene, cam); api.render(.01, 20, { x: 0, y: 0 }, 0);      // once now, so the landing doesn't wait for it
  box.prepend(canvas); return api;
}
