// V6 · the last fold: above the atmosphere. Pick where to fly next (a wheel of the projects, turned by the
// scroll), see its ticket, and open it; keep going and the globe comes up with the ways to say hello.
import { CASES } from './cases.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const PICK = .62;                       // how much of the section's scroll turns the wheel
export const FOLD = { screens: 2.4 };

export function fold({ reduce, drawer, scrollFor }) {
  const sec = document.querySelector('.fold'), pick = sec.querySelector('.fold__pick'), list = sec.querySelector('.fold__list'), ticket = sec.querySelector('.ticket');
  const word = sec.querySelector('.fold__word'), hello = sec.querySelector('.fold__hello'), cta = sec.querySelector('.fold__cta');
  list.innerHTML = CASES.map((c, i) => `<li><button type="button" data-i="${i}">${c.name}</button></li>`).join('');
  const names = [...list.querySelectorAll('button')];
  let T = 0, near = 0, turn = 0, idx = -1, on = false, gl = null, last = 0, clock = 0;

  function choose(i) {
    if (i === idx) return; idx = i; const c = CASES[i];
    names.forEach((b, k) => (k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')));
    ticket.querySelector('.ticket__n').textContent = c.metric; ticket.querySelector('.ticket__l').textContent = c.label;
    ticket.querySelector('.ticket__name').textContent = c.name; ticket.querySelector('.ticket__t').textContent = c.blurb;
    ticket.setAttribute('aria-label', `Open the ${c.name} case study`);
    if (!reduce && on) ticket.querySelectorAll('.ticket__n, .ticket__l, .ticket__foot').forEach((n, k) => n.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: k * 40, easing: 'cubic-bezier(.23, 1, .32, 1)', fill: 'backwards' }));
  }
  choose(0);
  names.forEach((b, i) => {
    b.addEventListener('click', () => drawer.open(CASES[i].id, b));
    b.addEventListener('focus', () => { if (b.matches(':focus-visible') && i !== idx) scrollFor(PICK * (i + .5) / CASES.length); });
  });
  ticket.addEventListener('click', () => drawer.open(CASES[idx].id, ticket));
  cta.addEventListener('click', () => drawer.open(CASES[idx].id, cta));

  function tick(t) {
    if (!on) return; requestAnimationFrame(tick);
    if (drawer.covers()) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; if (!reduce) clock += dt;
    const w = clamp(T / PICK) * CASES.length, want = clamp(Math.floor(w), 0, CASES.length - 1); choose(want);
    turn = reduce ? want : mix(turn, want, 1 - Math.exp(-dt * 9));
    const end = smooth(clamp((T - PICK) / (1 - PICK - .06)));
    const h = names[0].parentElement.offsetHeight; list.style.transform = `translateY(${(-(turn + .5) * h).toFixed(2)}px)`;
    names.forEach((b, i) => { b.style.opacity = Math.max(.1, 1 - Math.abs(i - turn) * .72).toFixed(3); });
    const out = clamp(end * 2.4), vh = innerHeight;
    for (const n of [pick, ticket, cta]) { n.style.opacity = (1 - out).toFixed(3); n.style.visibility = out > .98 ? 'hidden' : ''; }
    pick.style.transform = `translateY(${(-end * vh * .22).toFixed(1)}px)`; ticket.style.transform = `translateY(${(-end * vh * .5).toFixed(1)}px)`;
    word.style.transform = `translate(-50%, calc(-.5em + ${(mix(.43, .15, end) * vh).toFixed(1)}px))`; word.style.setProperty('--on', end.toFixed(3));
    const inn = clamp((end - .5) * 2); hello.style.opacity = inn.toFixed(3); hello.style.visibility = inn < .02 ? 'hidden' : ''; hello.style.transform = `translateY(${((1 - inn) * 30).toFixed(1)}px)`;
    gl?.render(end, turn, clock, near);
  }
  new IntersectionObserver(([e]) => { if (e.isIntersecting && !on) { on = true; last = 0; requestAnimationFrame(tick); } else if (!e.isIntersecting) on = false; }).observe(sec);
  globe(sec.querySelector('.fold__globe')).then((g) => { gl = g; }).catch((e) => console.warn('V6: no globe', e));
  return { progress(t, n) { T = t; near = n; sec.style.setProperty('--up', n.toFixed(3)); } };
}

