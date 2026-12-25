// V6 · the captain's hat: a peaked cap modelled in three.js and printed with the same dot screen as the
// portrait, so the two read as one picture. It leans a little with the cursor.
export async function captainsHat(canvas, { reduce, ptr }) {
  let THREE;
  try { THREE = await import('three'); } catch { return; }
  const W = canvas.width, H = canvas.height, ctx = canvas.getContext('2d');
  let gl;
  try { gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { return; }
  gl.setSize(W, H, false); gl.toneMapping = THREE.NeutralToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, W / H, .1, 50);
  cam.position.set(0, 1.7, 9.4); cam.lookAt(0, .32, 0);

  { // a photographer's studio: big soft window to the left, dark behind
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#dfe6f2'); g.addColorStop(.5, '#8d8f98'); g.addColorStop(1, '#4b3b30'); x.fillStyle = g; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#fff'; x.fillRect(170, 40, 60, 90); x.fillRect(330, 56, 26, 60); x.fillStyle = '#111'; x.fillRect(250, 60, 44, 120);
    const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    scene.environment = new THREE.PMREMGenerator(gl).fromEquirectangular(t).texture; scene.environmentIntensity = 1.15;
  }
  const key = new THREE.DirectionalLight(0xfff1dd, 3); key.position.set(-3.5, 5, 5); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -.001; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4 }); scene.add(key);

  const weave = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); for (let j = 0; j < 128; j += 2) for (let i = 0; i < 128; i += 2) { const v = 128 + ((i + j) / 2 % 2 ? 34 : -34) + (Math.random() - .5) * 40; x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(i, j, 2, 2); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 5); return t; })();
  const cloth = new THREE.MeshStandardMaterial({ color: '#fbf9f4', roughness: .86, bumpMap: weave, bumpScale: .6, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#14151b', roughness: .8, bumpMap: weave, bumpScale: 1, side: THREE.DoubleSide });
  const patent = new THREE.MeshPhysicalMaterial({ color: '#07070a', roughness: .22, clearcoat: 1, clearcoatRoughness: .06, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: '#e0a83a', metalness: 1, roughness: .28 });

  const hat = new THREE.Group(); scene.add(hat);
  // surfaces swept round the head: rings of [radius, height], front (+z) at angle 0
  const sweep = (fn, rings, from = -Math.PI, to = Math.PI, seg = 160) => {
    const pos = [], uv = [], idx = [];
    for (let k = 0; k <= rings; k++) for (let i = 0; i <= seg; i++) { const a = from + (to - from) * i / seg, [r, y] = fn(k / rings, a); pos.push(Math.sin(a) * r, y, Math.cos(a) * r * 1.1); uv.push(i / seg, k / rings); }
    for (let k = 0; k < rings; k++) for (let i = 0; i < seg; i++) { const a = k * (seg + 1) + i, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; hat.add(o); return o; };
  const front = (a) => (Math.cos(a) + 1) / 2, smooth = (t) => t * t * (3 - 2 * t);
  const BAND = .36, rimY = (a) => .74 + .42 * front(a) ** 1.6, rimR = (a) => 1.36 + .05 * Math.cos(2 * a);
  add(sweep((t) => [1.015 + .02 * Math.sin(t * Math.PI), t * BAND], 6), black);                        // the band
  add(sweep((t, a) => { const s = Math.sin(t * Math.PI / 2); return [1.0 + (rimR(a) - 1.0) * smooth(t) ** .8, BAND + (rimY(a) - BAND) * s + .012 * Math.sin(a * 7) * Math.sin(t * Math.PI)]; }, 26), cloth);   // the sides, flaring out
  add(sweep((t, a) => [rimR(a) * (1 - t) + .0001, rimY(a) * (1 - t) + .98 * t + .17 * Math.sin(Math.min(1, t * 1.5) * Math.PI) * .55], 22), cloth);   // the top
  const rope = (fn, r, m, from, to, n = 200) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 81 }, (_, i) => fn(from + (to - from) * i / 80))), n, r, 10, false), m);
  const at = (a, r, y) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r * 1.1);
  rope((a) => at(a, rimR(a) + .004, rimY(a)), .022, cloth, -Math.PI, Math.PI);                         // piping round the crown
  rope((a) => at(a, 1.03, BAND + .005), .012, black, -Math.PI, Math.PI);
  // the peak: patent leather, dipping over the brow, with a braided edge and oak leaves in gold wire
  const SPAN = 1.12, reach = (a) => .56 * Math.cos(a / SPAN * Math.PI / 2) ** .62, peak = (t, a) => { const q = Math.max(0, reach(a) || 0); return [1.02 + q * t, .03 - .36 * q * t - .2 * q * t * t]; };
  add(sweep(peak, 16, -SPAN, SPAN, 100), patent);
  rope((a) => { const [r, y] = peak(1, a); return at(a, r, y); }, .017, patent, -SPAN * .995, SPAN * .995);
  for (const side of [-1, 1]) for (let i = 0; i < 9; i++) for (const row of [0, 1]) {
    const a = side * (.13 + i * .092), [r, y] = peak(.6 + (row ? .2 : -.02), a), leaf = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), gold);
    leaf.scale.set(.052, .012, .024); leaf.position.copy(at(a, r, y + .012)); leaf.rotation.set(.5, a, side * (row ? .5 : -.35)); leaf.castShadow = true; hat.add(leaf);
  }
  // gold braid across the band, held by a button at each end
  for (let k = 0; k < 3; k++) rope((a) => at(a, 1.055 + .016 * Math.cos(a * 46 + k * 2.09), .085 + .016 * Math.sin(a * 46 + k * 2.09)), .017, gold, -1.25, 1.25, 700);
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(.05, 24, 16), gold); b.position.copy(at(s * 1.27, 1.06, .085)); hat.add(b); }
  // the badge: a crest between two wings
  const badge = new THREE.Group(); badge.position.copy(at(0, 1.2, .55)); badge.rotation.x = -.16; hat.add(badge);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(.125, .125, .04, 48), gold); disc.rotation.x = Math.PI / 2; badge.add(disc);
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(.098, .098, .045, 48), new THREE.MeshPhysicalMaterial({ color: '#c81f12', roughness: .25, clearcoat: 1 })); inner.rotation.x = Math.PI / 2; badge.add(inner);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .03 : .072; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const st = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: .012, bevelSize: .004, bevelThickness: .004 }), gold); st.position.z = .022; badge.add(st);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), gold), L = .2 - i * .025; f.scale.set(L, .021, .016); f.position.set(s * (.11 + L * .92), .058 - i * .031, -.012 - Math.abs(L) * .12); f.rotation.set(0, s * .24, s * (.2 - i * .06)); f.castShadow = true; badge.add(f); }

  // the portrait's dot screen
  const dots = (() => { const c = document.createElement('canvas'); c.width = c.height = 6; const x = c.getContext('2d'); x.fillStyle = 'rgba(46,22,12,.22)'; [[0, 0], [6, 0], [0, 6], [6, 6], [3, 3]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 1.25, 0, 7); x.fill(); }); return ctx.createPattern(c, 'repeat'); })();
  const draw = (rx, ry) => {
    hat.rotation.set(.1 + rx, .1 + ry, -.045); gl.render(scene, cam);
    ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H); ctx.drawImage(gl.domElement, 0, 0);
    ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = dots; ctx.fillRect(0, 0, W, H);
  };
  draw(0, 0);
  if (reduce) return;
  let on = true, lx = 9, ly = 9;
  new IntersectionObserver(([e]) => { on = e.isIntersecting; if (on) requestAnimationFrame(tick); }).observe(canvas);
  function tick() {
    if (!on) return; requestAnimationFrame(tick);
    if (Math.abs(ptr.x - lx) + Math.abs(ptr.y - ly) < .003) return;
    lx = ptr.x; ly = ptr.y; draw(ly * .05, lx * .09);
  }
}
