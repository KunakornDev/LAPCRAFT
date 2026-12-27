/* LAPCRAFT: 3D models of the practice kit. Everything here is sculpted in code, in centimetres.
   No picture is loaded or traced. Each M.xxx() returns a THREE.Group sitting on the floor (y = 0). */
'use strict';
const PI = Math.PI, deg = x => x * PI / 180, M = {};
const RC = [COL.coral, COL.yellow, COL.blue, COL.lime, COL.pink, 0x8a5bd0];
const grp = (...c) => { const g = new THREE.Group(); c.forEach(x => g.add(x)); return g; };
const flat = c => new THREE.MeshBasicMaterial({ color: c, side: 2 });
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function slab(shape, h, m, bev = .18) { const g = new THREE.ExtrudeGeometry(shape, { depth: h - bev * 2, bevelEnabled: bev > 0, bevelSize: bev, bevelOffset: -bev, bevelThickness: bev, bevelSegments: 5, curveSegments: 20 }); g.rotateX(-PI / 2); g.translate(0, bev, 0); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }
function rrect(w, h, r) { const q = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r; q.absarc(x, y, r, 0, PI / 2); q.absarc(-x, y, r, PI / 2, PI); q.absarc(-x, -y, r, PI, PI * 1.5); q.absarc(x, -y, r, PI * 1.5, PI * 2); q.closePath(); return q; }
const kept = {}, once = (k, f) => kept[k] || (kept[k] = f());                            // heavy shapes are made once and shared

/* ---------- sculpting ----------
   A solid is a function f(x, y, z): negative inside, positive outside, about the distance in cm.
   Solids melt into each other with smin, like clay, and sculpt() turns the result into a smooth skin. */
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; }, smax = (a, b, k) => -smin(-a, -b, k), S01 = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const rod2 = (x, z, ax, az, bx, bz, ra, rb = ra) => { const u = bx - ax, w = bz - az, t = clamp(((x - ax) * u + (z - az) * w) / (u * u + w * w), 0, 1); return Math.hypot(x - ax - u * t, z - az - w * t) - ra - (rb - ra) * t; };
const rod3 = (x, y, z, a, b, ra, rb = ra) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], t = clamp(((x - a[0]) * u + (y - a[1]) * v + (z - a[2]) * w) / (u * u + v * v + w * w), 0, 1); return Math.hypot(x - a[0] - u * t, y - a[1] - v * t, z - a[2] - w * t) - ra - (rb - ra) * t; };
const loaf = (d, y, h, r) => { const a = d + r, b = Math.abs(y - h / 2) - h / 2 + r; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - r; };   // outline d raised to height h, edge rounded by r
function sculpt(f, lo, hi, h) {
  const [X, Y, Z] = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), v = new Float32Array(X * Y * Z), id = new Int32Array(X * Y * Z).fill(-1), P = [], N = [], C = [], I = [], at = (i, j, k) => i + X * (j + Y * k);
  for (let k = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X;) { const d = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); let m = clamp(Math.floor(Math.abs(d) / h * .7), 1, X - i); while (m--) v[at(i++, j, k)] = d; }
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], e = .03, O = [0, 1, 2, 3, 4, 5, 6, 7].map(b => (b & 1) + X * ((b >> 1 & 1) + Y * (b >> 2))), q = new Float32Array(8);
  for (let k = 0; k < Z - 1; k++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    const c0 = at(i, j, k); if (Math.abs(v[c0]) > h * 3) continue; let s = 0; for (let b = 0; b < 8; b++) if ((q[b] = v[c0 + O[b]]) < 0) s++; if (!s || s === 8) continue;
    let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) if (q[a] < 0 !== q[b] < 0) { const t = q[a] / (q[a] - q[b]), m = (c, w) => (c >> w & 1); x += m(a, 0) + (m(b, 0) - m(a, 0)) * t; y += m(a, 1) + (m(b, 1) - m(a, 1)) * t; z += m(a, 2) + (m(b, 2) - m(a, 2)) * t; n++; }
    x = lo[0] + (i + x / n) * h; y = lo[1] + (j + y / n) * h; z = lo[2] + (k + z / n) * h; let g;
    { const d = f(x, y, z); g = [f(x + e, y, z) - d, f(x, y + e, z) - d, f(x, y, z + e) - d]; const l = Math.hypot(...g) || 1, s = clamp(d / Math.max(1, l / e), -h * .5, h * .5); g = g.map(c => c / l); x -= g[0] * s; y -= g[1] * s; z -= g[2] * s; }
    const ao = .62 + .38 * S01((f(x + g[0] * .4, y + g[1] * .4, z + g[2] * .4) / .4 - .1) / .85); id[at(i, j, k)] = P.length / 3; P.push(x, y, z); N.push(...g); C.push(ao, ao * .97, ao * .97);
  }
  const quad = (a, b, c, d, fl) => { if (Math.min(a, b, c, d) < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const a = v[at(i, j, k)] < 0, c = (x, y, z) => id[at(i - x, j - y, k - z)]; if (a !== v[at(i + 1, j, k)] < 0) quad(c(0, 1, 1), c(0, 0, 1), c(0, 0, 0), c(0, 1, 0), a); if (a !== v[at(i, j + 1, k)] < 0) quad(c(1, 0, 1), c(1, 0, 0), c(0, 0, 0), c(0, 0, 1), a); if (a !== v[at(i, j, k + 1)] < 0) quad(c(1, 1, 0), c(0, 1, 0), c(0, 0, 0), c(1, 0, 0), a); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}
const topOf = (f, x, z) => { let y = 4; for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < .002) break; y -= d * .8; } return y; };   // height of the surface above a point
const SIL = { roughness: .34, vertexColors: true }, silicone = () => mat(COL.sil, SIL);

