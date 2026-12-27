// V10 · the opening's plane: the inside of a small jump plane, looking at its door. The door rolls up behind the wall, the lamp
// goes from red to green, and the camera can walk out through it. The canvas is see-through where the outside is, so the page's
// own sky shows there. Metres, with the eye at 0 and the doorway at z = 0.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const LENS = 1.5;
export const DOOR = { w: .74, top: .98, floor: -1.02 };      // half as wide as it is

export async function door(sec) {
  const THREE = await import('three');
  const { RoundedBoxGeometry } = await import('three/addons/geometries/RoundedBoxGeometry.js');
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const canvas = document.createElement('canvas'); canvas.className = 'opening__cabin'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); gl.setClearColor(0, 0); gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const world = new THREE.Scene(), eye = new THREE.PerspectiveCamera(2 * Math.atan(.5 / LENS) * 180 / Math.PI, 1, .02, 40); eye.rotation.order = 'ZYX';
  { const p = new THREE.PMREMGenerator(gl); world.environment = p.fromScene(new RoomEnvironment(), .04).texture; world.environmentIntensity = .10; p.dispose(); }
  const { w: DW, top: DT, floor: FL } = DOOR, R = .20;
  // the wall leans in over your head, as a fuselage does
  const bend = (y) => .30 * Math.max(0, y - .35) ** 2 + .10 * Math.max(0, -.45 - y) ** 2;

  /* ── surfaces ── */
  const paint = (w, h, draw, rx = 1, ry = 1, colour = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t; };
  let n = 5; const rnd = () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
  // quilted lining, stitched in diamonds
  const quilt = (x, w, h) => { const d = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i / w + j / h) % 1, v = (i / w - j / h + 1) % 1, a = Math.min(u, 1 - u), b = Math.min(v, 1 - v), k = Math.min(a, b) * 2, s = 60 + 185 * Math.pow(clamp(k * 1.3), .42) + (rnd() - .5) * 12, o = (j * w + i) * 4; d.data[o] = d.data[o + 1] = d.data[o + 2] = s; d.data[o + 3] = 255; } x.putImageData(d, 0, 0); };
  const lining = new THREE.MeshStandardMaterial({ color: '#4f5759', roughness: .82, metalness: .05, bumpMap: paint(256, 256, quilt, 5.5, 5.5, false), bumpScale: 5 });
  const metal = new THREE.MeshStandardMaterial({ color: '#868d8e', roughness: .42, metalness: .55 }), dark = new THREE.MeshStandardMaterial({ color: '#23262a', roughness: .6, metalness: .4 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: .38, metalness: .1 }), strap = new THREE.MeshStandardMaterial({ color: '#c8372b', roughness: .9 });
  const add = (g, m, x = 0, y = 0, z = 0, into = world) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; into.add(o); return o; };

  /* ── the wall, from the doorway outwards ── */
  const outline = (grow) => { const a = DW + grow, t = DT + grow, r = R + grow * .6, p = []; const arc = (cx, cy, from) => { for (let i = 0; i <= 14; i++) { const k = from + i / 14 * Math.PI / 2; p.push([cx + Math.cos(k) * r, cy + Math.sin(k) * r]); } }; p.push([a, FL - grow * .2]); for (let i = 1; i < 12; i++) p.push([a, mix(FL, t - r, i / 12)]); arc(a - r, t - r, 0); arc(-a + r, t - r, Math.PI / 2); for (let i = 11; i > 0; i--) p.push([-a, mix(FL, t - r, i / 12)]); p.push([-a, FL - grow * .2]); return p; };
  const skin = (rings, m) => { const pos = [], uv = [], idx = [], c = rings[0].length; rings.forEach((r) => r.forEach(([x, y, z]) => { pos.push(x, y, z); uv.push(x / 2, y / 2); })); for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < c - 1; i++) { const a = k * c + i; idx.push(a, a + c, a + 1, a + 1, a + c, a + c + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); m.side = THREE.DoubleSide; return add(g, m); };
  const at = (grow, z) => outline(grow).map(([x, y]) => [x, y, bend(y) + z]);
  { const base = outline(.15), far = base.map(([x, y]) => { const k = 6; return Math.abs(x) >= DW + .1 && y < DT - .1 ? [Math.sign(x) * k, y] : [x * (y > DT ? 1 + (k / (DW + .15) - 1) * Math.min(1, Math.abs(x) / (DW + .15)) ** 1 : 1), y + (y > DT - .1 ? 2.4 : 0)]; }), rings = [];
    for (let i = 0; i <= 26; i++) { const t = (i / 26) ** 1.6; rings.push(base.map(([x, y], j) => { const X = mix(x, far[j][0], t), Y = mix(y, far[j][1], t); return [X, Y, bend(Y)]; })); } skin(rings, lining); }
  // the frame: a lip standing proud of the lining, then the jamb going out through the skin
  skin([at(.155, -.01), at(.150, .034), at(.140, .044), at(.040, .044), at(.018, .040), at(.004, .026), at(0, 0), at(0, -.17)], metal);
  { const g = new THREE.SphereGeometry(.0085, 10, 8), p = outline(.092), m = []; let run = 0; for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); while (run < L) { const t = run / L, x = mix(p[i - 1][0], p[i][0], t), y = mix(p[i - 1][1], p[i][1], t); m.push(new THREE.Matrix4().makeTranslation(x, y, bend(y) + .044)); run += .082; } run -= L; } const o = new THREE.InstancedMesh(g, metal, m.length); m.forEach((k, i) => o.setMatrixAt(i, k)); world.add(o); }
  // ribs and stringers
  const along = (x, y0, y1, w, d) => { const s = 26, rows = []; for (let i = 0; i <= s; i++) { const y = mix(y0, y1, i / s), z = bend(y); rows.push([[x - w, y, z], [x - w, y, z + d], [x - w * .2, y, z + d], [x + w * .2, y, z + d], [x + w, y, z + d], [x + w, y, z]]); } return skin(rows, metal); };
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) along(s * (1.20 + i * .62), FL - .1, 3.2, .034, .085);
  for (const y of [-.62, -.12, .38]) for (const s of [-1, 1]) add(new THREE.BoxGeometry(4, .035, .05), metal, s * (DW + .2 + 2), y, bend(y) + .02);
  add(new THREE.BoxGeometry(9, .05, .07), metal, 0, 1.42, bend(1.42) + .03);

  /* ── the floor: dark tread plate, a striped edge at the door ── */
  const tread = paint(256, 256, (x) => { x.fillStyle = '#555'; x.fillRect(0, 0, 256, 256); x.lineCap = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 11; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const f = (i + j) % 2 ? 1 : -1, cx = 32 + i * 64, cy = 32 + j * 64; x.beginPath(); x.moveTo(cx - 17, cy - 17 * f); x.lineTo(cx + 17, cy + 17 * f); x.stroke(); } }, 16, 8, false);
  add(new THREE.PlaneGeometry(12, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a4f54', roughness: .46, metalness: .55, bumpMap: tread, bumpScale: 3 }), 0, FL, 3).castShadow = false;
  const tape = paint(512, 64, (x) => { x.fillStyle = '#f2b705'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#17181a'; for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 64, 64); x.lineTo(i * 64 + 32, 64); x.lineTo(i * 64 + 96, 0); x.lineTo(i * 64 + 64, 0); x.fill(); } }, 2, 1);
  add(new THREE.PlaneGeometry(DW * 2 + .30, .12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tape, roughness: .7 }), 0, FL + .003, .13).castShadow = false;
  add(new RoundedBoxGeometry(DW * 2 + .02, .05, .20, 3, .012), metal, 0, FL - .024, -.075);

  /* ── the door: slats that roll up behind the wall ── */
  const roll = new THREE.Group(), slat = new RoundedBoxGeometry(DW * 2 + .1, .118, .022, 4, .009), SL = 17; world.add(roll);
  const white = new THREE.MeshStandardMaterial({ color: '#dfe2df', roughness: .5, metalness: .15 });
  for (let i = 0; i < SL; i++) add(slat, white, 0, FL + .06 + i * .1225, -.085, roll);
  add(new RoundedBoxGeometry(DW * 2 + .1, .05, .04, 4, .012), dark, 0, FL + .022, -.08, roll); add(new RoundedBoxGeometry(.30, .03, .05, 4, .013), yellow, 0, FL + .13, -.055, roll);

  /* ── things to hold on to ── */
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[.03, -.42], [.10, -.40], [.115, -.34], [.115, 0], [.115, .34], [.10, .40], [.03, .42]].map(([z, y]) => new THREE.Vector3(s * (DW + .245), y + .02, bend(y) + z))); add(new THREE.TubeGeometry(c, 50, .017, 12), yellow); for (const y of [-.42, .42]) add(new THREE.CylinderGeometry(.034, .034, .012, 20).rotateX(Math.PI / 2), yellow, s * (DW + .245), y + .02, bend(y) + .02); }
  add(new THREE.CylinderGeometry(.007, .007, 12, 8).rotateZ(Math.PI / 2), metal, 0, 1.21, .62);
  const straps = [-1.62, -1.30, 1.42, 1.74].map((x, i) => { const g = new THREE.Group(); g.position.set(x, 1.21, .62); world.add(g); add(new THREE.TorusGeometry(.03, .006, 8, 20).rotateY(Math.PI / 2), metal, 0, -.02, 0, g); add(new THREE.BoxGeometry(.034, .42 + (i % 2) * .1, .004), strap, 0, -.26 - (i % 2) * .05, 0, g); add(new THREE.TorusGeometry(.036, .008, 8, 20), metal, 0, -.51 - (i % 2) * .1, 0, g); return g; });

  /* ── the lamp by the door ── */
  const box = add(new RoundedBoxGeometry(.13, .25, .06, 4, .014), dark, DW + .25, .72, bend(.72) + .04), bulbs = [['#ff2a1a', .055], ['#25ff6a', -.055]].map(([c, y]) => { const m = new THREE.MeshStandardMaterial({ color: '#1a1a1a', emissive: c, emissiveIntensity: 0, roughness: .25 }); add(new THREE.SphereGeometry(.036, 24, 14, 0, 6.3, 0, 1.6).rotateX(Math.PI / 2), m, box.position.x, .72 + y, box.position.z + .028).castShadow = false; const p = new THREE.PointLight(c, 0, 5, 1.6); p.position.set(box.position.x - .05, .72 + y, box.position.z + .24); world.add(p); return { m, p }; });

  /* ── light: a dim cabin lamp behind us, and the day coming in ── */
  const lamp = new THREE.PointLight('#ffd9ae', 5.5, 9, 1.5); lamp.position.set(-.5, 1.5, 2.3); const day = new THREE.SpotLight('#dcecff', 0, 14, .62, .55, 1.1); day.position.set(-.5, 1.75, -3.2); day.target.position.set(.15, -1, 1.5); day.castShadow = true; day.shadow.mapSize.set(1024, 1024); day.shadow.bias = -.0015; day.shadow.radius = 5;
  const spill = new THREE.PointLight('#cfe4ff', 0, 5, 1.3); spill.position.set(0, -.1, .55); world.add(lamp, day, day.target, spill);
  // whoever is standing there leaves a shadow
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform float k; void main(){ gl_FragColor = vec4(0.,0.,0., smoothstep(1.,.1,length(u))*k); }' })); blob.renderOrder = 2; world.add(blob);

  /* ── out there: wisps of cloud rushing up past us ── */
  const air = new THREE.Group(); world.add(air); const wisps = [];
  for (let i = 0; i < 16; i++) { const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: false, uniforms: { k: { value: 0 }, s: { value: rnd() * 50 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `precision highp float; varying vec2 u; uniform float k, s; float h(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); } float v(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 q = u*2.-1.; float n = v(u*vec2(4.,2.2)+s)*.55+v(u*vec2(9.,4.)+s)*.3+v(u*vec2(19.,8.)+s)*.15, r = 1.-smoothstep(.15,1.,length(q)); gl_FragColor = vec4(.96,.98,1., smoothstep(.30,.85,n*.8+r*.45)*r*k); }` });
    const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m), a = (i % 2 ? 1 : -1) * (.5 + 1.7 * rnd()); o.renderOrder = 8; air.add(o); wisps.push({ o, m, x: a, z: -1.6 - 3.2 * rnd(), y: rnd(), v: .8 + .6 * rnd() }); o.scale.set(1.2 + .9 * rnd(), 2.2 + 1.5 * rnd(), 1); }
  sec.append(canvas);

  let W = 1, H = 1, F = 1;
  const api = {
    canvas, seat: 3,
    resize(w, h) { [W, H] = [w, h]; F = H * LENS; gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.setSize(W, H, false); eye.aspect = W / H; eye.updateProjectionMatrix(); api.seat = Math.max(4.0, LENS * (DW * 2 + .62) / (W / H)); },
    // where something at x, y, z is on the screen, and how many pixels a metre is there
    spot(x, y, z) { const v = new THREE.Vector3(x, y, z).applyMatrix4(eye.matrixWorldInverse), k = F / Math.max(.05, -v.z); return { x: W / 2 + v.x * k, y: H / 2 - v.y * k, k }; },
    look({ x = 0, y = 0, z = 3, pitch = 0, bank = 0 }) { eye.position.set(x, y, z); eye.rotation.set(pitch, 0, bank); eye.updateMatrixWorld(); },
    // up: how far the door has rolled up. go: red to green. who: { x, z, k } the shadow. rush: 0–1, how thick the wisps are; fell: metres
    draw({ up, go, clock, who, rush, fell }) {
      const inside = eye.position.z > -.35; canvas.style.visibility = inside || rush > .003 ? 'visible' : 'hidden'; if (!inside && rush <= .003) return;
      roll.position.y = up * 2.12; const l = up ** .8, on = go ? [0, 1] : [1, 0], jolt = Math.sin(clock * 31) * .0016;
      bulbs.forEach(({ m, p }, i) => { m.emissiveIntensity = on[i] * 4; p.intensity = on[i] * (i ? .6 : 1.3); });
      day.intensity = 34 * l; spill.intensity = 1.7 * l; lamp.intensity = 5.5; world.environmentIntensity = .10 + .04 * l;
      straps.forEach((g, i) => { g.rotation.x = (Math.sin(clock * (5 + i)) * .10 - .30) * l; g.rotation.z = Math.sin(clock * 2.1 + i) * .05; });
      blob.position.set(who.x, FL + .006, who.z); blob.scale.set(.95, 1, .5); blob.material.uniforms.k.value = who.k; roll.position.x = jolt;
      for (const w of wisps) { const y = ((w.y + fell * w.v / 7) % 1) * 7 - 3.5; w.o.position.set(eye.position.x + w.x, eye.position.y + y, eye.position.z + w.z); w.m.uniforms.k.value = rush * clamp((3.5 - Math.abs(y)) / 1.2) * .6; w.o.visible = rush > .003; }
      gl.render(world, eye);
    },
  };
  return api;
}
