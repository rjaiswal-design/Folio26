// V7 · the shape of the cabin window, shared by the page (ride.js) and by the light bake (tools/bake.html).
//
//   Every ring of the window is a rounded rectangle. s runs outwards: 0 is the edge of the glass, 1 the outer
//   edge of the bezel; rise(s) is how far that ring stands off the wall (+ towards us). One unit is roughly
//   the height of the whole bezel.
export const ring = (s) => ({ a: .25 + .135 * s, b: .325 + .18 * s, r: .235 + .125 * s });

const P = [
  [-.02, -.152], [0, -.150], [.075, -.139],                    // the pane, and the pale frame that holds it
  [.092, -.144], [.108, -.144], [.125, -.128],                 // rubber seal
  [.22, -.112], [.236, -.119], [.25, -.119], [.268, -.088],    // the track the shade runs in
  [.30, -.060], [.36, -.027], [.44, .006], [.54, .029], [.65, .042], [.75, .043], [.85, .032], [.93, .008], [.98, -.020], [1, -.036],   // the bezel, one soft roll
  [1.02, -.036], [1.045, -.006], [1.07, 0], [1.2, 0],          // shadow gap, wall
];
const D = P.slice(1).map((p, i) => (p[1] - P[i][1]) / (p[0] - P[i][0]));
const M = P.map((_, i) => (i === 0 ? D[0] : i === P.length - 1 ? 0 : D[i - 1] * D[i] <= 0 ? 0 : 2 / (1 / D[i - 1] + 1 / D[i])));
export function rise(s) {      // smooth through the points above without overshooting (Fritsch–Carlson)
  if (s >= 1.07) return 0;
  let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++;
  const h = P[i + 1][0] - P[i][0], t = Math.min(1, Math.max(0, (s - P[i][0]) / h)), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * M[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * M[i + 1];
}
export const inside = (x, y, { a, b, r }) => { const X = Math.max(0, Math.abs(x) - a + r), Y = Math.max(0, Math.abs(y) - b + r); return Math.hypot(X, Y) - r + Math.min(0, Math.max(Math.abs(x) - a + r, Math.abs(y) - b + r)); };
export function ringAt(x, y) { let lo = -1.5, hi = 1.3; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (inside(x, y, ring(m)) > 0) lo = m; else hi = m; } return (lo + hi) / 2; }

// what the bake covers, either side of the middle
export const BAKE = { x: .6, y: .72 };
