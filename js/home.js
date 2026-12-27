/* LAPCRAFT: 3D models of things you find at home. Sculpted in code, in centimetres, no photos.
   Each H.xxx() returns a THREE.Group sitting on the floor (y = 0). The animations use these. kit.js holds the shop kit. */
'use strict';
const H = {}, WOOD = 0xf0d2a0, MINT = 0x6fc4b3, NITRILE = 0x7f93e6, CASING = 0xf3a99b;
/* a 10 cm tile of a material: base colour with random specks. L = [[colour, how many, radius in px], ...] */
const speck = (k, base, L) => once('tx' + k, () => { let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647, t = tex(512, 512, g => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (const [c, n, q] of L) { g.fillStyle = c; for (let i = 0; i < n; i++) { const x = r() * 512, y = r() * 512, a = q * (.4 + r()), b = a * (.5 + r() * .6), w = r() * 3; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.beginPath(); g.ellipse(x + dx, y + dy, a, b, w, 0, 7); g.fill(); } } } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(.1, .1); return t; });
const skin = {
  sponge: () => mat(0xffffff, { map: speck('sp', '#ffd44d', [['#e9b526', 420, 7], ['#d99e14', 150, 5], ['#ffe07a', 200, 6]]), roughness: 1 }), scour: () => mat(0xffffff, { map: speck('sc', '#3d9a5b', [['#2c7d46', 900, 4], ['#59b474', 700, 3]]), roughness: 1 }),
  cork: () => mat(0xffffff, { map: speck('ck', '#d3a673', [['#c39259', 420, 5], ['#a97a45', 110, 4], ['#dfb788', 420, 5]]), roughness: .95 }), card: () => mat(0xffffff, { map: speck('cd', '#c89f6d', [['#bb9160', 260, 5], ['#d6b083', 260, 5]]), roughness: .95 })
};
const wood = mat(WOOD, { roughness: .75 }), ink = c => flat([0xd0281c, 0x173a7a, 0x22303c][c]);

/* ---------- things to work on ---------- */
H.sponge = (w = 13, d = 10, h = 2.2) => { const g = grp(), a = slab(rrect(w, d, .8), .55, skin.scour(), .08), b = slab(rrect(w, d, .8), h - .5, skin.sponge(), .16); b.position.y = .5; g.add(a, b); return g; };
H.cork = (w = 13, d = 15, h = .8) => grp(slab(rrect(w, d, .5), h, skin.cork(), .06));
H.card = (w, d, h = .32) => grp(slab(rrect(w, d, .15), h, skin.card(), .03));
H.mat = (w = 12, d = 17, h = 1.4, c = MINT) => grp(slab(rrect(w, d, .7), h, mat(c, { roughness: .8 }), .12));
H.paper = (w, d, draw) => { const g = new THREE.PlaneGeometry(w, d), o = mesh(g, mat(0xffffff, { map: draw ? tex(1024, Math.round(1024 * d / w), (c, W, D) => { c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, W, D); c.scale(W / w, W / w); c.translate(w / 2, d / 2); draw(c); }) : null, roughness: .95 }), [0, .04, 0]); o.rotation.x = -PI / 2; o.castShadow = false; return grp(o); };
/* mat with pairs of pen dots: columns a and b of DOTS, so stitches land on them */
H.dots = () => { const g = H.mat(12, 19.2), x = new THREE.Matrix4(); for (const [k, c] of [['a', 1], ['b', 0]]) { const D = DOTS[k], im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.085, .085, .02, 16), ink(c), 12); for (let i = 0; i < 12; i++) { x.setPosition(D.x + (i % 2 ? 1 : -1) * D.half, 1.4, D.z + Math.floor(i / 2) * DR); im.setMatrixAt(i, x); } g.add(im); } return g; };

