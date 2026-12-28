/* LAPCRAFT: a sheet of paper that folds the way paper folds. It is used by the crane lessons of the Extra level (shows7.js).
   The sheet is 7.5 cm square, violet on one side and white on the other. It lies first in the plane y = 0 of its own frame ("model"),
   white side up, centre O at 0, corners E (+x), W (-x), N (-z), S (+z).

   ops    = the folds, in the order in which they are made. Every fold moves a set of flat pieces ("facets") without stretching them:
            fold    a half turn round a line. A whole sheet is a roll of width w while it is carried over, a small flap is a hinge. Pressing makes the crease
            squash  a standing pocket opens and is pressed flat into a square
            petal   the front corner is lifted and both long sides come in
            open    wings down, body open. head: the tip of the neck is bent over
   facets = the pieces between all creases, worked out once by folding the sheet flat from beginning to end.
   Layers keep their order by themselves: a fold turns about a line that lies half a layer above the pile.

   P = new Crane(s, 'state')     puts the paper into the show s, already folded as far as that state
   P.at([u, v], t)               where a point of the sheet is at time t, and P.nor([u, v], t) which way its white side looks */
'use strict';
const PAP = (() => {
  const A = 3.75, H = A * Math.SQRT2, DZ = .011, HX = A - H, HALF = Math.PI / 2;                     // A = half a side, H = centre to corner, HX = the line across the kite, where flaps and legs turn
  const T22 = Math.tan(Math.PI / 8), C22 = Math.cos(Math.PI / 8), S22 = Math.sin(Math.PI / 8), C11 = Math.cos(Math.PI / 16), S11 = Math.sin(Math.PI / 16);
  /* ---- 3 x 4 matrices, row by row */
  const I = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
  const mul = (a, b) => { const r = new Array(12); for (let i = 0; i < 3; i++) { const o = i * 4; for (let j = 0; j < 4; j++) r[o + j] = a[o] * b[j] + a[o + 1] * b[4 + j] + a[o + 2] * b[8 + j] + (j === 3 ? a[o + 3] : 0); } return r; };
  const app = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z + m[3], m[4] * x + m[5] * y + m[6] * z + m[7], m[8] * x + m[9] * y + m[10] * z + m[11]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  /* the move that takes the triangle P (three points) to Q without stretching it */
  const frame = ([a, b, c]) => { const x = unit(sub(b, a)), y = unit(cross(sub(c, a), x)), z = cross(x, y); return [a, x, y, z]; };
  const carry = (P, Q) => { const [p, a, b, c] = frame(P), [q, d, e, f] = frame(Q), m = new Array(12); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i * 4 + j] = d[i] * a[j] + e[i] * b[j] + f[i] * c[j]; m[i * 4 + 3] = q[i] - (m[i * 4] * p[0] + m[i * 4 + 1] * p[1] + m[i * 4 + 2] * p[2]); } return m; };

  /* ---- the folds. p = a point of the line, m = square to it, towards the part that moves, side = 1: over the top, -1: under the pile */
  const pageOf = (u, v) => (v > 0 ? (u < 0 ? 1 : 2) : (u > 0 ? 3 : 4)), onLeg = (u, v) => Math.abs(u) > Math.abs(v);      // page = quarter of the sheet; onLeg: the half of it that belongs to a leg (W, E), else to a wing (S, N)
  const zs = pg => (pg === 1 || pg === 4 ? 1 : -1), up = pg => (pg < 3 ? 1 : -1), pages = (...n) => f => n.includes(f.pg);
  const kite = (id, pg, c, s) => ({ id, type: 'fold', p: [-H, 0], m: [-s, c * zs(pg)], side: up(pg), sel: pages(pg) });
  const OPS = [
    { id: 'a', type: 'fold', p: [0, 0], m: [1, 0], side: 1, sel: () => true, whole: 1 }, { id: 'b', type: 'fold', p: [0, 0], m: [0, 1], side: 1, sel: () => true, whole: 1 },
    { id: 'sN', type: 'squash', pgs: [3, 4], side: -1 }, { id: 'sS', type: 'squash', pgs: [1, 2], side: 1 },
    kite('k1', 1, C22, S22), kite('k2', 2, C22, S22), { id: 'c1', type: 'fold', p: [HX, 0], m: [1, 0], side: 1, sel: () => true, undo: 1 },
    kite('k3', 3, C22, S22), kite('k4', 4, C22, S22), { id: 'c2', type: 'fold', p: [HX, 0], m: [1, 0], side: -1, sel: () => true, undo: 1 },
    { id: 'pN', type: 'petal', pgs: [3, 4], side: -1, before: ['k3', 'k4'] }, { id: 'pS', type: 'petal', pgs: [1, 2], side: 1, before: ['k1', 'k2'] },
    kite('n1', 1, C11, S11), kite('n2', 2, C11, S11), kite('n3', 3, C11, S11), kite('n4', 4, C11, S11),
    { id: 'b1', type: 'fold', p: [0, 0], m: [0, 1], side: 1, sel: pages(1) }, { id: 'b2', type: 'fold', p: [0, 0], m: [0, -1], side: -1, sel: pages(3) },
    { id: 'lE', type: 'fold', p: [HX, 0], m: [-1, 0], side: -1, sel: pages(2, 3) }, { id: 'lW', type: 'fold', p: [HX, 0], m: [-1, 0], side: 1, sel: pages(1, 4) },
    { id: 'u1', type: 'fold', p: [0, 0], m: [0, -1], side: 1, sel: pages(1) }, { id: 'u2', type: 'fold', p: [0, 0], m: [0, 1], side: -1, sel: pages(3) },
    { id: 'cut', type: 'fold', p: [HX + A - 1.25, 0], m: [1, 0], side: 1, sel: f => f.mem.lW, undo: 1 }       // no fold of its own: only the line on which the head is bent
  ];
  const OP = {}; OPS.forEach((o, i) => { o.i = i; OP[o.id] = o; });

  /* a plain fold by th (0..1 = flat to fully over), no roll */
  const foldM = (o, th) => { const a = th * Math.PI, c = Math.cos(a), s = Math.sin(a), [mx, mz] = o.m, e = o.side, [px, pz] = o.p, y0 = o.y0;
    /* q = distance along m, r = e * (y - y0): q' = q c - r s, r' = q s + r c */
    const m = [1 + (c - 1) * mx * mx, -s * e * mx, (c - 1) * mx * mz, 0, s * e * mx, c, s * e * mz, 0, (c - 1) * mx * mz, -s * e * mz, 1 + (c - 1) * mz * mz, 0], q = app(m, px, y0, pz); m[3] = px - q[0]; m[7] = y0 - q[1]; m[11] = pz - q[2]; return m; };
  /* squash: st = the flap stands up (0..1), be = it opens and is pressed flat (0..1). C = the corner that lies still (W or E), T = the tip that comes over, M = middle of the side between them */
  const PT = { W: [-H, 0], E: [H, 0], S: [0, H], N: [0, -H], M: { 1: [-H / 2, H / 2], 2: [H / 2, H / 2], 3: [H / 2, -H / 2], 4: [-H / 2, -H / 2] } }, tipOf = pg => (pg < 3 ? 'S' : 'N'), legOf = pg => (zs(pg) > 0 ? 'W' : 'E');
  const squashM = (o, f, st, be) => {
    if (be <= 0) return foldM({ p: [0, 0], m: [0, -1], side: o.side, y0: o.y0 }, st / 2);
    const b = HALF * (1 - be), y = f.leg ? o.h1 : o.h2, bis = [-Math.cos(b / 2), o.side * Math.sin(b / 2)], mb = Math.SQRT1_2 / Math.cos(b / 2), O = [0, y, 0], M = [A * mb * bis[0], y + A * mb * bis[1], A * Math.sqrt(Math.max(0, 1 - mb * mb)) * zs(f.pg)], C = f.leg ? [-H, y, 0] : [-H * Math.cos(b), y + o.side * H * Math.sin(b), 0];
    return carry(o.pre[f.pg + (f.leg ? 'l' : 'w')], [O, C, M]); };
  /* petal: the tip T turns round the line K-H-K by al (0..1 = half a turn). M is then where three lengths allow it: it turns round the line C-K by psi.
     M lies on the plane that halves the angle between the lifted and the resting part, and that fixes psi */
  const Kz = A * T22, petalPsi = al => { const want = al * HALF; let lo = 0, hi = Math.PI; for (let i = 0; i < 40; i++) { const p = (lo + hi) / 2, [x, y] = petalMid(p); Math.atan2(y, HX - x) < want ? lo = p : hi = p; } return (lo + hi) / 2; };
  /* middle of the raw side, turned by psi round C-K (for the half with z > 0): x along the axis of the model, y = height, z */
  const petalMid = psi => { const L = A, a = [C22, S22], q = L * Math.cos(Math.PI / 8), r = L * Math.sin(Math.PI / 8); return [-H + a[0] * q - a[1] * r * Math.cos(psi), r * Math.sin(psi), a[1] * q + a[0] * r * Math.cos(psi)]; };
  const petalM = (o, f, al) => { const role = f.role; if (!role || al <= 0) return null; const z = zs(f.pg), e = o.side, a = al * Math.PI, k = clamp(al * 4, 0, 1), y1 = o.top[f.pg], Y = v => v, T = [HX - A * Math.cos(a), e * A * Math.sin(a), 0], [mx, my, mz] = petalMid(petalPsi(al)), M = [mx, e * my, mz * z], K = [HX, 0, Kz * z], Hh = [HX, 0, 0], C = [-H, 0, 0], Q = role === 'TKH' ? [T, K, Hh] : role === 'TKM' ? [T, K, M] : [C, K, M];
    const base = f.y, lift = role === 'CKM' ? o.hC : role === 'TKM' ? o.hM : o.hT, h = base + (lift - base) * k; void y1; void Y; return carry(o.pre[f.pg + role], Q.map(p => [p[0], p[1] + h, p[2]])); };

  /* ---- fold the sheet flat once, from beginning to end, and cut it along every crease on the way */
  let F = [], creases = null; const flatM = f => { let m = I(); for (const o of OPS) { const v = f.st[o.id]; if (v) m = mul(v, m); } return m; };
  const cen = P => P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]);
  /* do two pieces lie over each other in the folded plane? (convex outlines, a hair of tolerance) */
  const over = (P, Q) => { for (const [X, Y] of [[P, Q], [Q, P]]) for (let i = 0; i < X.length; i++) { const a = X[i], b = X[(i + 1) % X.length]; let nx = b[1] - a[1], nz = a[0] - b[0]; const l = Math.hypot(nx, nz); if (l < 1e-6) continue; nx /= l; nz /= l; let p1 = -1e9, p0 = 1e9, q1 = -1e9, q0 = 1e9; for (const v of X) { const d = v[0] * nx + v[1] * nz; p1 = Math.max(p1, d); p0 = Math.min(p0, d); } for (const v of Y) { const d = v[0] * nx + v[1] * nz; q1 = Math.max(q1, d); q0 = Math.min(q0, d); } if (p1 < q0 + .004 || q1 < p0 + .004) return false; } return true; };
  /* after a fold the pile is packed again: every piece lies one sheet above the highest one under it. The small shift is part of the fold */
  const pack = id => { const L = F.map(f => { const m = flatM(f), c = cen(f.P); return { f, y: app(m, c[0], 0, c[1])[1], P: f.P.map(p => { const q = app(m, p[0], 0, p[1]); return [q[0], q[2]]; }) }; }).sort((a, b) => a.y - b.y); L.forEach((a, i) => { let h = 0; for (let j = 0; j < i; j++) if (L[j].h + DZ > h && over(a.P, L[j].P)) h = L[j].h + DZ; a.h = h; }); for (const a of L) { a.f.dy[id] = a.h - a.y; const m = (a.f.st[id] || I()).slice(); m[7] += a.h - a.y; a.f.st[id] = m; } };
  (() => {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, b = a + Math.PI / 4, q = (t, k) => (k % 2 ? [Math.cos(t) * A, Math.sin(t) * A] : [Math.cos(t) * H, Math.sin(t) * H]), P = [[0, 0], q(a, i), q(b, i + 1)], c = cen(P); F.push({ P, pg: pageOf(...c), leg: onLeg(...c), mem: {}, st: {}, dy: {} }); }
    const yOf = f => { const c = cen(f.P); return app(flatM(f), c[0], 0, c[1])[1]; };
    for (const o of OPS) {
      if (o.before) for (const f of F) for (const k of o.before) f.st[k] = null;           // the helping creases are opened again before the petal fold
      if (o.type === 'fold') {
        const out = []; for (const f of F) { if (!o.sel(f)) { out.push(f); continue; } const m = flatM(f), d = f.P.map(([u, v]) => { const p = app(m, u, 0, v); return (p[0] - o.p[0]) * o.m[0] + (p[2] - o.p[1]) * o.m[1]; }), pos = [], neg = [], n = f.P.length;
          for (let i = 0; i < n; i++) { const p = f.P[i], q = f.P[(i + 1) % n], a = d[i], b = d[(i + 1) % n]; if (a > -1e-6) pos.push(p); if (a < 1e-6) neg.push(p); if ((a > 1e-6 && b < -1e-6) || (a < -1e-6 && b > 1e-6)) { const t = a / (a - b), x = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; pos.push(x); neg.push(x); } }
          const max = Math.max(...d), min = Math.min(...d); if (max < 1e-5) out.push(f); else if (min > -1e-5) { f.mem[o.id] = 1; out.push(f); } else { const cp = (P, k) => ({ ...f, P, mem: { ...f.mem, ...(k ? { [o.id]: 1 } : {}) }, st: { ...f.st }, dy: { ...f.dy } }); out.push(cp(pos, 1), cp(neg, 0)); } }
        F = out; let T = -1e9, B = 1e9, t1 = -1e9, b1 = 1e9, D = 0, u0 = 1e9, u1 = -1e9; for (const f of F) { const y = yOf(f); if (f.mem[o.id]) { t1 = Math.max(t1, y); b1 = Math.min(b1, y); const m = flatM(f); for (const [u, v] of f.P) { const p = app(m, u, 0, v), q = (p[0] - o.p[0]) * o.m[0] + (p[2] - o.p[1]) * o.m[1], k = -(p[0] - o.p[0]) * o.m[1] + (p[2] - o.p[1]) * o.m[0]; D = Math.max(D, q); if (q < .02) { u0 = Math.min(u0, k); u1 = Math.max(u1, k); } } } else { T = Math.max(T, y); B = Math.min(B, y); } }
        o.y0 = o.side > 0 ? (T + DZ + t1) / 2 : (B - DZ + b1) / 2; o.D = D; o.u = [u0, u1]; for (const f of F) if (f.mem[o.id] && !o.undo) f.st[o.id] = foldM(o, 1); if (!o.undo) pack(o.id);
      } else if (o.type === 'squash') {
        let T = -1e9, y = 0, n = 0; for (const f of F) { const v = yOf(f); if (o.pgs.includes(f.pg)) { y += v; n++; } else T = Math.max(T, v * o.side); } o.y0 = y / n; o.h1 = o.side * (T + DZ); o.h2 = o.side * (T + 2 * DZ); o.pre = {};
        for (const f of F) if (o.pgs.includes(f.pg)) { const m = flatM(f), q = p => app(m, p[0], 0, p[1]); o.pre[f.pg + (f.leg ? 'l' : 'w')] = [q([0, 0]), q(PT[f.leg ? legOf(f.pg) : tipOf(f.pg)]), q(PT.M[f.pg])]; f.mem[o.id] = 1; } for (const f of F) if (f.mem[o.id]) f.st[o.id] = squashM(o, f, 1, 1); pack(o.id);
      } else {
        o.pre = {}; o.top = {}; let hi = -1e9; for (const f of F) if (o.pgs.includes(f.pg)) hi = Math.max(hi, yOf(f) * o.side);
        o.hC = o.side * (hi + DZ * .3); o.hT = o.side * (hi + DZ); o.hM = o.side * (hi + 2 * DZ);
        for (const f of F) if (o.pgs.includes(f.pg)) { const m = flatM(f), c = cen(f.P), p = app(m, c[0], 0, c[1]), out = Math.abs(p[2]) > (p[0] + H) * T22; if (p[0] > HX - 1e-4 || (f.leg && !out)) continue; f.role = f.leg ? 'CKM' : out ? 'TKM' : 'TKH'; f.y = p[1]; f.mem[o.id] = 1;
          /* the three points of this piece on the sheet, and where they lie before the fold */
          const z = zs(f.pg), t = f.leg ? PT[legOf(f.pg)] : PT[tipOf(f.pg)], mid = PT.M[f.pg], O = [0, 0], along = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], K = along(mid, O, T22), h = along(t, O, A / H), q = v => app(m, v[0], 0, v[1]); void z; o.pre[f.pg + f.role] = (f.role === 'TKH' ? [t, K, h] : [t, K, mid]).map(q); }
        for (const f of F) if (f.mem[o.id]) f.st[o.id] = petalM(o, f, 1); pack(o.id);
      }
    }
    /* what each piece becomes in the finished bird. X = height above the lower edge of the body */
    for (const f of F) { f.part = !f.leg && f.role ? 'wing' : (f.mem.lE || f.mem.lW) ? 'limb' : 'body'; f.limb = f.mem.lW ? 1 : f.mem.lE ? -1 : 0; f.c = cen(f.P); }
  })();

  /* ---- a mesh fine enough to bend: every edge longer than LM is halved. Along a crease each piece has its own points, and a narrow strip closes the folded edge */
  const LM = .62, key = p => Math.round(p[0] * 2000) + ',' + Math.round(p[1] * 2000), vs = [], tri = [], rim = [], cor = [];
  { const all = new Map(); for (const f of F) for (const p of f.P) all.set(key(p), p); const pts = [...all.values()];
    F.forEach((f, fi) => { const Q = []; f.P.forEach((p, i) => { const q = f.P[(i + 1) % f.P.length], dx = q[0] - p[0], dz = q[1] - p[1], L2 = dx * dx + dz * dz, on = [[0, p]]; for (const r of pts) { const t = ((r[0] - p[0]) * dx + (r[1] - p[1]) * dz) / L2; if (t > 1e-4 && t < 1 - 1e-4 && Math.hypot(p[0] + dx * t - r[0], p[1] + dz * t - r[1]) < 1e-4) on.push([t, r]); } on.sort((a, b) => a[0] - b[0]); Q.push(...on.map(x => x[1])); });
      const loc = new Map(), vi = p => { const k = key(p); if (!loc.has(k)) { loc.set(k, vs.length); vs.push({ f: fi, u: p[0], v: p[1], k }); } return loc.get(k); };
      const cut = (a, b, c) => { const e = [[a, b, c], [b, c, a], [c, a, b]].map(x => [Math.hypot(x[0][0] - x[1][0], x[0][1] - x[1][1]), x]).sort((p, q) => q[0] - p[0])[0]; if (e[0] <= LM) { tri.push(vi(a), vi(b), vi(c)); return; } const [p, q, r] = e[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; cut(p, m, r); cut(m, q, r); };
      const c = cen(f.P); for (let i = 0; i < Q.length; i++) cut(c, Q[i], Q[(i + 1) % Q.length]); f.P.forEach(p => cor.push(vi(p))); }); }
  /* creases: pairs of points that two pieces share, with the fold that made them */
  { const E = new Map(); const seen = new Map(); vs.forEach((v, i) => seen.set(i, v)); const nt = tri.length; for (let i = 0; i < nt; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const p = vs[tri[i + a]], q = vs[tri[i + b]], k = p.k < q.k ? p.k + '|' + q.k : q.k + '|' + p.k; (E.get(k) || E.set(k, []).get(k)).push([tri[i + a], tri[i + b], p.f]); }
    creases = []; for (const L of E.values()) { if (L.length < 2 || L[0][2] === L[1][2]) continue; const f = F[L[0][2]], g = F[L[1][2]]; let id = null; for (const o of OPS) { const x = f.mem[o.id] ? (f.role && o.type === 'petal' ? f.role : o.type === 'squash' ? f.leg : 1) : 0, y = g.mem[o.id] ? (g.role && o.type === 'petal' ? g.role : o.type === 'squash' ? g.leg : 1) : 0; if (x !== y) { id = o.id; break; } } if (id) { const [a, b] = L[0], [b2, a2] = L[1]; creases.push([a, b, a2, b2, id]); rim.push(b, a, a2, b, a2, b2); } } }
  return { A, H, DZ, HX, Kz, OPS, OP, F, vs, tri, rim, cor, creases, I, mul, app, foldM, squashM, petalM, sub, cross, unit, dot, zs };
})();