/* ---------- boards ---------- */
const board = mat(0xf2f5f6, { roughness: .5 }), peg0 = mat(0xe9eeee, { roughness: .45 });
M.screw = () => { const sh = once('knob', () => { const q = new THREE.Shape(); for (let i = 0; i <= 120; i++) { const a = i / 120 * PI * 2, r = .56 + .045 * Math.cos(a * 14); q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return q; }), g = grp(), k = slab(sh, .5, board, .08); k.position.y = .5; g.add(k); cyl(.3, .1, board, [0, 1.02, 0], g, .26, 24); cyl(.16, 1.2, steel, [0, 0, 0], g); return g; };
M.plate = (w = 12, d = 15, hole) => { const sh = rrect(w, d, 1.1); if (hole) { const p = new THREE.Path(); p.absarc(hole[0], -hole[1], hole[2], 0, PI * 2, true); sh.holes.push(p); } const g = grp(slab(sh, .5, board, .09)); g.sc = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { const s = M.screw(); s.position.set(x * (w / 2 - .95), 0, z * (d / 2 - .95)); g.add(s); g.sc.push(s); } return g; };
const post = (x, z, h, g, r = .2) => { cyl(r, h, peg0, [x, .5 + h / 2, z], g); ball(r, peg0, [x, .5 + h, z], g); cyl(r * 1.9, .14, peg0, [x, .55, z], g, r * 1.3); };
const eye = (x, y, z, g) => { post(x, z, y - 1.3, g, .23); cyl(.3, .2, steel, [x, y - .72, z], g, .3, 6); cyl(.12, .3, steel, [x, y - .58, z], g); mesh(new THREE.TorusGeometry(.53, .11, 14, 36), steel, [x, y, z], g); };
/* ring board: ten metal eyes, 3 + 4 + 3 */
const EY = 2.55, EYES = [...[2.6, -.4, -3.4].map(z => [-3.6, z]), ...[-4.9, -2, .9, 3.8].map(z => [0, z]), ...[2.6, -.4, -3.4].map(z => [3.6, z])];
M.rings = () => { const g = M.plate(); for (const [x, z] of EYES) eye(x, EY, z, g); return g; };
M.bowelPlate = () => { const g = M.plate(12, 13); for (const [x, z] of [[0, -4.4], [-3.4, 0], [3.4, 0], [0, 4.4]]) eye(x, 2.25, z, g); return g; };
/* post board: three tall posts, four short ones and a round hole that holds the dish. [x, z, tall] */
const POSTS = [[-3.6, -4.6, 1], [-3.6, -1.7, 1], [-3.6, 1.2, 1], [.1, -4.7, 0], [.1, -2.1, 0], [3.7, -4.7, 0], [3.7, -2.1, 0]], BR = .82, B1 = .5 + BR, ballY = lvl => B1 + lvl * 1.5, DISH = [2, 3];
M.posts = (dish = true) => { const g = M.plate(12, 15, [...DISH, 2.35]); for (const [x, z, tall] of POSTS) post(x, z, tall ? 2.75 : 1.6, g); if (dish) { const d = M.dish(); d.position.set(DISH[0], .1, DISH[1]); g.add(d); } return g; };
M.dish = (r = 2.3) => { const m = mat(0xd5e8f3, { transparent: true, opacity: .42, roughness: .08, side: 2, depthWrite: false }), p = [[0, 0], [r - .1, 0], [r, .08], [r, 1.05], [r - .05, 1.1], [r - .1, 1.05], [r - .1, .14], [r - .18, .08], [0, .08]].map(q => new THREE.Vector2(...q)), g = grp(), o = mesh(new THREE.LatheGeometry(p, 56), m, [0, 0, 0], g), e = mesh(new THREE.TorusGeometry(r - .05, .035, 8, 64), mat(0xffffff, { roughness: .15 }), [0, 1.1, 0], g); e.rotation.x = PI / 2; o.castShadow = false; return g; };
/* foam ball with a real hole through it */
const foam = () => once('foam', () => { const g = sculpt((x, y, z) => smax(Math.hypot(x, y, z) - BR, .27 - Math.hypot(x, z), .12), [-1, -1, -1], [1, 1, 1], .085), c = g.attributes.color, n = g.attributes.normal; let s = 7; const r = () => ((s = s * 16807 % 2147483647) / 2147483647 - .5); for (let i = 0; i < c.count; i++) { const k = c.getX(i) * (1 + r() * .2); c.setXYZ(i, k, k, k); n.setXYZ(i, n.getX(i) + r() * .3, n.getY(i) + r() * .3, n.getZ(i) + r() * .3); } return g; });
M.ball = c => grp(mesh(foam(), mat(c, { roughness: 1, vertexColors: true })));
M.pearl = (c, r = .3) => { const o = mesh(once('pearl', () => sculpt((x, y, z) => smax(Math.hypot(x, y, z) - 1, .3 - Math.hypot(x, z), .1), [-1.2, -1.2, -1.2], [1.2, 1.2, 1.2], .14)), mat(c, { roughness: .28, vertexColors: true })); o.scale.setScalar(r); return grp(o); };
M.bead = (c, r = .33, h = .62) => { const b = .05, s = new THREE.Shape(); s.absarc(0, 0, r, 0, PI * 2); const o = new THREE.Path(); o.absarc(0, 0, r * .5, 0, PI * 2, true); s.holes.push(o); return slab(s, h, mat(c, { roughness: .32 }), b); };
/* clear peg board, 13 x 13 */
const PB = { n: 13, p: .72, y: .32 }, peg = (i, j) => [(i - 6) * PB.p, (j - 6) * PB.p];
M.pegs = () => { const w = PB.n * PB.p + .7, m = mat(0xeaf3f8, { transparent: true, opacity: .72, roughness: .12 }), g = grp(slab(rrect(w, w, .35), .3, m, .05)); for (const [x, z, a, b] of [[0, 1, w - .5, .12], [0, -1, w - .5, .12], [1, 0, .12, w - .5], [-1, 0, .12, w - .5]]) box(a, .16, b, m, [x * (w / 2 - .12), .36, z * (w / 2 - .12)], g).castShadow = false; const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.07, .095, .42, 10), mat(0xbfd3df, { roughness: .2 }), PB.n * PB.n), x = new THREE.Matrix4(); let k = 0; for (let i = 0; i < PB.n; i++) for (let j = 0; j < PB.n; j++) { const [a, b] = peg(i, j); x.setPosition(a, .5, b); im.setMatrixAt(k++, x); } im.castShadow = true; g.add(im); return g; };