/* ---------- things that stand up ---------- */
H.pencil = (h, c = COL.yellow) => { const g = grp(), b = cyl(.3, h - .75, mat(c, { roughness: .5 }), [0, (h - .75) / 2, 0], g, .3, 6); b.rotation.y = .3; cyl(.31, .4, mat(0xc9cfd2, { roughness: .3, metalness: .6 }), [0, h - .56, 0], g, .31, 24); cyl(.28, .32, mat(0xf29aa3, { roughness: .9 }), [0, h - .22, 0], g, .26, 24); ball(.26, mat(0xf29aa3, { roughness: .9 }), [0, h - .08, 0], g).scale.y = .35; return g; };
H.pick = h => { const g = grp(); cyl(.085, h - .3, wood, [0, (h - .3) / 2, 0], g, .085, 10); cyl(.085, .3, wood, [0, h - .15, 0], g, .02, 10); return g; };
/* twelve pencil stubs in a cork board, six and six, like the pegs of the standard test */
const STUB = [[-4.6, -5], [-2.4, -5], [-4.6, -2.3], [-2.4, -2.3], [-4.6, .4], [-2.4, .4]].flatMap((p, i, A) => i < 5 ? [p] : [...[p], ...A.map(q => [-q[0], q[1]])]), STH = 2.9;
H.stubs = () => { const g = H.cork(13, 14); STUB.forEach(([x, z], i) => { const p = H.pencil(STH - .3, RC[i % 6]); p.position.set(x, .3, z + 1.2); g.add(p); }); return g; };
/* seven stubs pushed in to different depths */
const TALL = [[-3.8, -4.4, 3.4], [-3.4, -.6, 1.9], [-1.6, -2.7, 2.6], [.2, -4.8, 1.8], [.6, -.4, 3.2], [2.5, -2.8, 2.1], [4.1, -4.6, 2.9]];
H.tall = () => { const g = H.cork(13, 12); TALL.forEach(([x, z, h], i) => { const p = H.pencil(h, RC[(i * 2 + 1) % 6]); p.position.set(x, .3, z + 2); g.add(p); }); return g; };
/* toothpicks in a sponge */
const PK = { x: [-4.4, -2.2, 0, 2.2, 4.4], z: [-3, -1, 1, 3], top: 1.7, h: 1.15 }, pickAt = (i, j) => [PK.x[i], PK.z[j]];
H.picks = () => { const g = H.sponge(12.4, 8.8, PK.top); for (const x of PK.x) for (const z of PK.z) { const p = H.pick(PK.h + .5); p.position.set(x, PK.top - .5, z); g.add(p); } return g; };
/* bent paper clips standing in cork. Each loop faces the way r (0 = you pass towards or away from yourself) */
H.clipLoop = (y, r = 0, c = steel) => { const g = grp(), a = .5, m = c, P = [V(-.12, .2, 0), V(-.12, y - .75, 0)]; for (let i = 0; i <= 20; i++) { const t = -PI / 2 - .25 - i / 20 * (2 * PI - .5); P.push(V(Math.cos(t) * a, y + Math.sin(t) * a, 0)); } P.push(V(.12, y - .75, 0), V(.12, .2, 0)); g.add(tubeOf(P, .065, m, .065, 70, 8)); g.rotation.y = r; return g; };
const LY = 2.5, LOOPS = [...[3, 0, -3].map(z => [-3.8, z]), ...[-4.6, -1.5, 1.6].map(z => [0, z]), ...[3, 0, -3].map(z => [3.8, z])];
H.loops = () => { const g = H.cork(12.4, 14); LOOPS.forEach(([x, z], i) => { const c = H.clipLoop(LY, 0, i % 3 === 1 ? mat(COL.coral, { roughness: .35 }) : i % 3 ? mat(COL.port, { roughness: .35 }) : steel); c.position.set(x, 0, z); g.add(c); }); return g; };