/* the shape of a roll. th = how far it has been carried (0..1), w = width of the bend, D = length of the part that is carried, sym = the bend lies on both sides of the line.
   Gives points q -> [along, height, angle]. When the carried part has arrived (th = 1) its end lies down on the paper below, so the loop is a drop, not a hairpin */
const rollCurve = (() => {
  const N = 56; const run = (th, w, D, sym, de) => { const q0 = sym ? -w / 2 : 0, L = D - q0, X = new Float32Array(N + 1), Y = new Float32Array(N + 1), P = new Float32Array(N + 1); let x = q0, y = 0, p0 = 0; X[0] = x; const top = th * Math.PI + de; for (let i = 1; i <= N; i++) { const s = L * i / N, p = s < w ? top * s / w : top - de * smooth(clamp((s - w) / (.92 * (L - w) + 1e-6), 0, 1)), m = (p + p0) / 2; x += Math.cos(m) * L / N; y += Math.sin(m) * L / N; X[i] = x; Y[i] = y; P[i] = p; p0 = p; } return { q0, L, X, Y, P, N }; };
  const memo = new Map();
  return (th, w, D, sym) => { const k = `${th.toFixed(3)}|${w.toFixed(3)}|${D.toFixed(2)}|${sym}`; let r = memo.get(k); if (r) return r; let de = 0; if (th > .82 && w < D * .8) { let lo = 0, hi = 1.5; for (let i = 0; i < 16; i++) { const m = (lo + hi) / 2, c = run(1, w, D, sym, m); c.Y[N] > .02 ? lo = m : hi = m; } de = lo * smooth(clamp((th - .82) / .18, 0, 1)); } r = run(th, w, D, sym, de); if (memo.size > 4000) memo.clear(); memo.set(k, r); return r; };
})();