/* ---------- dot pad: amber silicone, 6 rows per double column ---------- */
const DR = 1.24, DOTS = { a: { x: 3.9, half: .405, z: -7.9, c: 1 }, b: { x: -1.2, half: .44, z: 1.9, c: 0 }, c: { x: .7, half: .42, z: -7.9, c: 0 }, d: { x: -4.6, half: .42, z: 1.9, c: 1 } };
const dotMid = (col, i) => [DOTS[col].x, DOTS[col].z + i * DR];                          // centre between the two dots of row i
M.dots = () => {
  const g = grp(slab(rrect(14.3, 19.6, 2), 1.4, mat(COL.amber, { roughness: .2 }), .32)), P = [[], []];
  for (const d of Object.values(DOTS)) for (let i = 0; i < 6; i++) for (const s of [-1, 1]) P[d.c].push([d.x + s * d.half, d.z + i * DR]);
  for (let i = 0; i < 20; i++) { P[0].push([-5.7 + (i % 2) * .3, -7.9 + i * .33]); P[1].push([5.7 - (i % 2) * .3, 1.9 + i * .33]); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { P[(i + j) % 2].push([-4.3 + j * 1.15, -7.9 + i * DR]); P[(i + j + 1) % 2].push([1.6 + j * 1.15, 1.9 + i * DR]); }
  const x = new THREE.Matrix4(); P.forEach((L, i) => { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.085, .085, .02, 16), flat([0xe0281c, 0x173a7a][i]), L.length); L.forEach((p, k) => { x.setPosition(p[0], 1.4, p[1]); im.setMatrixAt(k, x); }); g.add(im); }); return g;
};

