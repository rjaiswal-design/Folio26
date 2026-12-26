// V9 · the plane in the loader: a puffy toy, made like the icons in the intro (../v8/puffs.js), white with one colour.
// The nose points along +x.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// a sphere pushed out towards a box. n: how square it is from the front
function pillow(w, h, d, n = 4.5, m = 2.3) {
  const g = new THREE.SphereGeometry(1, 64, 44), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = V().fromBufferAttribute(p, i), xy = (Math.abs(v.x) ** n + Math.abs(v.y) ** n) ** (1 / n), k = (xy ** m + Math.abs(v.z) ** m) ** (-1 / m);
    p.setXYZ(i, v.x * k * w / 2, v.y * k * h / 2, v.z * k * d / 2);
  }
  g.computeVertexNormals(); return g;
}
const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: .32, clearcoat: 1, clearcoatRoughness: .16, sheen: .3, ...o });
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };

function build(white, trim) {
  const g = new THREE.Group();
  // the body: round at the nose, drawn out and up at the tail
  const side = [[-1.3, 0], [-1.27, .07], [-1.05, .17], [-.6, .33], [0, .41], [.55, .42], [.92, .36], [1.14, .23], [1.23, .1], [1.25, 0]].map(([x, r]) => new THREE.Vector2(r, x));
  const body = new THREE.LatheGeometry(new THREE.SplineCurve(side).getPoints(80).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y)), 56); body.rotateZ(-Math.PI / 2);
  const p = body.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < 0) p.setY(i, p.getY(i) + x * x * .13); } body.computeVertexNormals();
  g.add(mesh(body, white));
  for (const s of [-1, 1]) {
    const wing = new THREE.Group(); wing.position.set(.12, -.12, s * .3); wing.rotation.set(s * -.1, s * .42, 0);
    const w = mesh(pillow(.62, 1.5, .17, 3), white, 0, 0, s * .62); w.rotation.x = Math.PI / 2; wing.add(w);
    const tip = mesh(pillow(.5, .3, .2, 3), trim, 0, .02, s * 1.27); tip.rotation.x = Math.PI / 2; wing.add(tip);
    const pod = mesh(new THREE.CapsuleGeometry(.13, .26, 12, 28), trim, .2, -.17, s * .56); pod.rotation.set(0, s * -.42, Math.PI / 2); wing.add(pod);
    g.add(wing);
    const back = mesh(pillow(.36, .72, .12, 3), white, -1.08, .2, s * .36); back.rotation.set(Math.PI / 2, 0, s * -.4); g.add(back);
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.SphereGeometry(.058, 20, 16), trim, .56 - i * .24, .12, s * (.372 - (i === 4 ? .02 : 0))));
  }
  const fin = mesh(pillow(.44, .78, .15, 3), trim, -1.12, .52, 0); fin.rotation.z = .42; g.add(fin);
  const glass = mesh(pillow(.3, .22, .56, 3), trim, .93, .2, 0); glass.rotation.z = -.62; g.add(glass);
  return g;
}

// one plane for the loader and the footer, which are never on screen together: it's drawn once and copied into their canvas
let one = null;
export const plane = () => (one ??= make());
function make() {
  const gl = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), white = gloss('#ffffff'), trim = gloss('#0fa35e');
  gl.setPixelRatio(1); gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, .1, 30); cam.position.set(0, 0, 8.2);
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .62;
  const key = new THREE.DirectionalLight('#fff6ea', 2.1); key.position.set(-1.4, 4.2, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 7; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 1, far: 12 }); scene.add(key);
  const g = build(white, trim); g.rotation.order = 'YZX'; scene.add(g);
  return {
    // roll: over its own length. pitch: nose up. yaw: towards us
    draw(ctx, color, roll, pitch, yaw) {
      const px = ctx.canvas.width; if (gl.domElement.width !== px) gl.setSize(px, px, false);
      trim.color.set(color); g.rotation.set(roll, yaw, pitch); gl.render(scene, cam);
      ctx.clearRect(0, 0, px, px); ctx.drawImage(gl.domElement, 0, 0);
    },
  };
}
