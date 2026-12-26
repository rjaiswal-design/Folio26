# V11 · bakes the two small figures: solids blended into each other (signed distances), then skinned with surface nets.
#   python3 v11/tools/people.py   ->   v11/assets/{walker,sitter}.bin
# Metres, y up, feet at 0. File: uint32 vertices, uint32 indices, then float32 positions, int8x4 normals, uint8x4 colour + shade, uint32 indices.
import numpy as np, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); V = lambda *a: np.array(a, np.float32)
def length(p): return np.sqrt((p * p).sum(-1))
def ball(p, c, r): return length(p - V(*c)) - r
def egg(p, c, r):
    r = V(*r); q = (p - V(*c)); k0 = length(q / r); k1 = length(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-6)
def limb(p, a, b, r0, r1):
    a, b = V(*a), V(*b); d = b - a; h = np.clip(((p - a) @ d) / (d @ d), 0, 1); return length(p - a - h[..., None] * d) - (r0 + (r1 - r0) * h)
def box(p, c, b, r=.01, yaw=0, pitch=0):
    q = p - V(*c)
    if yaw: s, k = np.sin(yaw), np.cos(yaw); q = np.stack([k * q[..., 0] - s * q[..., 2], q[..., 1], s * q[..., 0] + k * q[..., 2]], -1)
    if pitch: s, k = np.sin(pitch), np.cos(pitch); q = np.stack([k * q[..., 0] + s * q[..., 1], -s * q[..., 0] + k * q[..., 1], q[..., 2]], -1)
    q = np.abs(q) - V(*b) + r; return length(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def mix(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - h) + a * h - k * h * (1 - h)      # smooth union
def cut(a, b, k): return -mix(-a, b, k)
def tower(p, rows, cx=0, cz=0, lean=0):      # ovals stacked up: y, half depth (x), half width (z), offset in x
    y = p[..., 1]; R = np.array(rows, np.float32); f = lambda i: np.interp(y, R[:, 0], R[:, i]); a, b, o = f(1), f(2), f(3)
    q = np.sqrt(((p[..., 0] - cx - o) / a) ** 2 + ((p[..., 2] - cz) / b) ** 2); return np.maximum((q - 1) * np.minimum(a, b) * .9, np.maximum(R[0, 0] - y, y - R[-1, 0]))
def noise(p, f):
    q = p * f; return (np.sin(q[..., 0] * 1.7 + 1.3 * np.sin(q[..., 1] * 1.1 + q[..., 2])) * np.cos(q[..., 1] * 1.3 + np.sin(q[..., 2] * 1.9)) + .5 * np.sin(q[..., 1] * 2.9 + q[..., 0] * 1.3) * np.sin(q[..., 2] * 2.3 + 1)) / 1.5
SUIT, SUIT2, SHOE, SKIN, HAIR, WHITE, CASE, BAND, GOLD, TROUSER, SHIRT = (27, 38, 56), (22, 31, 47), (16, 15, 17), (196, 140, 108), (34, 23, 19), (240, 238, 232), (62, 34, 22), (17, 18, 22), (214, 164, 52), (43, 41, 48), (236, 229, 212)

def head(p, c, face=0.):      # face: which way it looks, from +x round to -z
    q = p - V(*c); s, k = np.sin(face), np.cos(face); q = np.stack([k * q[..., 0] - s * q[..., 2], q[..., 1], s * q[..., 0] + k * q[..., 2]], -1)
    skull = egg(q, (-.012, .03, 0), (.098, .108, .078)); jaw = egg(q, (.030, -.045, 0), (.062, .072, .056)); f = mix(skull, jaw, .05)
    f = mix(f, limb(q, (.082, .012, 0), (.102, -.020, 0), .010, .014), .018); f = mix(f, ball(q, (.078, -.052, 0), .017), .016); f = mix(f, egg(q, (.066, -.094, 0), (.022, .018, .024)), .03)
    f = cut(f, egg(q, (.094, .010, .030), (.016, .012, .017)), .012); f = cut(f, egg(q, (.094, .010, -.030), (.016, .012, .017)), .012)
    ears = np.minimum(egg(q, (-.008, -.004, .080), (.020, .032, .011)), egg(q, (-.008, -.004, -.080), (.020, .032, .011))); neck = limb(p, (c[0] - .012, c[1] - .05, c[2]), (c[0] - .020, c[1] - .20, c[2]), .050, .056)
    skin = mix(mix(f, ears, .008), neck, .03)
    hair = cut(egg(q, (-.022, .046, 0), (.104, .108, .088)), box(q, (.115, -.02, 0), (.075, .10, .2), .03), .02); hair = cut(hair, box(q, (0, -.13, 0), (.2, .09, .2), .02), .02)
    bun = egg(q, (-.128, .035, 0), (.042, .044, .046)); return skin, mix(hair, bun, .018) + noise(q, 60) * .0012, q
def cap(q):      # a captain's cap, sitting on the head
    t = -.10; k, s = np.cos(t), np.sin(t); q = np.stack([k * q[..., 0] + s * q[..., 1], -s * q[..., 0] + k * q[..., 1], q[..., 2]], -1)
    band = tower(q, [(.070, .110, .096, -.012), (.122, .114, .100, -.010)]); top = mix(tower(q, [(.118, .112, .100, -.010), (.165, .155, .142, .004), (.186, .150, .138, .004)]), egg(q, (.004, .180, 0), (.142, .034, .130)), .02) - .004
    vis = np.maximum(np.abs(q[..., 1] - .078 + .42 * np.maximum(q[..., 0] - .075, 0) + 3.0 * q[..., 2] ** 2 * .5) - .005, np.maximum(np.sqrt((q[..., 0] - .055) ** 2 + (q[..., 2] * 1.02) ** 2) - .118, .060 - q[..., 0]))
    badge = egg(q, (.112, .136, 0), (.014, .024, .034)); return band, top, vis, badge

def walker(p):      # walking towards +x, a case in the near hand
    g = noise(p, 26) * .0045 + noise(p, 11) * .004
    leg = lambda z, hip, knee, ankle: mix(limb(p, (hip, .90, z), (*knee, z), .098, .070), limb(p, (*knee, z), (*ankle, z), .070, .062), .03)
    legs = np.minimum(leg(.085, .01, (.145, .50), (.31, .115)), leg(-.085, -.01, (-.045, .49), (-.285, .150))); legs = mix(legs, egg(p, (0, .90, 0), (.120, .12, .165)), .06) + g * 1.3
    shoe = lambda x, y, z, up: mix(limb(p, (x, y + .012, z), (x + .20 * np.cos(up), y - .20 * np.sin(up) + .004, z), .043, .036), limb(p, (x, y + .012, z), (x - .035, y + .008, z), .042, .036), .02)
    shoes = np.minimum(shoe(.315, .046, .085, -.10), shoe(-.315, .118, -.085, .42)); shoes = np.maximum(shoes, -p[..., 1] + .002)
    coat = tower(p, [(.775, .150, .200, -.015), (.90, .138, .186, -.008), (1.08, .118, .160, .004), (1.26, .136, .186, .006), (1.38, .128, .200, -.004), (1.445, .096, .165, -.014), (1.49, .062, .080, -.018)]) - .008
    arm = lambda z, e, w: mix(limb(p, (-.015, 1.395, z * .93), (*e, z * 1.12), .066, .055), limb(p, (*e, z * 1.12), (*w, z * 1.14), .055, .044), .02)
    sleeve = mix(arm(.205, (-.045, 1.12), (-.015, .875)), arm(-.205, (.05, 1.13), (.215, .960)), .001); coat = mix(coat, sleeve, .028)
    vee = np.maximum(np.abs(p[..., 2]) - np.clip((p[..., 1] - 1.16) * .20, 0, .06), 1.17 - p[..., 1]); open_ = np.maximum(vee, .03 - p[..., 0]); coat = cut(coat + g, open_, .008)
    shirt = np.minimum(tower(p, [(1.10, .100, .130, .016), (1.26, .122, .150, .010), (1.38, .114, .150, .000), (1.45, .082, .110, -.010)]), tower(p, [(1.435, .066, .070, -.014), (1.505, .060, .062, -.012)]) - .004)
    cuffs = np.minimum(ball(p, (-.013, .862, .234), .043), ball(p, (.228, .950, -.234), .043)); tie = np.maximum(np.abs(p[..., 2]) - .021, np.maximum(np.abs(p[..., 1] - 1.30) - .17, np.abs(p[..., 0] - np.interp(p[..., 1], [1.12, 1.28, 1.46], [.128, .136, .062])) - .010))
    hands = np.minimum(limb(p, (-.012, .835, .234), (-.004, .775, .234), .036, .034), limb(p, (.240, .935, -.234), (.285, .890, -.232), .034, .028))
    case = box(p, (.010, .565, .236), (.225, .160, .055), .022, pitch=-.05)
    grip = np.maximum(np.abs(np.sqrt(((p[..., 0] + .004) / 1.5) ** 2 + (p[..., 1] - .725) ** 2) - .040) - .010, np.abs(p[..., 2] - .234) - .013); locks = np.minimum(box(p, (-.110, .705, .292), (.022, .016, .006), .003), box(p, (.125, .693, .292), (.022, .016, .006), .003))
    skin, hair, q = head(p, (.012, 1.625, 0)); band, top, vis, badge = cap(q)
    return [(legs, SUIT2), (shoes, SHOE), (coat, SUIT), (shirt, WHITE), (cuffs, WHITE), (tie, (28, 30, 40)), (np.minimum(skin, hands), SKIN), (hair, HAIR), (case, CASE), (grip, (30, 18, 13)), (locks, GOLD), (np.minimum(band, vis), BAND), (top, WHITE), (badge, GOLD)]

def sitter(p):      # on a chair, back to us, facing -z; looks round to the screen on the right
    g = noise(p, 22) * .0055 + noise(p, 9) * .006; P = np.stack([-p[..., 2], p[..., 1], p[..., 0]], -1)      # P: x is forwards
    torso = tower(P, [(.572, .124, .168, -.012), (.62, .118, .160, -.01), (.82, .122, .172, .02), (.98, .122, .198, .035), (1.05, .092, .165, .040), (1.10, .058, .078, .044)]) - .010
    arm = lambda z, e, w: mix(limb(P, (.035, 1.005, z * .93), e, .068, .058), limb(P, e, w, .058, .042), .025)
    shirt = mix(torso, np.minimum(arm(.205, (.085, .755, .285), (.330, .775, .235)), arm(-.205, (.085, .755, -.285), (.335, .775, -.130))), .035) + g
    shirt = mix(shirt, tower(P, [(1.075, .066, .072, .044), (1.125, .058, .062, .050)]) - .004, .012)
    hands = np.minimum(limb(P, (.345, .775, .228), (.415, .772, .200), .034, .026), limb(P, (.350, .775, -.125), (.420, .772, -.100), .034, .026))
    hips = egg(P, (-.01, .515, 0), (.158, .105, .190)); leg = lambda z, k, a: mix(limb(P, (.02, .515, z), k, .094, .070), limb(P, k, a, .070, .056), .03)
    legs = mix(hips, np.minimum(leg(.095, (.410, .510, .150), (.360, .110, .185)), leg(-.095, (.430, .510, -.130), (.470, .110, -.140))), .05) + g * .7; belt = tower(P, [(.555, .136, .178, -.012), (.590, .132, .172, -.010)]) - .008
    shoes = np.minimum(limb(P, (.335, .048, .188), (.540, .036, .205), .043, .036), limb(P, (.445, .048, -.142), (.650, .036, -.150), .043, .036)); shoes = np.maximum(shoes, -p[..., 1] + .002)
    skin, hair, q = head(P, (.075, 1.265, 0), -.62); return [(shirt, SHIRT), (np.minimum(skin, hands), SKIN), (hair, HAIR), (legs, TROUSER), (belt, (24, 17, 14)), (shoes, SHOE)]

def skin(parts, lo, hi, h):
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / h).astype(int); ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]
    D = np.empty(n, np.float32)
    for i in range(0, n[0], 24): D[i:i + 24] = np.min([d for d, _ in parts(np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1).astype(np.float32))], 0)
    S = D < 0; c = [S[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d] for a in (0, 1) for b in (0, 1) for d in (0, 1)]; k = sum(x.astype(np.int8) for x in c); act = (k > 0) & (k < 8); idx = -np.ones(act.shape, np.int32); cells = np.argwhere(act); idx[act] = np.arange(len(cells))
    P = np.zeros((len(cells), 3), np.float32); W = np.zeros(len(cells), np.float32); C = [(a, b, d) for a in (0, 1) for b in (0, 1) for d in (0, 1)]
    val = {o: D[cells[:, 0] + o[0], cells[:, 1] + o[1], cells[:, 2] + o[2]] for o in C}
    for a in C:
        for i in range(3):
            if a[i]: continue
            b = tuple(a[j] + (j == i) for j in range(3)); va, vb = val[a], val[b]; m = (va < 0) != (vb < 0); t = np.where(m, va / np.where(m, va - vb, 1), 0); q = np.tile(np.array(a, np.float32), (len(cells), 1)); q[:, i] += t; P[m] += q[m]; W[m] += 1
    P = lo + (cells + P / W[:, None]) * h; F = []
    for i in range(3):      # a quad round every edge that crosses the surface
        j, l = (i + 1) % 3, (i + 2) % 3; a = [slice(1, -1)] * 3; a[i] = slice(0, -1); b = list(a); b[i] = slice(1, None); A, B = S[tuple(a)], S[tuple(b)]
        for flip in (0, 1):
            e = np.argwhere(A & ~B if not flip else ~A & B); e[:, j] += 1; e[:, l] += 1; o = lambda dj, dl: idx[tuple((e - np.eye(3, dtype=int)[j] * dj - np.eye(3, dtype=int)[l] * dl).T)]
            q = [o(1, 1), o(0, 1), o(0, 0), o(1, 0)]; q = q[::-1] if flip else q; F += [np.stack([q[0], q[1], q[2]], -1), np.stack([q[0], q[2], q[3]], -1)]
    F = np.concatenate(F).astype(np.uint32); f = lambda q: np.min([d for d, _ in parts(q)], 0); e = .004
    N = np.stack([f(P + V(*(e * np.eye(3)[i]))) - f(P - V(*(e * np.eye(3)[i]))) for i in range(3)], -1); N /= np.maximum(length(N), 1e-6)[:, None]
    P -= N * f(P)[:, None] * .8; ds = np.stack([d for d, _ in parts(P)]); col = np.array([c for _, c in parts(P[:2])], np.uint8)[ds.argmin(0)]
    ao = np.ones(len(P), np.float32)
    for k, s in ((.02, .30), (.05, .30), (.11, .32)): ao -= s * np.clip(1 - f(P + N * k) / k, 0, 1)
    return P.astype(np.float32), (N * 127).astype(np.int8), np.concatenate([col, (np.clip(ao, .15, 1) * 255).astype(np.uint8)[:, None]], 1), F
for name, parts, lo, hi in (('walker', walker, (-.50, -.02, -.36), (.62, 1.90, .36)), ('sitter', sitter, (-.40, -.02, -.74), (.40, 1.50, .24))):
    P, N, C, F = skin(parts, lo, hi, float(sys.argv[1]) if len(sys.argv) > 1 else .0098)
    with open(f'{HERE}/../assets/{name}.bin', 'wb') as f: f.write(np.array([len(P), F.size], np.uint32).tobytes() + P.tobytes() + np.concatenate([N, np.zeros((len(N), 1), np.int8)], 1).tobytes() + C.tobytes() + F.tobytes())
    print(name, len(P), len(F), os.path.getsize(f'{HERE}/../assets/{name}.bin') // 1024, 'KB')