/* ---------- things to move ---------- */
/* grip: how jaws must lie on a thing (engine.js, solve). wire = across it, between the faces. sheet = pinched through its thickness, along nor. faces = flat on two opposite sides */
H.ring = (c, R = .62, r = .2) => { const g = grp(), t = mesh(new THREE.TorusGeometry(R, r, 14, 36), mat(c, { roughness: .85 }), [0, 0, 0], g); t.rotation.x = PI / 2; g.userData.grip = { type: 'wire', tan: L => [-L.z, 0, L.x], w: r * 1.5, bite: .34 }; return g; };
H.straw = (c, r = .36, h = .85) => { const o = once('straw' + r + h, () => new THREE.LatheGeometry([[r - .07, 0], [r, 0], [r, h], [r - .07, h], [r - .07, 0]].map(q => new THREE.Vector2(...q)), 28)), g = grp(mesh(o, mat(c, { roughness: .35, side: 2 }))); for (const y of [.24, .56]) { const b = mesh(new THREE.TorusGeometry(r, .035, 6, 28), mat(0xffffff, { roughness: .4 }), [0, y * h / .85, 0], g); b.rotation.x = PI / 2; } g.userData.grip = { type: 'sheet', nor: L => [L.x, 0, L.z], w: .1, bite: .32 }; return g; };   // one jaw in the hole, one outside
H.bean = c => { const g = grp(), b = ball(.36, mat(c, { roughness: .45 }), [0, 0, 0], g); b.scale.set(1, .72, .7); g.userData.grip = { type: 'free', w: .56, bite: .34 }; return g; };
const BEANC = [0xf2e2c2, 0xd9b98a, 0x8c3b2a, 0xf2e2c2, 0x4b8f4e];
H.die = (a = 1.3) => { const m = [1, 6, 2, 5, 3, 4].map(n => mat(0xffffff, { roughness: .35, map: once('die' + n, () => tex(128, 128, (g, w) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, w); g.fillStyle = n === 1 ? '#d0281c' : '#22303c'; const D = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [0, 2], [2, 0], [2, 2]], 5: [[0, 0], [0, 2], [2, 0], [2, 2], [1, 1]], 6: [[0, 0], [0, 1], [0, 2], [2, 0], [2, 1], [2, 2]] }[n]; for (const [i, j] of D) { g.beginPath(); g.arc(32 + i * 32, 32 + j * 32, 12, 0, 7); g.fill(); } })) })); const g = grp(mesh(new THREE.BoxGeometry(a, a, a), m, [0, 0, 0])); g.userData.grip = { type: 'faces', nors: [[1, 0, 0], [0, 0, 1]], w: a, bite: .5 }; return g; };
/* paper cup upside down. hole = radius of the hole in its base (now on top) */
H.cup = (h = 4.2, r = 3, hole = .85, r2 = r * .8) => { const g = grp(), m = mat(0xffffff, { roughness: .8, side: 2, map: once('cup', () => { const t = tex(256, 256, c => { c.fillStyle = '#fdfdfb'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#f0563d'; c.fillRect(0, 60, 256, 70); c.fillStyle = '#ffc72e'; c.fillRect(0, 140, 256, 22); }); t.wrapS = THREE.RepeatWrapping; return t; }) }); mesh(new THREE.CylinderGeometry(r2, r, h, 48, 1, true), m, [0, h / 2, 0], g); const t = mesh(new THREE.RingGeometry(hole || .001, r2, 48), mat(0xfdfdfb, { roughness: .8, side: 2 }), [0, h - .12, 0], g); t.rotation.x = -PI / 2; const e = mesh(new THREE.TorusGeometry(r2, .09, 8, 48), mat(0xffffff, { roughness: .7 }), [0, h, 0], g); e.rotation.x = PI / 2; const b = mesh(new THREE.TorusGeometry(r, .13, 8, 48), mat(0xffffff, { roughness: .7 }), [0, .1, 0], g); b.rotation.x = PI / 2; if (hole) { const k = mesh(new THREE.CircleGeometry(hole, 32), flat(0x3a2c2a), [0, h - .5, 0], g); k.rotation.x = -PI / 2; k.castShadow = false; const q = mesh(new THREE.TorusGeometry(hole, .06, 8, 36), mat(COL.coral), [0, h - .11, 0], g); q.rotation.x = PI / 2; } return g; };

/* ---------- things that hold ---------- */
/* wooden clothes peg, jaws towards -z */
H.peg = () => { const g = grp(); for (const s of [-1, 1]) { const q = ribbon([[s * .24, 3], [s * .34, 1.6], [s * .3, .6], [s * .66, -.9], [s * 1.1, -3.4]], [.2, .27, .3, .3, .26], .9, wood, .08); q.position.y = -.45; g.add(q); } const c = mesh(new THREE.TorusGeometry(.42, .1, 8, 28), steel, [0, .1, -.5], g); c.rotation.x = PI / 2; for (const s of [-1, 1]) cyl(.1, 1.05, steel, [s * .5, 0, -.5], g, .1, 12); return g; };
H.pin = (c = COL.coral) => { const g = grp(), m = mat(c, { roughness: .3 }); cyl(.32, .16, m, [0, .1, 0], g, .3, 24); cyl(.2, .6, m, [0, .48, 0], g, .17, 24); cyl(.3, .14, m, [0, .84, 0], g, .32, 24); return g; };
/* cloth pattern with two rings 5 mm apart: cut in the white space between them */
H.ringTex = () => once('ring2', () => tex(1024, 1024, (g, w) => { const k = w / CUT.s; g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, w, w); g.strokeStyle = 'rgba(120,135,145,.16)'; g.lineWidth = 2; for (let i = 0; i < w; i += 14) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, w); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.strokeStyle = '#1b2c42'; g.lineWidth = .11 * k; for (const r of [CUT.r - .27, CUT.r + .27]) { g.beginPath(); g.arc(w / 2, w / 2, r * k, 0, 7); g.stroke(); } }));
/* bamboo stick on two cups, y = height of the stick */
H.rail = y => { const g = grp(), b = cyl(.28, 21, wood, [0, y, 0], g, .28, 16); b.rotation.z = PI / 2; for (const x of [-8.7, 8.7]) { const c = H.cup(y - .25, 1.9, 0, 1.4); c.position.x = x; g.add(c); } return g; };
/* cork board with four pins, for the bowel lessons */
H.anchor = () => { const g = H.cork(12, 13, .6); [[0, -5], [-3.6, 2.6], [3.6, 2.6], [0, 5]].forEach(([x, z], i) => { const p = H.pin(RC[i]); p.position.set(x, .55, z); g.add(p); }); return g; };

/* ---------- tissue ---------- */
/* a rubber glove stuffed with cotton wool, fingers towards you. fingers = [x at the palm, x and z of the tip, radius] */
const GLOVE = { lo: [-7.2, -.15, -7.4], hi: [6.2, 3, 7.6], fing: [[-2.65, -3.7, 4.7, .74], [-.95, -1.25, 6.4, .8], [.9, 1.15, 6.1, .8], [2.6, 3.5, 4.3, .72]], palm: [.2, -2.2], f: (x, y, z, skip) => {
  let d = rod2(x, z, -.9, -2.6, 1, -2.6, 2.75); d = smin(d, rod2(x, z, -1.1, -.4, 1.2, -.4, 2.2), .8); d = smin(d, rod2(x, z, 0, -5.4, 0, -7.4, 1.9, 2.05), .9); let s = loaf(d, y, 1.55 + .75 * Math.exp(-((x - .2) ** 2 + (z + 2.4) ** 2) / 9), .78); s = Math.max(s, -7.1 - z);
  for (const F of GLOVE.fing) { if (F === skip) continue; const [a, b, e, r] = F; s = smin(s, rod3(x, y, z, [a, .9, .4], [b, r + .04, e - r], r * 1.02, r), .45); } s = smin(s, rod3(x, y, z, [-3, .9, -3.4], [-5.9, .86, -.7], .95, .74), .8); return s; } };
const nitrile = () => mat(NITRILE, { roughness: .38, vertexColors: true });
H.glove = skip => grp(mesh(once('glove' + skip, () => { const F = GLOVE.fing[skip]; return sculpt((x, y, z) => GLOVE.f(x, y, z, F), GLOVE.lo, GLOVE.hi, .16); }), nitrile()));   // skip = leave this finger out
/* a soft tube along z between two sponges: stands in for a vessel. xs = where, r = radius */
H.vessels = (L, c = CASING, r = .36, y = .65) => { const g = grp(), far = H.sponge(9, 4, 1.7), m = mat(c, { roughness: .3 }); far.position.set(L.reduce((a, b) => a + b[0], 0) / L.length, 0, -5.4); g.add(far); for (const [x0, x1, len = 7.6, soft] of L) { if (soft) continue; g.add(tubeOf([V(x0, .95, -3.6), V(x0 + (x1 - x0) * .2, y + .06, -2.4), V(x0 + (x1 - x0) * .5, y, -.6), V(x0 + (x1 - x0) * .5, y, .8), V(x1, y - .15, len - 3.6)], r, m, r, 50, 16)); const e = ball(r, m, [x1, y - .15, len - 3.6], g); e.scale.set(1, 1, .8); } return g; };

/* soft tube with a real wall, like bowel */
H.tube = (...a) => { const o = M.tube(...a); o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.set(CASING); } }); return o; };
/* tangerine with six pieces of peel. g.open(i, b): 0 = closed, 1 = folded out. g.tip(i, b, k) = a point on the piece, k = 0 at the base, 1 at the top */
const OR = 2.5, ON = 6, OTH = deg(152);
H.orange = () => {
  const g = grp(), nT = 22, nA = 8, LEN = OR * OTH, seg = LEN / nT, W = PI / ON * 1.02;
  const line = b => { const out = []; let a = deg(28) - deg(24) * Math.min(1, b), r = OR * Math.sin(OTH), y = OR + OR * Math.cos(OTH); for (let i = 0; i <= nT; i++) { out.push([r, y]); const a2 = a + seg / OR * (1 - b * 1.02); r += Math.cos((a + a2) / 2) * seg; y += Math.sin((a + a2) / 2) * seg; a = a2; } return out; };
  const fruit = mesh(once('fruit', () => sculpt((x, y, z) => { const r = Math.hypot(x, y - OR, z), t = Math.hypot(x, z) / Math.max(r, .01), a = Math.atan2(z, x), q = Math.sin(a * 5); return (r - (OR - .2) + .16 * Math.exp(-(q * q) / .02) * t) * .8; }, [-2.7, -.1, -2.7], [2.7, 5.2, 2.7], .13)), mat(0xf7a13a, { roughness: .35, vertexColors: true }), [0, 0, 0], g); fruit.castShadow = true;
  const pith = mat(0xfff1d6, { roughness: .9 }); for (let i = 0; i < 9; i++) { const a = i * .7, P = []; for (let j = 0; j <= 5; j++) { const t = .35 + j * .34, b = a + Math.sin(j * 1.7 + i) * .12; P.push(V(Math.sin(t) * Math.cos(b) * (OR - .15), OR + Math.cos(t) * (OR - .15), Math.sin(t) * Math.sin(b) * (OR - .15))); } g.add(tubeOf(P, .035, pith, .02, 24, 5)); }
  const outer = mat(0xf07f1d, { roughness: .5, map: speck('or', '#ffffff', [['#ffe9d2', 700, 3], ['#ffd9b0', 300, 2]]) }), inner = mat(0xfff0d2, { roughness: .95, side: 1 }), idx = []; for (let i = 0; i < nT; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + nA + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const P = Array.from({ length: ON }, (_, k) => { const G = new THREE.BufferGeometry(), pos = new Float32Array((nT + 1) * (nA + 1) * 3), uvs = []; for (let i = 0; i <= nT; i++) for (let j = 0; j <= nA; j++) uvs.push(j + k * 9, i); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); G.setIndex(idx); const a = mesh(G, outer, null, g), b = mesh(G, inner, null, g); b.castShadow = false; for (const o of [a, b]) o.frustumCulled = false; return { G, pos, b: -1 }; });
  const spot = (k, b, i, u, L = line(b)) => { const az = PI / 2 + k * 2 * PI / ON, rs = OR * Math.sin(OTH - i * seg / OR), a = u * W, c = 1 - Math.min(1, b), r = L[i][0] - rs * (1 - Math.cos(a * c)), l = rs * (Math.sin(a * c) + a * (1 - c)) ; return [Math.cos(az) * r - Math.sin(az) * l, Math.max(.03, L[i][1]), Math.sin(az) * r + Math.cos(az) * l]; };
  g.open = (k, b) => { const p = P[k]; if (Math.abs(p.b - b) < 1e-4) return; p.b = b; const L = line(b); let n = 0; for (let i = 0; i <= nT; i++) for (let j = 0; j <= nA; j++) { const q = spot(k, b, i, j / nA * 2 - 1, L); p.pos[n++] = q[0]; p.pos[n++] = q[1]; p.pos[n++] = q[2]; } p.G.attributes.position.needsUpdate = true; p.G.computeVertexNormals(); };
  g.tip = (k, b, t = .93, u = 0) => spot(k, b, Math.round(t * nT), u); for (let k = 0; k < ON; k++) g.open(k, 0); return g;
};

/* ---------- the box ----------
   A storage box turned upside down on its own lid. A window in the top for the phone, two holes for the hands. */
const TUB = { w: 28, d: 38, z: 8.5, y: 16.3, t: 1.3 };                                       // lid size, middle, height of the walls, how much it narrows
function tubParts() {
  const glass = [], pl = (o = {}) => { const m = mat(0xeaf4fb, { roughness: .18, transparent: true, opacity: .3, side: 2, ...o }); glass.push(m); return m; }, blue = mat(COL.port, { roughness: .4 }), tape = mat(0x2b7fd4, { roughness: .55 });
  const ringP = (w, d, y, r = 3) => rrect(w, d, r).getPoints(10).map(p => V(p.x, y, -p.y + TUB.z)), loft = (A, B, m) => { const P = [], I = [], n = A.length; for (let i = 0; i < n; i++) P.push(...A[i].toArray(), ...B[i].toArray()); for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; I.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const o = mesh(g, m); o.castShadow = false; return o; }, edge = (A, c = 0x8fb0c8) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(A), new THREE.LineBasicMaterial({ color: c }));
  const { w, d, y, t } = TUB, base = grp(); { const f = slab(rrect(w + 1.6, d + 1.6, 3.4), .9, blue, .2); f.position.set(0, -.92, TUB.z); f.castShadow = false; base.add(f); const p = slab(rrect(w - .8, d - .8, 2.8), .1, mat(0xdfe7ea, { roughness: .9 }), .02); p.position.set(0, -.1, TUB.z); p.castShadow = false; base.add(p); }
  const A = ringP(w, d, .1), B = ringP(w - 2 * t, d - 2 * t, y, 2.6), W2 = w - 2 * t, D2 = d - 2 * t, holes = [PORTS.L, PORTS.R, PORTS.C].map(p => [p.x, TUB.z - p.z]);
  const top = open => { const s = rrect(W2, D2, 2.6); if (open) { const q = new THREE.Path(rrect(7.4, 13, .5).getPoints(6).map(p => new THREE.Vector2(p.x, p.y + 6)).reverse()); s.holes.push(q); for (const [x, z] of holes) { const h = new THREE.Path(); h.absarc(x, z, 1.1, 0, PI * 2, true); s.holes.push(h); } } const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 14 }), o = mesh(g, pl()); o.rotation.x = -PI / 2; o.position.set(0, y, TUB.z); o.castShadow = false; return o; };
  const walls = grp(loft(A, B, pl()), edge(B), edge(ringP(W2, D2, y + .5, 2.6))); for (const s of [-1, 1]) { const c = slab(rrect(1.2, 5, .4), .5, blue, .1); c.rotation.z = -s * PI / 2; c.position.set(s * (w / 2 + .3), 1.6, TUB.z); c.castShadow = false; walls.add(c); }
  /* port: rubber from an old glove under a square of tape, with a small cross cut in it */
  const port = () => { const g = grp(), s = rrect(4.4, 4.4, .5), h = new THREE.Path(); h.absarc(0, 0, 1.05, 0, PI * 2, true); s.holes.push(h); const o = slab(s, .14, tape, .03); o.castShadow = false; g.add(o); const r = mesh(new THREE.RingGeometry(.3, 1.1, 32), mat(NITRILE, { roughness: .4, side: 2 }), [0, .05, 0], g); r.rotation.x = -PI / 2; r.castShadow = false; for (const a of [0, PI / 2]) { const b = box(1.7, .03, .06, flat(0x25304a), [0, .07, 0], g); b.rotation.y = a + PI / 4; b.castShadow = false; } return g; };
  const ports = ['L', 'R', 'C'].map(k => { const p = port(); p.position.set(PORTS[k].x, y + .5, PORTS[k].z); return p; }), side = port(); side.rotation.z = PI / 2 - .08; side.position.set(PORTS.S.x, PORTS.S.y, PORTS.S.z);
  /* ramp of folded cardboard that tilts the phone */
  const ramp = grp(), Yr = z => 19.7 - (z - 6.3) * .364 - .55; for (const x of [-3.2, 3.2]) { const s = new THREE.Shape([[-13, y + .5], [8.6, y + .5], [8.6, Yr(-8.6)], [-13, Yr(13)]].map(p => new THREE.Vector2(...p))), o = mesh(new THREE.ExtrudeGeometry(s, { depth: .35, bevelEnabled: false }), skin.card(), [x + .17, 0, 0], ramp); o.rotation.y = PI / 2; o.castShadow = false; }
  /* phone: the lens is at 0, looking along +z, the body lies up the ramp */
  const phone = grp(); { const b = slab(rrect(7.4, 15.4, 1), .8, mat(0x26303a, { roughness: .35 }), .14); b.rotation.x = PI / 2; const q = grp(b); q.rotation.x = 0; b.position.set(0, 6.2, -.75); phone.add(q); const s = mesh(new THREE.PlaneGeometry(6.6, 14.2), new THREE.MeshBasicMaterial({ map: once('screen', () => tex(256, 550, (g, w, h) => { g.fillStyle = '#e4ebef'; g.fillRect(0, 0, w, h); g.fillStyle = '#d0a06b'; g.fillRect(40, 150, 176, 220); [['#f0563d', 80, 210], ['#ffc72e', 120, 210], ['#2f6fd0', 80, 280], ['#7dbb42', 170, 300]].forEach(([c, x, y]) => { g.strokeStyle = c; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 13, 0, 7); g.stroke(); }); g.strokeStyle = '#8d979d'; g.lineWidth = 12; g.beginPath(); g.moveTo(10, 540); g.lineTo(118, 285); g.moveTo(246, 540); g.lineTo(142, 285); g.stroke(); })) }), [0, 6.2, -.78], phone); s.rotation.y = PI; s.castShadow = false; for (const [x, yy, r] of [[0, 0, .42], [1.1, .1, .3]]) { const l = cyl(r, .16, mat(0x0a1518, { roughness: .1 }), [x, yy, .1], phone, r, 24); l.rotation.x = PI / 2; } }
  phone.traverse(o => { o.castShadow = false; }); ramp.traverse(o => { o.castShadow = false; });
  return { base, walls, top, ports, side, ramp, phone, glass };
}
function makeBox() {
  const T = tubParts(), b = grp(T.base), lid = grp(T.walls, T.top(true), ...T.ports, T.side, T.ramp), legs = grp(), cam = grp(T.phone); b.add(lid, legs, cam);
  const place = k => { const p = SLOT[0].clone().lerp(SLOT[1], k); cam.position.copy(p); cam.lookAt(p.clone().addScaledVector(LOOK, 20)); }; place(.85); return { g: b, glass: T.glass, legs, lid, cam, place };
}
/* desk lamp */
H.lamp = () => { const g = grp(), m = mat(COL.coral, { roughness: .4 }); cyl(3.4, .7, m, [0, .35, 0], g, 3.2, 40); g.add(tubeOf([V(0, .6, 0), V(-1.6, 9, 0), V(-3.4, 17, 0)], .32, m, .32, 30, 12)); g.add(tubeOf([V(-3.4, 17, 0), V(1, 23, 0), V(4.6, 25.5, 0)], .32, m, .32, 30, 12)); const h = mesh(new THREE.CylinderGeometry(1.1, 3.4, 4.4, 36, 1, true), mat(COL.coral, { roughness: .4, side: 2 }), [6, 24.4, 0], g); h.rotation.z = .55; const l = ball(1.3, new THREE.MeshBasicMaterial({ color: 0xfff3c9 }), [6.5, 23.4, 0], g); l.castShadow = false; return g; };
H.books = (n = 2, w = 12, d = 9) => { const g = grp(); for (let i = 0; i < n; i++) { const b = slab(rrect(w - i * .8, d - i * .6, .2), 1.8, mat([COL.blue, COL.coral, COL.lime][i % 3], { roughness: .6 }), .08); b.position.y = i * 1.8; b.rotation.y = i * .12; g.add(b); } return g; };
