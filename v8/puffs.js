// V8 · the puffy icons in the intro: a soft, glossy tile each for INDmoney (investing), Zepto Cafe (a cup) and
// Zee5 (a TV). One renderer draws them all and copies each into its own little canvas in the sentence.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const SIZE = 256;
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

// a pillow: a sphere pushed out towards a box (a superellipsoid). n: how square it is from the front
function pillow(w, h, d, n = 4.5, m = 2.3) {
  const g = new THREE.SphereGeometry(1, 96, 64), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i), xy = (Math.abs(v.x) ** n + Math.abs(v.y) ** n) ** (1 / n), k = (xy ** m + Math.abs(v.z) ** m) ** (-1 / m);
    p.setXYZ(i, v.x * k * w / 2, v.y * k * h / 2, v.z * k * d / 2);
  }
  g.computeVertexNormals(); return g;
}

const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .16, sheen: .3, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
// a fat rounded stroke from a to b, and one along a curve
const stick = (a, b, r, m) => { const o = mesh(new THREE.CapsuleGeometry(r, a.distanceTo(b), 12, 28), m); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(V(0, 1), b.clone().sub(a).normalize()); return o; };
const noodle = (pts, r, m) => { const g = new THREE.Group(), c = new THREE.CatmullRomCurve3(pts); g.add(mesh(new THREE.TubeGeometry(c, 60, r, 20), m)); for (const p of [pts[0], pts[pts.length - 1]]) g.add(mesh(new THREE.SphereGeometry(r, 20, 16), m, p.x, p.y, p.z)); return g; };

const tile = (color) => mesh(pillow(2.1, 2.1, .95), gloss(color), 0, 0, -.42);

function investing() {
  const g = new THREE.Group(), bar = gloss('#ffffff'), up = gloss('#ffc62e', { roughness: .26 });
  g.add(tile('#12b76a'));
  [[-.5, -.36], [0, -.16], [.5, .06]].forEach(([x, top]) => g.add(stick(V(x, -.56, .16), V(x, top, .16), .165, bar)));
  const tip = V(.56, .64, .36);
  g.add(stick(V(-.62, .06, .36), V(-.16, .34, .36), .095, up), stick(V(-.16, .34, .36), V(.1, .2, .36), .095, up), stick(V(.1, .2, .36), tip, .095, up));
  g.add(stick(tip, V(.2, .64, .36), .095, up), stick(tip, V(.56, .28, .36), .095, up));
  return g;
}

function cafe() {
  const g = new THREE.Group(), cup = gloss('#fffaf0', { side: THREE.DoubleSide }), pink = gloss('#ff4f8b');
  g.add(tile('#6a2be0'));
  const c = new THREE.Group(); c.position.set(-.07, -.17, .4); c.rotation.x = .42; c.scale.setScalar(.88);
  const side = [[0, -.46], [.24, -.46], [.36, -.41], [.45, -.27], [.51, -.02], [.535, .26], [.52, .315], [.485, .325], [.455, .29], [.44, .16]].map(([x, y]) => new THREE.Vector2(x, y));
  c.add(mesh(new THREE.LatheGeometry(new THREE.SplineCurve(side).getPoints(70), 72), cup));
  c.add(mesh(new THREE.CylinderGeometry(.45, .43, .05, 48), gloss('#8a4b22', { roughness: .2 }), 0, .2, 0));
  const ear = mesh(new THREE.TorusGeometry(.2, .078, 20, 48), cup, .56, -.04, 0); ear.scale.y = 1.1; c.add(ear);
  const plate = mesh(pillow(1.42, 1.42, .17, 2, 2.4), pink, 0, -.5, 0); plate.rotation.x = Math.PI / 2; c.add(plate);
  g.add(c);
  g.steam = [-.27, .1].map((x) => { const s = noodle([V(x, .3), V(x + .09, .42), V(x - .04, .55), V(x + .06, .7)], .062, cup); s.position.z = .4; g.add(s); return s; });
  return g;
}