/* ---------- wound pad: one sheet of silicone pushed up and down ---------- */
const arch = { c: [.9, -3.9], rx: 2.7, rz: 2.5, at: a => [arch.c[0] + Math.cos(a) * arch.rx, arch.c[1] - Math.sin(a) * arch.rz], yaw: a => Math.atan2(Math.sin(a) / arch.rz, Math.cos(a) / arch.rx) };
const PAD = { size: 16.2, arch, star: { c: [5.7, -5.6], arms: [-90, 30, 150].map(deg), r: 1.5, y: 1.55 }, purse: { c: [-3.5, 1.3], r: .8, y: 1.72 } };
const padShape = () => once('padShape', () => {
  const cv = (pts, n = 26) => new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1])), false, 'centripetal').getPoints(n).map(p => [p.x, p.z]), sweep = (n, a, b, f) => Array.from({ length: n + 1 }, (_, i) => f(deg(a + (b - a) * i / n))), [px, pz] = PAD.purse.c;
  const lips = [cv([[-7.1, -6.7], [-5.8, -6.55], [-4.4, -6.75], [-3, -6.6]]), cv([[-7.1, -4.9], [-6, -5.3], [-4.6, -4.4], [-3.3, -4.8]]), sweep(28, 160, 20, arch.at), cv([[7, -2.7], [6.7, -1], [7, .8], [6.7, 2.4]]), cv([[-7.1, 5.6], [-4, 5.5], [-1, 5.7], [2.6, 5.55]], 34), cv([[-7.1, 6.95], [-4, 7.05], [-1, 6.85], [2.6, 7]], 34), cv([[4.5, 7], [5.7, 6.4], [6.6, 5.4], [7, 4.2]])];
  const leaf = s => cv([[2.6, -.9], [3.1 + s * .75, .3], [3.6 + s * .85, 1.5], [4, 2.8]]), cuts = [sweep(40, 0, 360, a => [px + Math.cos(a) * PAD.purse.r, pz + Math.sin(a) * PAD.purse.r]), sweep(30, -60, 200, a => [px + Math.cos(a) * 2.05, pz + Math.sin(a) * 2.05]), leaf(-1), leaf(1), ...PAD.star.arms.map(a => [[PAD.star.c[0], PAD.star.c[1]], [PAD.star.c[0] + Math.cos(a) * .92, PAD.star.c[1] + Math.sin(a) * .92]])];
  const wrap = L => { const xs = L.map(p => p[0]), zs = L.map(p => p[1]); return { L, b: [Math.min(...xs) - .9, Math.max(...xs) + .9, Math.min(...zs) - .9, Math.max(...zs) + .9] }; }, near = (c, x, z) => { if (x < c.b[0] || x > c.b[1] || z < c.b[2] || z > c.b[3]) return 9; let d = 9; for (let i = 1; i < c.L.length; i++) d = Math.min(d, rod2(x, z, ...c.L[i - 1], ...c.L[i], 0)); return d; }, A = lips.map(wrap), B = cuts.map(wrap), h2 = PAD.size / 2, bell = x => Math.exp(-x * x);
  const y = (x, z) => { let h = 1; h += .72 * S01((2.95 - Math.hypot(x - px, z - pz)) / .75) + .62 * S01(-rod2(x, z, 2.8, -.5, 3.8, 2.4, 1.75) / .75) + .55 * S01((PAD.star.r - Math.hypot(x - PAD.star.c[0], z - PAD.star.c[1])) / .3); let a = 9, b = 9; for (const c of A) a = Math.min(a, near(c, x, z)); for (const c of B) b = Math.min(b, near(c, x, z)); if (a < .9) h += .36 * bell((a - .29) / .19) - .1 * bell(a / .12); if (b < .5) h -= .18 * bell(b / .14); const e = h2 - Math.max(Math.abs(x), Math.abs(z)); return e < .3 ? h - .3 + Math.sqrt(Math.max(0, .09 - (.3 - e) ** 2)) : h; };
  return { lips, cuts, y };
});
M.pad = () => {
  const { lips, cuts, y } = padShape(), dk = new THREE.MeshBasicMaterial({ color: 0xa32a26, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), geo = once('pad', () => {
    const n = 148, s = PAD.size, P = [], C = [], I = [], w = n + 3, H = new Float32Array(w * w), at = i => clamp(i - 1, 0, n) / n * s - s / 2; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const e = !i || !j || i === w - 1 || j === w - 1; H[j * w + i] = e ? 0 : y(at(i), at(j)); }
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { let q = 0, k = 0; for (const [a, b] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) { const u = i + a, v = j + b; if (u > 0 && v > 0 && u < w - 1 && v < w - 1) { q += H[v * w + u]; k++; } } const o = clamp(1 - (k ? q / k - H[j * w + i] : 0) * 1.7, .62, 1.06); P.push(at(i), H[j * w + i], at(j)); C.push(o, o * .97, o * .97); if (i < w - 1 && j < w - 1) { const a = j * w + i; I.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
  }), g = grp(mesh(geo, silicone()));
  const line = (L, r) => { const o = tubeOf(L.map(p => V(p[0], y(p[0], p[1]) + .05, p[1])), r, dk, r, 44, 8); o.castShadow = o.receiveShadow = false; g.add(o); }; lips.forEach(L => line(L.slice(1, -1), .055)); cuts.forEach(L => line(L.length > 2 ? L : [L[0], [(L[0][0] + L[1][0]) / 2, (L[0][1] + L[1][1]) / 2], L[1]], .085)); return g;
};

/* ---------- organs ----------
   ORG.xxx.f is the solid. pick = where the lesson works: the middle of a straight vessel or tube, [x, z]. */
const ARM = [...new THREE.CatmullRomCurve3([[2.4, -3.35], [3.5, -3.75], [4.6, -3.6], [5.25, -2.9], [5.45, -1.9]].map(p => V(p[0], .6, p[1])), false, 'centripetal').getPoints(12).map(p => p.toArray()), [5.45, .6, .3]];
const ORG = {
  /* seen from the front: food pipe top left, fundus top right, pylorus and duodenum bottom left, four vessels on the greater curve */
  stomach: { lo: [-6.6, -.15, -8], hi: [7.6, 2.05, 5.8], pick: [5.95, -1.3], hole: [1.9, -1.4], ves: [[[3.8, -3.2], [5.6, -3.7], [6.9, -4.3]], [[3.6, -1.3], [5.6, -1.3], [7.2, -1.3]], [[3.2, .5], [5.2, .7], [6.7, .95]], [[2.6, 2.1], [4.4, 2.6], [5.7, 3.2]]], f: (x, y, z) => {
    let d = rod2(x, z, 1.8, -4.9, 2.1, -2.6, 2.65, 2.85); d = smin(d, rod2(x, z, 2.1, -2.6, 1.4, .8, 2.85, 2.55), .5); d = smin(d, rod2(x, z, 1.4, .8, -.9, 3.1, 2.55, 1.8), .9); d = smin(d, rod2(x, z, -.9, 3.1, -3, 3.3, 1.8, .95), .6); d = smin(d, Math.max(rod2(x, z, -3.8, 3.1, -5.5, 1.2, 1.25, 1.1), -(x + 5.05) * .68 - (z - 1.7) * .74), .3); d = smin(d, Math.max(rod2(x, z, -2.4, -7.2, -.7, -3.6, .9, 1.1), -(x + 2.05) * .43 - (z + 6.45) * .9), .55);
    let s = loaf(d, y, 1.25 + .45 * Math.exp(-((x - 1.8) ** 2 / 9 + (z + 1.8) ** 2 / 14)), .6); s = smax(s, .45 - Math.hypot((x + 2.05) * .9 - (z + 6.45) * .43, y - .62) - Math.max(0, (x + 2.05) * .43 + (z + 6.45) * .9 - .25), .12); s = smax(s, .5 - Math.hypot((x + 5.05) * .74 - (z - 1.7) * .68, y - .62) - Math.max(0, (x + 5.05) * .68 + (z - 1.7) * .74 - .25), .12);
    if (x > 2) for (const L of ORG.stomach.ves) { const v = Math.min(rod3(x, y, z, [L[0][0], .65, L[0][1]], [L[1][0], .65, L[1][1]], .4, .31), rod3(x, y, z, [L[1][0], .65, L[1][1]], [L[2][0], .65, L[2][1]], .31)); s = smin(s, v, .4); } return s; } },
  /* right lobe on the left, thin left lobe on the right, four branches under the edge */
  liver: { lo: [-7.6, -.15, -5.2], hi: [7.4, 2.05, 5], pick: [.05, 3.1], ves: [[-1.45, [-1.75, 4]], [.05, [.05, 4.4]], [1.5, [1.7, 4]], [2.95, [3.4, 3.4]]], f: (x, y, z) => {
    let d = rod2(x, z, -3.6, -1.2, -.4, -1.5, 3.05, 2.7); d = smin(d, rod2(x, z, -.4, -1.5, 3.7, -2, 2.7, 1.75), .8); d = smin(d, rod2(x, z, 3.7, -2, 6.4, -2.7, 1.75, .6), .8); d = smin(d, rod2(x, z, -4.4, .2, -5.4, 2.9, 2.3, .8), 1);
    let s = loaf(d, y, 1.05 + .75 * Math.exp(-((x + 2.4) ** 2 / 14 + (z + 1.6) ** 2 / 6)) - .22 * Math.exp(-((rod2(x, z, 1.9, -5, 2.3, 1, 0) / .16) ** 2)), .5); if (z > -.6) for (const [a, e] of ORG.liver.ves) { const v = Math.min(rod3(x, y, z, [a, .65, .2], [a, .65, 2], .44, .37), rod3(x, y, z, [a, .65, 2], [e[0], .65, e[1]], .37)); s = smin(s, v, .45); } return s; } },
  /* fundus at the far end, cervix towards you. On each side a tube that comes round towards you and an ovary */
  uterus: { lo: [-7, -.15, -5.6], hi: [7, 1.95, 5.6], pick: [5.45, -.95], f: (x0, y, z) => {
    const x = Math.abs(x0), q = (a, b, r, r2) => rod3(x, y, z, a, b, r, r2); let d = rod2(x, z, 0, -2.7, .9, -2.7, 2.2); d = smin(d, rod2(x, z, 0, -2.2, 0, 1.2, 2.55, 1.35), .8); d = smin(d, rod2(x, z, 0, 1.6, 0, 3.7, 1.2, 1.35), .6); d = smin(d, rod2(x, z, 1.7, -3.1, 2.8, -3.45, 1.2, .45), .7);
    let s = loaf(d, y, 1.15 + .6 * Math.exp(-(x * x / 7 + (z + 2.2) ** 2 / 9)), .56); s = smax(s, .34 - Math.hypot(x * .75, y - .6) - Math.max(0, 4.6 - z), .4);
    const o = loaf(rod2(x, z, 3.35, .75, 3.9, 1.35, .72, .8), y, 1.2, .56); s = smin(s, smin(o, q([1.3, .45, .1], [3.1, .5, .7], .3, .22), .35), .35);
    let t = 9; if (x > 2) for (let i = 1; i < ARM.length; i++) t = Math.min(t, q(ARM[i - 1], ARM[i], i < 3 ? .36 : .3, .3));
    const mx = 5.45 - Math.max(0, z - .3) * .42, rr = Math.hypot(x - mx, y - .68), a = Math.atan2(y - .68, x - mx), u = clamp((z - .3) / 1.5, 0, 1), rim = Math.max(rr - .3 - (.42 + .06 * Math.cos(a * 8)) * u * u, z - 1.8 - .12 * Math.cos(a * 8), .2 - z); t = smin(t, rim * .9, .1); t = smax(t, .52 * u * u - rr - Math.max(0, .9 - z), .08); return smin(s, t, .3); } }
};
for (const k in ORG) M[k] = () => grp(mesh(once(k, () => sculpt(ORG[k].f, ORG[k].lo, ORG[k].hi, .155)), silicone()));

/* ---------- bowel ---------- */
const WALL = .17;
/* open tube with a real wall. half = keep only the lower half. trim = angle taken off its near edge, so an instrument can come in over it */
M.tube = (len, r = 1.55, half, trim = 0) => {
  const m = mat(COL.sil, { roughness: .3 }), a = r - WALL, l = len / 2, e = .06, p = [[a, 0], [a, l - e], [a + .02, l - .015], [a + e, l], [r - e, l], [r - .02, l - .015], [r, l - e], [r, e - l], [r - .02, .015 - l], [r - e, -l], [a + e, -l], [a + .02, .015 - l], [a, e - l], [a, 0]].reverse().map(q => new THREE.Vector2(...q));
  const o = mesh(new THREE.LatheGeometry(p, half ? 28 : 56, half ? PI : 0, half ? PI - trim : PI * 2), m); if (half) for (const s of [-1, 1]) { const e = s > 0 ? -trim : PI, c = mesh(new THREE.PlaneGeometry(WALL, len), m, [(a + WALL / 2) * Math.sin(e), 0, (a + WALL / 2) * Math.cos(e)], o); c.rotation.y = PI / 2 + e; c.material = mat(COL.sil, { roughness: .3, side: 2 }); } o.rotation.z = PI / 2; return o;
};
/* flat bar that follows a line, w = [half width at each point] */
const ribbon = (pts, w, h, m, bev = .14) => { const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], p[1], 0)), false, 'centripetal'), n = 36, A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, p = c.getPoint(u), t = c.getTangent(u), k = u * (w.length - 1), j = Math.min(w.length - 2, Math.floor(k)), r = mix(w[j], w[j + 1], k - j); A.push([p.x - t.y * r, p.y + t.x * r]); B.unshift([p.x + t.y * r, p.y - t.x * r]); } return slab(new THREE.Shape([...A, ...B].map(p => new THREE.Vector2(...p))), h, m, bev); };
/* spring clamp, jaws towards -z */
M.clamp = () => { const g = grp(), k = mat(0x262c32, { roughness: .55 }), tip = mat(0xf28a2e, { roughness: .6 }); [1, -1].forEach((s, i) => { const a = ribbon([[s * .42, 2.5], [s * 1.35, 1.5], [s * .95, .1], [-s * .2, -.9], [-s * 1.35, -2.6], [-s * 1.95, -4.6]], [.24, .34, .5, .52, .36, .42], .62, k); a.position.y = i ? -.32 : -.3; a.scale.y = i ? .96 : 1; g.add(a); const p = box(.42, .78, .85, tip, [s * .24, 0, -2.4], g); p.rotation.y = -s * .12; }); cyl(.46, .95, k, [0, 0, .72], g, .46, 28); cyl(.2, 1.05, steel, [0, 0, .72], g, .2, 20); const c = mesh(new THREE.TorusGeometry(.62, .07, 8, 40, PI * 1.6), steel, [0, .36, .72], g); c.rotation.x = PI / 2; return g; };