/* the states in which a lesson can start: which folds are already made */
const PSTATE = (() => { const S = { sheet: [] }, add = (n, from, on, off = []) => { S[n] = [...S[from].filter(x => !off.includes(x)), ...on]; }; add('tri', 'sheet', ['a']); add('small', 'tri', ['b']); add('one', 'small', ['sN']); add('square', 'one', ['sS']); add('kiteF', 'square', ['k1', 'k2']); add('kites', 'kiteF', ['k3', 'k4']); add('petal1', 'kites', ['pN'], ['k3', 'k4']); add('bird', 'petal1', ['pS'], ['k1', 'k2']); add('thinF', 'bird', ['n1', 'n2']); add('thin', 'thinF', ['n3', 'n4']); add('booked', 'thin', ['b1', 'b2']); add('legs', 'booked', ['lE', 'lW']); add('shut', 'legs', ['u1', 'u2']); return S; })();

class Crane {
  /* o.at = [x, z] on the board, o.y = height of the board, o.q = how it lies: Crane.lie(up, where the tip W points) */
  constructor(s, state = 'sheet', o = {}) {
    this.s = s; this.y = o.y ?? .3; const on = new Set(PSTATE[state]), past = new Set(on); if (on.size) for (const p of PAP.OPS) { const last = Math.max(...[...on].map(k => PAP.OP[k].i)); if (p.i <= last) past.add(p.id); }
    this.done = {}; for (const p of past) this.done[p] = -1;                              // when each crease was pressed: before that it is not drawn
    for (const p of PAP.OPS) { const v = on.has(p.id) ? 1 : 0; if (p.type === 'squash') { s.num(p.id + 's', v); s.num(p.id + 'b', v); } else s.num(p.id, v); if (p.type === 'fold') { s.num(p.id + 'w', 0); s.num(p.id + 'r', [0, 0, 0]); } }
    s.num('om', 0); s.num('spl', 0); s.num('hd', 0); s.num('pf', 0); s.num('px', o.at?.[0] ?? 0); s.num('pz', o.at?.[1] ?? -2.4); s.num('plift', 0); s.num('pq', (o.q || Crane.lie(1, 'left')).slice()); s.num('curl', [0, 0, 0, 0]);
    this.act = new Set(PAP.OPS.filter(p => on.has(p.id)).map(p => p.id)); this.memo = new Map();
    const n = PAP.vs.length, g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(PAP.tri);
    /* the triangles are laid out so that their front looks to -y: that is the coloured side */
    const col = mat(o.color ?? 0x6748d8, { roughness: .62, side: THREE.FrontSide }), wh = mat(0xe8e6f0, { roughness: .8, side: THREE.BackSide }); col.shadowSide = wh.shadowSide = THREE.DoubleSide;
    wh.polygonOffset = true; this.white = wh; for (const m of [col, wh]) { const q = new THREE.Mesh(g, m); q.castShadow = m === col; q.receiveShadow = true; q.frustumCulled = false; q.raycast = () => {}; s.root.add(q); if (m === col) this.mesh = q; }
    { const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', g.attributes.position); g2.setAttribute('normal', g.attributes.normal); g2.setIndex(PAP.rim); const m = mat(o.color ?? 0x6748d8, { roughness: .62, side: THREE.DoubleSide, flatShading: true }), q = new THREE.Mesh(g2, m); q.receiveShadow = true; q.frustumCulled = false; q.raycast = () => {}; s.root.add(q); }      // the narrow strips that close the folded edges
    const lg = this.lg = new THREE.BufferGeometry(); this.lp = new Float32Array(PAP.creases.length * 6); lg.setAttribute('position', new THREE.BufferAttribute(this.lp, 3)); const ln = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xc9bff5, transparent: true, opacity: .85 })); ln.frustumCulled = false; ln.raycast = () => {}; s.root.add(ln);
    s.ticks.push(c => this.draw(c.t)); s.paper = this;
  }
  /* a folded paper that does not move, for the pictures of what you need */
  static still(state, o = {}) { const g = new THREE.Group(), s = { root: g, nums: {}, ticks: [], t: 0, num(n, v0 = 0) { return this.nums[n] || (this.nums[n] = new Chan(v0)); } }; const c = new Crane(s, state, { y: 0, at: [0, 0], ...o }); for (const k in o.set || {}) s.num(k).k[0].v = o.set[k]; c.draw(0); return g; }
  /* how the folded paper lies: up = 1 white-side-first face up, -1 turned over. to = where its open tip W points: near, far, left or right (or an angle in degrees, 0 = left, 90 = near) */
  static lie(up, to) { const a = { left: 0, near: 90, right: 180, far: -90 }[to] ?? to, q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), (up > 0 ? a : a + 180) * Math.PI / 180); if (up < 0) q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI)); return [q.x, q.y, q.z, q.w]; }
  /* everything that depends only on the time: one move per piece, the active rolls, and how the paper lies */
  pose(t) {
    const k = Math.round(t * 1e4); let r = this.memo.get(k); if (r) return r; const s = this.s, v = n => s.nums[n].at(t); r = { t, F: [], om: v('om'), spl: v('spl'), hd: v('hd'), pf: v('pf'), curl: v('curl') }; const live = [];
    for (const o of PAP.OPS) {
      if (o.type === 'fold') { const th = v(o.id); if (th <= 1e-4) continue; const w = v(o.id + 'w'); live.push({ o, th, w, r: w > .02 ? v(o.id + 'r') : null, m: w > .02 ? null : PAP.foldM(o, th) }); }
      else if (o.type === 'squash') { const st = v(o.id + 's'); if (st > 1e-4) live.push({ o, st, be: v(o.id + 'b') }); } else { const al = v(o.id); if (al > 1e-4) live.push({ o, al }); }
    }
    const cache = {}, lift = (m, a, f) => { const d = (f.dy[a.o.id] || 0) * smooth(clamp(a.o.type === 'squash' ? a.be : a.o.type === 'fold' ? a.th * 1.4 - .4 : a.al, 0, 1)); if (Math.abs(d) < 1e-6) return m; m = m ? m.slice() : PAP.I(); m[7] += d; return m; }; for (const f of PAP.F) { let m = null; const L = []; for (const a of live) { const o = a.o; if (a.r ? !(f.mem[o.id] || (o.whole && o.sel(f))) : !f.mem[o.id]) { m = lift(m, a, f); continue; } if (a.r) { L.push(m, a); m = lift(null, a, f); continue; }
        const ck = o.type === 'fold' ? null : o.id + f.pg + (o.type === 'squash' ? f.leg : f.role), q = o.type === 'fold' ? a.m : cache[ck] || (cache[ck] = o.type === 'squash' ? PAP.squashM(o, f, a.st, a.be) : PAP.petalM(o, f, a.al)); m = lift(m ? PAP.mul(q, m) : q, a, f); } r.F.push({ L, m }); }
    const q = v('pq'), n = Math.hypot(...q) || 1, Q = new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion(q[0] / n, q[1] / n, q[2] / n, q[3] / n)).elements; r.G = [Q[0], Q[4], Q[8], v('px'), Q[1], Q[5], Q[9], 0, Q[2], Q[6], Q[10], v('pz')];
    let lo = 1e9; for (const i of PAP.cor) { const p = PAP.vs[i], y = this.room(p.f, p.u, p.v, r)[1]; if (y < lo) lo = y; } r.G[7] = this.y + .02 + v('plift') - lo; if (this.memo.size > 3000) this.memo.clear(); this.memo.set(k, r); return r;
  }
  model(fi, u, v, r) {
    const { L, m } = r.F[fi]; let x = u, y = 0, z = v; const f = PAP.F[fi];
    for (let i = 0; i < L.length; i += 2) { if (L[i]) [x, y, z] = PAP.app(L[i], x, y, z); const { o, th, w, r: pr } = L[i + 1], [mx, mz] = o.m, dx = x - o.p[0], dz = z - o.p[1], mine = !!f.mem[o.id], q = mine ? Math.max(0, dx * mx + dz * mz) : dx * mx + dz * mz, k = -dx * mz + dz * mx, h = o.side * (y - o.y0);
      /* where the crease has been pressed (from pr[0] to pr[1] along the line, as firmly as pr[2]) the roll is gone */
      let ww = w; if (pr[2] > 0) { const d = Math.max(pr[0] - k, k - pr[1], 0); ww = w * (1 - pr[2] * (1 - smooth(clamp(d / 3, 0, 1)))); } const sym = !!o.whole; let a, b, c;
      /* a small flap is not a roll: it is a hinge that springs open a little until it is ironed. The ironed part lies flat already */
      if (!sym) { const d = Math.max(pr[0] - k, k - pr[1], 0), g = (th + (1 - th) * pr[2] * (1 - smooth(clamp(d / 1.6, 0, 1)))) * Math.PI; a = q * Math.cos(g); b = q * Math.sin(g); c = g; } else
      if (ww < .03) { if (!mine) continue; const g = th * Math.PI; a = q * Math.cos(g); b = q * Math.sin(g); c = g; } else { const n = 14, g = Math.max(1, ww / w * n), i0 = Math.min(n - 1, Math.floor(g)), fr = Math.min(1, g - i0), one = wi => { const C = rollCurve(th, wi, o.D, sym), s = (q - C.q0) / C.L * C.N; if (s <= 0) return [q, 0, 0]; const j = Math.min(C.N - 1, Math.floor(s)), e = s - j; return [C.X[j] + (C.X[j + 1] - C.X[j]) * e, C.Y[j] + (C.Y[j + 1] - C.Y[j]) * e, C.P[j] + (C.P[j + 1] - C.P[j]) * Math.min(e, 1)]; }; const A = one(w * i0 / n), B = fr > .01 ? one(w * (i0 + 1) / n) : A; a = A[0] + (B[0] - A[0]) * fr; b = A[1] + (B[1] - A[1]) * fr; c = A[2] + (B[2] - A[2]) * fr; }
      const sn = Math.sin(c), e = sym ? h * (1 + Math.min(4, .05 / (Math.abs(h) + 1e-6)) * sn * sn) : h, q2 = a - e * sn, h2 = b + e * Math.cos(c); /* round the bend the layers stand a little further apart, as they do in real paper */ x = o.p[0] + q2 * mx - k * mz; z = o.p[1] + q2 * mz + k * mx; y = o.y0 + o.side * h2; }
    if (m) [x, y, z] = PAP.app(m, x, y, z);
    if (r.om > 0 || r.spl > 0 || r.hd > 0) [x, y, z] = this.bird(f, x, y, z, r); return [x, y, z];
  }
  /* the finished bird: X = up from the lower edge of the body, y = towards the wings, z = towards head (+) and tail (-) */
  bird(f, x, y, z, r) {
    const { HX } = PAP, top = -HX, zs = PAP.zs(f.pg), X = x - HX, e = f.pg < 3 ? 1 : -1, g = .62 * r.om; let Y = y, U = X, Z = z;
    if (f.part === 'wing') { const a = r.om * 1.62, w = 1.1, d = Math.max(0, X), h = e * y; /* bend over 1.1 cm at the root, then a slight droop */ const p = d < w ? a * d / w : a + .13 * r.om * (d - w) / 2.6, R = a > 1e-3 ? w / a : 1e6; let s, u; if (a < 1e-3) { s = 0; u = d; } else if (d < w) { s = R * (1 - Math.cos(p)); u = R * Math.sin(p); } else { const l = d - w, b = (a + p) / 2; s = R * (1 - Math.cos(a)) + Math.sin(b) * l; u = R * Math.sin(a) + Math.cos(b) * l; } Y = e * (g + s + h * Math.cos(p)); U = u - h * Math.sin(p); }
    else if (f.part === 'limb') { const k = f.limb, len = PAP.A;
      if (f.mem.cut && r.hd > 0) { /* the tip of the neck turns over on a line 1.25 cm from its end; both halves turn round their own long side on the way, as in a reverse fold */ const c0 = len - 1.25, l = X - c0, a = r.hd * 1.75, q = r.hd * Math.PI, w = .13, zz = w + (z - w) * Math.cos(q), yy = y * Math.cos(q) + e * Math.abs(z - w) * Math.sin(q) * .6; U = c0 + l * Math.cos(a) - (zz - w) * Math.sin(a); Z = w + l * Math.sin(a) + (zz - w) * Math.cos(a); Y = yy; }
      const v = clamp(1 - U / (len * .8), 0, 1); Y += e * g * v * v; const a = k * r.spl * .4, c = Math.cos(a), n = Math.sin(a), z0 = 0, u0 = 0, p = U - u0, q = Z - z0; Z = z0 + q * c + p * n; U = u0 + p * c - q * n; if (U < 0) U *= .4; }
    else { const v = clamp(1 - X / top, 0, 1); Y += e * g * v; /* the back: the folds beside neck and tail are pressed out until the top is a roof */ if (f.leg && r.pf > 0 && !(f.mem.n1 || f.mem.n2 || f.mem.n3 || f.mem.n4)) { const w = Math.max(0, Math.min((X + PAP.A) * .1989, PAP.Kz * v)), z1 = zs * w; Z = z + (z1 - z) * r.pf * .92; } }
    return [HX + U, Y, Z];
  }
  room(fi, u, v, r) { const p = this.model(fi, u, v, r), G = r.G, c = r.curl; const w = PAP.app(G, p[0], p[1], p[2]); if (c[3] > 0) { const d = Math.hypot(w[0] - c[0], w[2] - c[2]); if (d < 1.8) w[1] += c[3] * Math.pow(1 - d / 1.8, 2); } return w; }
  /* which piece a point of the sheet belongs to */
  piece([u, v]) { const k = u + ',' + v; this.pc = this.pc || {}; if (this.pc[k] !== undefined) return this.pc[k]; let best = 0, bd = -1e9; PAP.F.forEach((f, i) => { let d = 1e9; const n = f.P.length; let ar = 0; for (let j = 0; j < n; j++) { const a = f.P[j], b = f.P[(j + 1) % n]; ar += a[0] * b[1] - a[1] * b[0]; } const sg = Math.sign(ar); for (let j = 0; j < n; j++) { const a = f.P[j], b = f.P[(j + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); d = Math.min(d, sg * ((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0])) / l); } if (d > bd) { bd = d; best = i; } }); return (this.pc[k] = best); }
  at(p, t = this.s.t) { return V(...this.room(this.piece(p), p[0], p[1], this.pose(t))); }
  /* the same while the film plays: for the labels, which are asked for again in every picture */
  see(p) { return this.at(p, this.now || 0); }
  /* the highest (or, low = true, the lowest) piece of paper over the spot x, z of the board: gives the point of the sheet that lies there */
  spot(x, z, low, near = true, t = this.s.t) { const r = this.pose(t), T = PAP.tri, vs = PAP.vs, W = vs.map(v => this.room(v.f, v.u, v.v, r)); let best = null, by = low ? 1e9 : -1e9; for (let i = 0; i < T.length; i += 3) { const [a, b, c] = [W[T[i]], W[T[i + 1]], W[T[i + 2]]], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-7) continue; const p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d, w = 1 - p - q; if (p < -1e-6 || q < -1e-6 || w < -1e-6) continue; const y = a[1] * p + b[1] * q + c[1] * w; if (low ? y < by : y > by) { by = y; const A = vs[T[i]], B = vs[T[i + 1]], C = vs[T[i + 2]], g = PAP.F[A.f].c, m = [A.u * p + B.u * q + C.u * w, A.v * p + B.v * q + C.v * w], l = Math.hypot(g[0] - m[0], g[1] - m[1]) || 1, e = Math.min(.03, l); best = [m[0] + (g[0] - m[0]) / l * e, m[1] + (g[1] - m[1]) / l * e]; } } if (!best && near) { let d = 1e9, k = 0; W.forEach((w, i) => { const q = Math.hypot(w[0] - x, w[2] - z) - w[1] * .02; if (q < d) { d = q; k = i; } }); if (window.PAPERLOG) console.log('# no paper at', x.toFixed(2), z.toFixed(2), 'nearest is', d.toFixed(2), 'away, t =', t.toFixed(1)); const v = vs[k], g = PAP.F[v.f].c; best = [v.u + (g[0] - v.u) * .06, v.v + (g[1] - v.v) * .06]; } return best; }
  /* a point of the line of fold id, k cm along it, as the paper lies now */
  line(id, k, t = this.s.t) { const o = PAP.OP[id]; return V(...PAP.app(this.pose(t).G, o.p[0] - k * o.m[1], o.y0, o.p[1] + k * o.m[0])); }
  /* direction of the white side at a point */
  nor(p, t = this.s.t) { const f = this.piece(p), r = this.pose(t), c = PAP.F[f].c, e = .06, l = Math.hypot(c[0] - p[0], c[1] - p[1]) || 1, d = [(c[0] - p[0]) / l * e, (c[1] - p[1]) / l * e], o = this.room(f, p[0], p[1], r), a = this.room(f, p[0] + d[0], p[1] + d[1], r), b = this.room(f, p[0] + d[0] * .7 - d[1] * .7, p[1] + d[1] * .7 + d[0] * .7, r), n = PAP.unit(PAP.cross(PAP.sub(b, o), PAP.sub(a, o))); return V(...n); }
  draw(t) { this.now = t;
    /* once the first fold is flat, and until a pocket opens, the white side lies inside. The two layers are only a tenth of a millimetre apart, so on a bent sheet white specks would shine through: it is drawn a little deeper */
    { const n = this.s.nums, v = k => (n[k] ? n[k].at(t) : 0); this.white.polygonOffsetUnits = v('a') >= 1 && !v('aw') && !v('sNs') && !v('sSs') ? 6000 : 0; }
    const r = this.pose(t), P = this.pos, vs = PAP.vs; for (let i = 0; i < vs.length; i++) { const q = vs[i], w = this.room(q.f, q.u, q.v, r); P[i * 3] = w[0]; P[i * 3 + 1] = w[1]; P[i * 3 + 2] = w[2]; }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); this.g.attributes.normal.needsUpdate = true;
    const l = this.lp; PAP.creases.forEach(([a, b, a2, b2, id], i) => { const on = this.done[id] !== undefined && this.done[id] <= t, o = i * 6; for (let j = 0; j < 3; j++) { const e = j === 1 ? .009 : 0; l[o + j] = (P[a * 3 + j] + P[a2 * 3 + j]) / 2 + e; l[o + 3 + j] = on ? (P[b * 3 + j] + P[b2 * 3 + j]) / 2 + e : l[o + j]; } }); this.lg.attributes.position.needsUpdate = true;
  }
}