function telly() {
  const g = new THREE.Group(), body = gloss('#ff6a3d'), dark = gloss('#2a1650', { roughness: .12 }), light = gloss('#ffd23f');
  g.add(tile('#a5d8ff'));
  g.add(mesh(pillow(1.42, 1.06, .62, 4), body, 0, -.14, .3));
  g.add(mesh(pillow(.92, .76, .26, 3.6), dark, -.14, -.14, .53));
  const t = new THREE.Shape(); t.moveTo(-.1, -.14); t.lineTo(-.1, .14); t.lineTo(.14, 0); t.closePath();
  const play = new THREE.ExtrudeGeometry(t, { depth: .02, bevelEnabled: true, bevelThickness: .055, bevelSize: .055, bevelSegments: 10, curveSegments: 12 });
  g.add(mesh(play, gloss('#ffffff'), -.15, -.14, .66));
  g.add(mesh(new THREE.SphereGeometry(.075, 24, 18), light, .51, .06, .55), mesh(new THREE.SphereGeometry(.075, 24, 18), light, .51, -.16, .55));
  for (const s of [-1, 1]) { const end = V(s * .36, .74, .3); g.add(stick(V(s * .07, .36, .3), end, .05, body), mesh(new THREE.SphereGeometry(.095, 24, 18), light, end.x, end.y, end.z)); g.add(stick(V(s * .4, -.62, .3), V(s * .46, -.74, .3), .075, body)); }
  return g;
}

// for V9's NIFT card: a graduation cap
function study() {
  const g = new THREE.Group(), cap = gloss('#ffffff'), gold = gloss('#ffc62e', { roughness: .26 });
  g.add(tile('#f0372b'));
  const c = new THREE.Group(); c.position.set(0, -.02, .42); c.rotation.x = .62; g.add(c);
  c.add(mesh(new THREE.CylinderGeometry(.42, .36, .42, 48), cap, 0, -.24, 0));
  const top = mesh(pillow(1.12, 1.12, .2, 7, 2.2), cap, 0, .05, 0); top.rotation.set(Math.PI / 2, 0, Math.PI / 4); c.add(top);
  c.add(mesh(new THREE.SphereGeometry(.085, 24, 18), gold, 0, .17, 0));
  c.add(noodle([V(0, .17, 0), V(.34, .18, .1), V(.6, .12, .2), V(.64, -.12, .24), V(.64, -.34, .24)], .042, gold), stick(V(.64, -.36, .24), V(.64, -.5, .24), .085, gold));
  return g;
}

// one colour and white: the tile takes the colour, and so does whatever sits inside the shape (the coffee, the screen)
const MONO = ['#0fa35e', '#6428dc', '#f26a1b', '#e5342a'], INSIDE = ['8a4b22', '2a1650'];
function mono(g, i) {
  const back = g.children[0].material; back.color.set(MONO[i]);
  g.traverse((m) => { if (!m.isMesh || m.material === back) return; m.material.color.set(INSIDE.includes(m.material.color.getHexString()) ? MONO[i] : '#ffffff'); });
}

// one: V9 draws each icon in a single colour
export function puffs(canvases, { one = false } = {}) {
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  gl.setPixelRatio(1); gl.setSize(SIZE, SIZE, false); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 30); cam.position.set(0, 0, 6.6);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .62;
  const key = new THREE.DirectionalLight('#fff6ea', 2.1); key.position.set(-2.2, 3.4, 4.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -1.6, right: 1.6, top: 1.6, bottom: -1.6, near: 1, far: 12 }); scene.add(key);
  const items = [investing, cafe, telly, study].slice(0, canvases.length).map((make) => make()).map((g, i) => { if (one) mono(g, i); g.visible = false; scene.add(g); const c = canvases[i]; c.width = c.height = SIZE; return { g, ctx: c.getContext('2d') }; });
  return {
    draw(i, clock, ptr) {
      const { g, ctx } = items[i]; g.visible = true;
      g.rotation.set(-.05 + Math.sin(clock * .9 + i * 1.7) * .1 + ptr.y * .22, Math.sin(clock * .7 + i * 2.1) * .24 + ptr.x * .34, Math.sin(clock * .55 + i) * .035);
      g.steam?.forEach((s, k) => { s.position.y = Math.sin(clock * 1.8 + k * 1.4) * .035; });
      gl.render(scene, cam); g.visible = false;
      ctx.clearRect(0, 0, SIZE, SIZE); ctx.drawImage(gl.domElement, 0, 0);
    },
  };
}