/* ---------- cutting cloth and its clip ---------- */
const CUT = { s: 10, r: 2.5 };
const clothTex = () => once('cloth', () => tex(1024, 1024, (g, w) => { const k = w / CUT.s; g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(120,135,145,.22)'; for (let i = 0; i < w; i += 18) for (let j = 0; j < w; j += 18) { g.beginPath(); g.arc(i + (j / 18 % 2) * 9, j, 3, 0, 7); g.fill(); } for (const [c, l] of [['rgba(28,38,48,.82)', .42], ['rgba(28,38,48,.25)', .62]]) { g.strokeStyle = c; g.lineWidth = l * k; g.beginPath(); g.arc(w / 2, w / 2, CUT.r * k, 0, 7); g.stroke(); } }));
/* cloth lying flat, its clipped edge at z = -5 */
M.cloth = () => { const g = new THREE.PlaneGeometry(CUT.s, CUT.s, 40, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, .1 * S01((5 - y) / 4) * (Math.sin(x * 1.1 + y * .5) + Math.sin(y * 1.3 - x * .4)) * .6); } g.computeVertexNormals(); const o = mesh(g, mat(0xffffff, { map: clothTex(), side: 2, roughness: .95 })); o.rotation.x = -PI / 2; return grp(o); };
/* bar that carries the clip, y = height of its top */
M.bar = y => { const g = grp(), b = slab(rrect(22, 2, .5), .7, board, .12); b.position.y = y - .7; g.add(b); for (const x of [-9.6, 9.6]) { cyl(.32, y - .6, steel, [x, (y - .6) / 2, 0], g); const s = M.screw(); s.position.set(x, y - .5, 0); g.add(s); } return g; };
/* wide bag clip. It bites along z = 0 and its lever points away */
M.clip = () => {
  const g = grp(), m = mat(0xf7f9fa, { roughness: .35 }), bar = (y, w) => { const b = slab(rrect(w, 1.3, .3), .34, m, .1); b.position.set(0, y, -.35); g.add(b); }; bar(-.4, 11.6); bar(.06, 11.2);
  const q = new THREE.Shape(); [[-5.2, 0], [5.2, 0], [4.6, .9], [2.6, 1.5], [2.3, 3.2]].forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](...p)); q.quadraticCurveTo(2.1, 4.3, 0, 4.3); q.quadraticCurveTo(-2.1, 4.3, -2.3, 3.2); q.lineTo(-2.6, 1.5); q.lineTo(-4.6, .9); q.closePath(); const h = new THREE.Path(); h.absellipse(0, 3.1, 1.15, .55, 0, PI * 2, true); q.holes.push(h); const l = slab(q, .32, m, .09); l.position.set(0, .4, -.5); l.rotation.x = .16; g.add(l); for (const x of [-1.9, 1.9]) { const c = cyl(.32, .9, m, [x, .5, -1.5], g); c.rotation.z = PI / 2; const s = cyl(.12, 1.1, steel, [x, .5, -1.5], g); s.rotation.z = PI / 2; } return g;
};