async function globe(canvas) {
  const THREE = await import('three');
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), ball = new THREE.Group(), tilt = new THREE.Group();
  cam.position.z = 10; tilt.add(ball); scene.add(tilt);
  const D = Math.PI / 180, at = (lat, lon, r = 1) => { const a = (90 - lat) * D, b = (lon + 180) * D; return new THREE.Vector3(-r * Math.sin(a) * Math.cos(b), r * Math.cos(a), r * Math.sin(a) * Math.sin(b)); };

  // the map, painted from Natural Earth's outlines (public domain, via world-atlas)
  const c = document.createElement('canvas'); c.width = 4096; c.height = 2048; const x = c.getContext('2d'); x.fillStyle = '#0b0a0a'; x.fillRect(0, 0, 4096, 2048);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.ShaderMaterial({ uniforms: { map: { value: tex } },
    vertexShader: 'varying vec2 u; varying vec3 n; void main(){ u = uv; n = normalize(normalMatrix*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; varying vec2 u; varying vec3 n; void main(){ vec3 c = texture2D(map, u).rgb; float l = max(dot(n, normalize(vec3(-.35,.75,.55))), 0.), rim = pow(1.-max(n.z,0.), 3.);
      c *= .12 + 1.25*l; c += vec3(.42,.38,.36)*rim*(.12+.75*max(n.y*.8-n.x*.3,0.)); gl_FragColor = vec4(c, 1.); \n#include <colorspace_fragment>\n }` }));
  ball.add(earth);
  fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json').then((r) => r.json()).then((w) => {
    const { scale: s, translate: o } = w.transform, arcs = w.arcs.map((a) => { let i = 0, j = 0; return a.map(([p, q]) => [(i += p) * s[0] + o[0], (j += q) * s[1] + o[1]]); });
    const ring = (ids) => { const pts = []; ids.forEach((id) => { const a = id < 0 ? [...arcs[~id]].reverse() : arcs[id]; pts.push(...(pts.length ? a.slice(1) : a)); }); for (let i = 1; i < pts.length; i++) { let l = pts[i][0]; while (l - pts[i - 1][0] > 180) l -= 360; while (l - pts[i - 1][0] < -180) l += 360; pts[i] = [l, pts[i][1]]; } if (Math.abs(pts.at(-1)[0] - pts[0][0]) > 180) pts.push([pts.at(-1)[0], -90], [pts[0][0], -90]); return pts; };
    x.fillStyle = '#8f8581'; x.strokeStyle = '#2a2523'; x.lineWidth = 2.2; x.lineJoin = 'round';
    for (const g of w.objects.countries.geometries) for (const poly of g.type === 'Polygon' ? [g.arcs] : g.type === 'MultiPolygon' ? g.arcs : []) for (const off of [-360, 0, 360]) {
      x.beginPath(); poly.forEach((r) => ring(r).forEach(([l, a], i) => x[i ? 'lineTo' : 'moveTo']((l + off + 180) / 360 * 4096, (90 - a) / 180 * 2048))); x.closePath(); x.fill('evenodd'); x.stroke();
    }
    tex.needsUpdate = true;
  }).catch((e) => console.warn('V6: no map', e));

  // flights out of Bangalore, each drawn along its arc and fading behind
  const HOME = [12.97, 77.59], to = [[28.61, 77.21], [19.08, 72.88], [51.5, -.12], [40.71, -74], [35.68, 139.69], [-33.87, 151.2], [1.35, 103.8], [25.2, 55.27], [48.85, 2.35], [-23.55, -46.63], [37.77, -122.4], [-1.29, 36.82], [55.75, 37.62], [-33.92, 18.42]];
  const arcs = to.map((t, i) => {
    const a = at(...HOME), b = at(...t), ang = a.angleTo(b), pts = Array.from({ length: 49 }, (_, k) => { const f = k / 48; return a.clone().multiplyScalar(Math.sin((1 - f) * ang)).add(b.clone().multiplyScalar(Math.sin(f * ang))).divideScalar(Math.sin(ang)).multiplyScalar(1.003 + Math.sin(f * Math.PI) * ang * .16); });
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { h: { value: 0 } }, vertexShader: 'varying float f; void main(){ f = uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying float f; uniform float h; void main(){ float d = h-f; if (d < 0.) discard; gl_FragColor = vec4(vec3(.93,.89,.86), .16 + .8*exp(-d*7.)*(1.-smoothstep(1.,1.6,h))); }' });
    ball.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, .0026, 6), m));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(.008, 12, 8), new THREE.MeshBasicMaterial({ color: '#efe7e0' })); dot.position.copy(b).multiplyScalar(1.003); ball.add(dot);
    return { m, o: i * .37 % 1 };
  });
  const home = new THREE.Mesh(new THREE.SphereGeometry(.015, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffffff' })); home.position.copy(at(...HOME, 1.004)); ball.add(home);

  const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  size(); addEventListener('resize', size);
  const unit = 2 * 10 * Math.tan(12 * D);           // how much of the scene the screen's height covers
  return { render(end, turn, clock, near) {
    const wide = Math.min(1, cam.aspect / 1.15), r = mix(.62, .39, end) * unit * mix(Math.max(.62, wide), wide, end);
    tilt.scale.setScalar(r); tilt.position.y = mix(-.5 * unit - r * .36 - (1 - near) * .5, -.27 * unit, end); tilt.rotation.x = mix(-.62, .05, end);
    ball.rotation.y = -(77 + 90) * D - turn * .16 + Math.sin(clock * .09) * .22 + .5 - end * .1;
    arcs.forEach(({ m, o }) => { m.uniforms.h.value = ((clock * .16 + o) % 1) * 1.9; });
    gl.render(scene, cam);
  } };
}
