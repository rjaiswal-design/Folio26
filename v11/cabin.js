// V11 · the seat by the window: one window from V7 (../v7/ride.js, with its shape in ../v7/window.js and its baked light),
// with a shade that goes up. The canvas is see-through where the glass is, so the page's own sky and portrait show there.
import { ring, rise, inside, BAKE } from '../v7/window.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const LENS = 1.6, GLASS = -.15, OUT = -.27, UP = .665, TOP = .29, PITCH = 2.2;      // as in V7; PITCH: from window to window

const EDGE = .055;      // how much of the screen the window's rim keeps once we've leaned in
export async function cabin(sec) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const light = await new THREE.TextureLoader().loadAsync(new URL('../v7/assets/light.png', import.meta.url).href); light.generateMipmaps = true; light.anisotropy = 8;
  const canvas = document.createElement('canvas'); canvas.className = 'cabin'; canvas.setAttribute('aria-hidden', 'true');
  const cab = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); cab.setClearColor(0, 0);
  const world = new THREE.Scene(), eye = new THREE.PerspectiveCamera(2 * Math.atan(.5 / LENS) * 180 / Math.PI, 1, .01, 30);

  /* ── the shell: rings from the glass out to the edge of the panel, all one surface ── */
  const N = 40;
  const outline = ({ a, b, r }) => { const p = []; [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy], c) => { for (let i = 0; i <= N; i++) { const t = (c + i / N) * Math.PI / 2; p.push([sx * (a - r) + Math.cos(t) * r, sy * (b - r) + Math.sin(t) * r]); } }); return p; };
  const shell = () => {
    const ss = []; for (let i = 0; i <= 200; i++) ss.push(-.012 + 1.092 * i / 200);
    const rings = ss.map((s) => [outline(ring(s)), rise(s), s]);
    // then flat wall, out to the joint with the next panel
    const edge = outline({ a: PITCH / 2, b: 2.4, r: .001 }), from = outline(ring(1.08));
    for (const t of [.03, .1, .25, .5, 1]) rings.push([from.map((p, i) => [mix(p[0], edge[i][0], t), mix(p[1], edge[i][1], t)]), 0, 1.08 + t]);
    const pos = [], s = [], idx = [], n = rings[0][0].length;
    rings.forEach(([p, z, k]) => p.forEach(([x, y]) => { pos.push(x, y, z); s.push(k); }));
    for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = k * n + i, b = k * n + j; idx.push(a, a + n, b, b, a + n, b + n); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const o1 = ring(1), common = `
    float hash(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
    vec3 film(vec3 x){ x = max(x,0.); return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
    vec4 print(vec3 c){ c = pow(film(c), vec3(1./2.2)); c += (hash(gl_FragCoord.xy*.731)-.5)/110.; return vec4(c, 1.); }`;
  const wallU = { light: { value: light }, half0: { value: PITCH / 2 } };
  const shellMat = (open, day) => new THREE.ShaderMaterial({
    uniforms: { ...wallU, open: { value: open }, day: { value: new THREE.Color(...day) } },
    vertexShader: `attribute float s; varying float S; varying vec3 O, V, Nn; void main(){ S = s; O = position; Nn = normal; vec4 w = modelMatrix*vec4(position,1.); V = cameraPosition - w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying float S; varying vec3 O, V, Nn; uniform sampler2D light; uniform float open, half0; uniform vec3 day; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      float band(float a, float b){ float f = fwidth(S)*1.2+.002; return smoothstep(a-f,a+f,S)*(1.-smoothstep(b-f,b+f,S)); }
      void main(){
        vec3 N = normalize(Nn), E = normalize(V); if (N.z < 0.) N = -N;
        vec2 uv = clamp(O.xy/vec2(${BAKE.x},${BAKE.y})*.5+.5, vec2(.0835), vec2(.9165)); vec2 L = texture2D(light, uv).rg; L *= L*2.;
        { float sum = L.x, wt = 1., R0 = .016*smoothstep(.30,.42,S); for (int i = 0; i < 12; i++) { float a = float(i)*2.4, q = R0*sqrt(float(i)+.5)*.5; float v = texture2D(light, clamp(uv+vec2(cos(a),sin(a))*q, vec2(.0835), vec2(.9165))).r; sum += v*v*2.; wt += 1.; } L.x = sum/wt; }   // the edge of the daylight, softened
        float px = fwidth(O.x)+1e-6, out1 = rr(O.xy, vec2(${o1.a},${o1.b}), ${o1.r}), wall = smoothstep(1.02,1.05,S), frame = 1.-smoothstep(.285,.31,S);
        float seal = max(band(.09,.112), band(.232,.256));
        // the shade's own shadow, and how much daylight it lets past
        float edge = mix(-.375,.29,open), lit = open*(.62+.38*smoothstep(-.1,.5,edge-O.y)) + .035;
        float hood = 1.-.55*smoothstep(edge-.075,edge+.01,O.y)*frame;
        // ── what it's made of
        float grain = vn(O.xy*900.)*.6+vn(O.xy*1900.)*.4, fine = 1.-smoothstep(.0006,.0022,px);
        vec3 plastic = vec3(.47,.465,.46), pale = vec3(.60,.655,.71), hide = vec3(.040,.042,.046);
        vec3 alb = mix(plastic, pale, frame); alb = mix(alb, vec3(.018,.022,.028), seal);
        // the wall: a fine matt panel, with a joint halfway to the next window
        float pore = vn(O.xy*210.)*.5+vn(O.xy*430.+7.)*.35+vn(O.xy*70.)*.15; float jx = half0-abs(O.x);
        alb = mix(alb, hide*(.95+.10*pore*fine), wall);
        vec2 e = vec2(.0012,0.); float p1 = vn((O.xy+e.xy)*430.+7.)+vn((O.xy+e.xy)*210.), p2 = vn((O.xy+e.yx)*430.+7.)+vn((O.xy+e.yx)*210.), pc = vn(O.xy*430.+7.)+vn(O.xy*210.);
        N = normalize(N - vec3(p1-pc,p2-pc,0.)*.045*wall*fine - vec3(vn(O.xy*900.+3.)-.5, vn(O.yx*900.+9.)-.5, 0.)*.035*(1.-wall)*fine);
        float roll = smoothstep(.012,.0,jx)*wall; N = normalize(N + vec3(sign(O.x)*roll*.9,0.,0.));     // it rolls into the joint
        // ── light: daylight through the pane (baked), the cabin's own (baked), and what's washing the wall
        float below = smoothstep(.75,-.75,O.y), ao = clamp(L.y*1.15,0.,1.);
        vec3 cabin = .74*mix(vec3(.92,.95,1.), vec3(.70,.73,.78), below)*L.y*mix(.80,.50,frame);
        // the panel curves away overhead and at the floor
        float form = mix(1.12, .36, smoothstep(.10,.56,abs(O.y+.03))) * mix(1.12, .50, smoothstep(.52,1.0,S)) * mix(1., .72, smoothstep(.46,.30,S));
        float spill = open*exp(-max(S-.30,0.)/.24)*.34*(1.-.75*smoothstep(.12,.42,O.y));               // daylight wrapping round onto the frame
        vec3 c = alb*(day*(L.x*lit*hood*mix(1.02,1.0,frame) + spill*(1.-frame)) + cabin*mix(form,.8,frame));
        // the wall catches a warm glow from the lamp behind the bezel
        float gl0 = exp(-max(out1,0.)/.055)*1.25 + exp(-max(out1,0.)/.15)*.80 + .02; gl0 *= mix(.55,1.,smoothstep(.45,-.05,abs(O.y)-.1));
        vec3 wash = vec3(.90,.95,1.)*.62*gl0*(.55+.45*open)*(.94+.12*N.x*sign(O.x));
        vec3 wc = alb*(cabin*.16 + wash*3.3)*mix(1.,.12,smoothstep(.0032,.0012,jx));
        wc *= mix(.05,1.,smoothstep(-.001,.013,out1));                                                    // the gap at the bezel's edge
        c = mix(c, wc, wall);
        // ── shine: the pane, and a long soft light overhead, seen in a satin finish
        vec3 R = reflect(-E,N); float fr = .04+.96*pow(1.-max(dot(N,E),0.),5.);
        float tz = (O.z+.15)/max(-R.z,.001); vec2 hit = O.xy+R.xy*tz; float soft = .08+.45*tz, win = smoothstep(soft,-soft,rr(hit,vec2(.25,.325),.235))*smoothstep(.02,.5,-R.z);
        float strip = smoothstep(.10,.62,R.y)*smoothstep(1.02,.60,R.y)*smoothstep(-.3,.5,R.z), side = smoothstep(.35,.95,abs(R.x))*smoothstep(-.2,.4,R.z);
        c += (day*win*lit*2.4*fr*3. + vec3(1.,.90,.80)*(strip*.62+side*.30)*(fr*1.9+.012))*ao*(1.-wall*.72)*(1.-seal*.5);
        // a hair of light along the very edge of the pane
        c += day*band(-.012,.012)*.35*lit;
        gl_FragColor = print(c*1.12);
      }`,
  });

  /* ── the shades ── */
  const blind = () => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1324; const x = c.getContext('2d');
    x.fillStyle = '#e9e5dd'; x.fillRect(0, 0, 1024, 1324);
    for (let y = 0; y < 1324; y += 33.1) { const g = x.createLinearGradient(0, y, 0, y + 33.1); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.14, 'rgba(255,255,255,0)'); g.addColorStop(.84, 'rgba(70,55,40,0)'); g.addColorStop(1, 'rgba(70,55,40,.24)'); x.fillStyle = g; x.fillRect(0, y, 1024, 33.1); }
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t;
  };
  const SH = .775, SW = .60, shadeMat = (map) => new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, y0: { value: 0 }, open: { value: 0 } },
    vertexShader: 'varying vec2 u; varying vec3 O; void main(){ u = uv; vec4 w = modelMatrix*vec4(position,1.); O = (modelMatrix*vec4(position,1.)).xyz - (modelMatrix*vec4(0.,0.,0.,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `precision highp float; varying vec2 u; varying vec3 O; uniform sampler2D map; uniform float y0, open; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ vec3 a = pow(texture2D(map,u).rgb, vec3(2.2)); vec2 p = vec2(O.x, O.y+y0);
        float d = -rr(p, vec2(.283,.369), .265), sh = mix(.22,1.,smoothstep(-.012,.075,d))*mix(.5,1.,smoothstep(.40,.14,p.y));     // it sits back in the frame
        float glow = smoothstep(.0,.22,d);                                                                              // daylight behind it
        vec3 c = a*(vec3(.95,.88,.80)*.42*sh + vec3(1.,.97,.93)*.30*glow*(1.-open*.6));
        gl_FragColor = print(c); }`,
  });
  const gripMat = new THREE.MeshStandardMaterial({ color: '#d9d6d0', roughness: .42 });
  const lamp = new THREE.DirectionalLight(0xfff2e4, 2.0); lamp.position.set(-.4, 1.4, 1.6); world.add(lamp, new THREE.HemisphereLight(0xffffff, 0x8a94a8, 1.3));

  const pane = new THREE.ShaderMaterial({      // the pane: a faint sheen, thicker at the rim, and the little breather hole
    transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { on: { value: 1 }, slide: { value: 0 } },
    vertexShader: 'varying vec2 O; void main(){ O = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 O; uniform float on, slide; ${common}
      float rr(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ float d = -rr(O, vec2(.25,.325), .235), x = O.x*.9 + O.y*.42 + slide;
        float sheen = (smoothstep(-.30,-.19,x)*(1.-smoothstep(-.19,-.165,x))*.11 + smoothstep(-.13,-.10,x)*(1.-smoothstep(-.06,-.045,x))*.06)*smoothstep(-.34,.30,O.y);
        float rim = exp(-max(d,0.)/.010)*.30 + exp(-max(d,0.)/.05)*.10, dark = exp(-max(d,0.)/.028)*.20;
        float r = length(O-vec2(0.,-.272)), f = fwidth(r), hole = 1.-smoothstep(.0024-f,.0024+f,r), halo = smoothstep(.0052+f,.0040,r)*(1.-hole);
        float w = sheen + rim*.5 + halo*.35; float a = clamp(w + dark*.55 + hole*.6, 0., 1.);
        gl_FragColor = vec4(vec3(.96,.98,1.)*w*(1.-hole), a)*on; }`,
  });

  const seats = [-1, 0, 1].map((n) => {
    const g = new THREE.Group(), mat = shellMat(0, [.90, .97, 1.10]), sm = shadeMat(blind()), sh = new THREE.Group();
    const rail = new THREE.Mesh(new RoundedBoxGeometry(SW, .024, .010, 4, .004), gripMat), grip = new THREE.Mesh(new RoundedBoxGeometry(.17, .017, .022, 5, .007), gripMat);
    rail.position.set(0, .012, .003); grip.position.set(0, .013, .010); sh.add(new THREE.Mesh(new THREE.PlaneGeometry(SW, SH).translate(0, SH / 2, 0), sm), rail, grip); sh.position.z = -.104;
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(.52, .67), pane); glass.position.z = GLASS + .002; glass.renderOrder = 5;
    g.add(sh, glass); g.position.x = n * PITCH; world.add(g); return { n, g, mat, sh, sm };
  });
  { const body = shell(); for (const s of seats) s.g.add(new THREE.Mesh(body, s.mat)); }
  sec.append(canvas);

  let W = 1, H = 1, F = 1, near = 1, far = 1, rim = 0, seen = '';
  return {
    canvas,
    resize(w, h) {
      [W, H] = [w, h]; F = H * LENS; cab.setPixelRatio(Math.min(devicePixelRatio, 2)); cab.setSize(W, H, false); eye.aspect = W / H; eye.updateProjectionMatrix();
      far = (W / H < 1.35 ? Math.max(.86 / (W / H), 1.75) : 1.20) * LENS;      // back in the seat: the whole window, and some wall
      // at the glass: as far back as it can be with nothing but sky in the corners
      const clear = (d) => { const k = (d - GLASS) / F, x = W / 2 * k + .006, y = H / 2 * k + .006; return y < TOP - .02 && inside(x, y, ring(0)) < 0; };
      near = .8; while (near > .02 && !clear(near)) near -= .002;
      // where the rim takes up EDGE of the screen: found by trying
      const share = (back) => { const d = GLASS + (near - GLASS) * ((far - GLASS) / (near - GLASS)) ** back, k = (d - GLASS) / F; let n = 0; for (let i = 0; i < 60; i++) for (let j = 0; j < 60; j++) if (inside(((i + .5) / 60 - .5) * W * k, ((j + .5) / 60 - .5) * H * k, ring(.03)) > 0) n++; return n / 3600; };
      let lo = 0, hi = 1; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2; if (share(m) < EDGE) lo = m; else hi = m; } rim = (lo + hi) / 2; seen = '';
    },
    rim: () => rim, depth: (back) => far - (GLASS + (near - GLASS) * ((far - GLASS) / (near - GLASS)) ** back),      // how far forward that is from the seat
    scale: (back) => ((far - GLASS) / (near - GLASS)) ** (1 - back),
    bezel: () => ring(1).a * F / far,      // half as wide as the whole window is on the screen, from the seat
    glass: () => ring(0).a * 2 * F / (far - GLASS),      // how wide the pane is on the screen, from the seat
    // back: 1 in the seat, 0 at the glass. shade: 0 down, 1 up. It returns where the things outside are
    draw({ back, shade, x = 0, y = 0, slide = 0, lift = 0 }) {
      const g0 = near - GLASS, g1 = far - GLASS, ez = GLASS + g0 * (g1 / g0) ** back, k = F / (ez - OUT);
      canvas.style.visibility = back > .002 ? 'visible' : 'hidden';
      const now = [ez, shade, x, y, slide, lift].map((v) => v.toFixed(4)).join(); if (back > .002 && now !== seen) { seen = now;      // it holds still most of the time, so it's only drawn when something moved
        const on = clamp((back - rim) / (1 - rim) * 1.6); pane.uniforms.on.value = on * on * (3 - 2 * on); pane.uniforms.slide.value = slide;
        for (const s of seats) { const p = s.n ? 0 : shade, e = TOP - UP * (1 - p); s.sh.position.y = e; s.mat.uniforms.open.value = Math.min(1, p); s.sm.uniforms.y0.value = e; s.sm.uniforms.open.value = Math.min(1, p); }
        eye.position.set(x, y, ez); eye.projectionMatrix.elements[9] = -lift; cab.render(world, eye);
      }
      return canvas;
    },
  };
}
