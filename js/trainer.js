/* LAPCRAFT: the box trainer of the lessons. It is the same box as on the home page (cover/render.py), drawn light enough to see the instruments through it:
   a white board, a front with TA LAPCRAFT on it, a sloping acrylic top with three blue ports, two leaning side walls with a port each,
   the camera on the top and a screen on a pole behind. In centimetres.
   The top lies exactly in the plane in which the camera slides (SLOT in engine.js) and its hand ports are PORTS, so the picture and the movements belong to this box. */
'use strict';
const FLOOR = 0xc9d3d8, BOX = { w: 15.6, front: 21.9, len: 29.5, a: Math.asin(-LOOK.z), th: .42 };              // half width, z of the front panel, length of the top, its slope, thickness of the sheet
BOX.y = z => PORTS.L.y + (PORTS.L.z - z) * Math.tan(BOX.a);                                   // height of the top above a point z
function makeBox() {
  const { w: W, front: F, len: LEN, a: A, th: TH } = BOX, HF = BOX.y(F), c = Math.cos(A), sn = Math.sin(A), glass = [];
  const acryl = (k, o = {}) => { const m = mat(0xf6fafc, { roughness: .16, transparent: true, side: 2, depthWrite: false, ...o }); m.userData.k = k; glass.push(m); return m; };
  const glow = k => ({ emissive: 0xffffff, emissiveIntensity: k }), topM = acryl(1.9, glow(.1)), frontM = acryl(3.4, glow(.42)), blue = mat(0x1f7ce0, { roughness: .34 }), deep = mat(0x0b4aa0, { roughness: .5 }), blk = mat(0x15191c, { roughness: .4 }), shell = mat(0xf1f3f4, { roughness: .35, ...glow(.3) }), line = new THREE.LineBasicMaterial({ color: 0x7f9db6 });
  const off = o => { o.traverse(m => { m.castShadow = false; }); return o; };
  /* a sheet cut from an outline: x and y in the sheet, z = through it, 0 to th. rim: a fine line round it, so that clear sheets keep their shape */
  const sheet = (s, th, m, g, rim = 1) => { const o = mesh(new THREE.ExtrudeGeometry(s, { depth: th, bevelEnabled: false, curveSegments: 24 }), m, null, g); o.castShadow = false; if (rim) for (const z of [0, th]) g.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(s.getPoints(12).map(p => V(p.x, p.y, z))), line)); return o; };
  const hole = (s, x, y, r) => { const h = new THREE.Path(); h.absarc(x, y, r, 0, PI * 2, true); s.holes.push(h); };
  const poly = (P, r) => { const s = new THREE.Shape(), n = P.length; P.forEach((p, i) => { const a = P[(i + n - 1) % n], b = P[(i + 1) % n], to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]; }, u = to(a), v = to(b); i ? s.lineTo(...u) : s.moveTo(...u); s.quadraticCurveTo(p[0], p[1], v[0], v[1]); }); s.closePath(); return s; };
  /* soft blue port, turned on a lathe. Own frame: z = out of the sheet */
  const ringG = once('portRing', () => new THREE.LatheGeometry([[1.12, -.6], [1.4, -.6], [1.4, 0], [2.24, 0], [2.18, .16], [1.95, .32], [1.5, .4], [1.24, .32], [1.16, .1], [1.12, -.6]].map(p => new THREE.Vector2(...p)), 48).rotateX(PI / 2)), sealG = once('portSeal', () => new THREE.LatheGeometry([[.42, -.5], [.95, -.36], [1.14, -.1]].map(p => new THREE.Vector2(...p)), 40).rotateX(PI / 2));
  const port = (x, y, z, g, m = blue, m2 = sealM) => { const p = grp(new THREE.Mesh(ringG, m), new THREE.Mesh(sealG, m2)); p.position.set(x, y, z); g.add(p); return p; }, sealM = mat(0x1765bd, { roughness: .42, side: 2 });
  const screw = (x, y, z, g) => { const o = cyl(.2, .1, steel, [x, y, z], g, .17, 14); o.rotation.x = PI / 2; };

  /* ---- what stays in the picture of the camera: the floor and the board under it */
  const base = grp(), flat2 = (s, th, m, y) => { const g = grp(); g.rotation.x = -PI / 2; g.position.set(0, y - th, F); sheet(s, th, m, g, 0).receiveShadow = true; base.add(g); };      // here y of the outline = away from you
  const floor = new THREE.Shape(rrect(2 * W + 2.2, 45, 1.6).getPoints(10).map(p => p.clone().add(new THREE.Vector2(0, 20.5)))); flat2(floor, .5, mat(FLOOR, { roughness: .9 }), 0);
  const REST4 = [[-20.6, -1.4], [-21.6, -8], [20.6, -1.4], [21.6, -8]], bd = poly([[-25.5, -14], [25.5, -14], [18.5, 52], [-18.5, 52]], 7); for (const [x, y] of REST4) hole(bd, x, y, 1.45); flat2(bd, 3, mat(0xe9eef1, { roughness: .42 }), -.5);
  for (const [x, y] of REST4) { const p = port(0, 0, 0, base); p.rotation.x = -PI / 2; p.position.set(x, -.5, F - y); cyl(1.2, .1, deep, [x, -1.6, F - y], base); }
  off(base);

  /* ---- the sheets */
  const veil = {}, desk = grp(), lid = grp(), front = grp(); front.position.set(0, 0, F); lid.add(front);
  { const s = new THREE.Shape(rrect(2 * W, HF - .75, .25).getPoints(4).map(p => p.clone().add(new THREE.Vector2(0, (HF + .15) / 2)))); sheet(s, TH, frontM, front); veil.front = [frontM]; }
  /* the name, cut as single strokes like on the cover */
  { const arc = (x, y, rx, ry, a, b, n = 20) => Array.from({ length: n + 1 }, (_, i) => { const q = deg(a + (b - a) * i / n); return [x + rx * Math.cos(q), y + ry * Math.sin(q)]; }), h = 4.4, bow = e => [[0, h], ...arc(.95, h - 1.15, 1.15, 1.15, 90, -90), e];
    const G = { L: [2, [[0, h], [0, 0], [2, 0]]], A: [2.9, [[0, 0], [1.45, h], [2.9, 0]], [[1.2, 1.25], [1.7, 1.25]]], P: [2.1, [[0, 0], [0, h]], bow([.8, h - 2.3])], C: [2.7, arc(1.55, h / 2, 1.55, h / 2, 52, 308, 40)], R: [2.2, [[0, 0], [0, h]], bow([.85, h - 2.3]), [[.85, h - 2.3], [2.15, 0]]], F: [1.9, [[0, 0], [0, h], [1.9, h]], [[0, h - 2.1], [1.5, h - 2.1]]], T: [2.3, [[0, h], [2.3, h]], [[1.15, h], [1.15, 0]]] };
    const map = once('boxName', () => tex(2048, 512, (g, w, H) => { const k = w / 31.2, S = []; let x = 0; for (const ch of 'TA LAPCRAFT') { if (ch === ' ') { x += 1.5; continue; } const [wd, ...st] = G[ch]; for (const q of st) S.push(q.map(([a, b]) => [x + a, b])); x += wd + .92; } x -= .92;
      const e = .835; g.fillStyle = 'rgba(70,140,235,.22)'; g.beginPath(); g.roundRect(w / 2 - (x * e / 2 + .8) * k, H / 2 - 2.7 * k, (x * e + 1.6) * k, 5.4 * k, .4 * k); g.fill(); g.lineCap = g.lineJoin = 'round';
      for (const [c2, lw, d] of [['rgba(20,50,90,.28)', .62, .1], ['#1b6fe0', .6, 0]]) { g.strokeStyle = c2; g.lineWidth = lw * k; for (const q of S) { g.beginPath(); q.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](w / 2 + (a - x / 2) * e * k + d * k, H / 2 - (b - h / 2) * e * k + d * k)); g.stroke(); } } }));
    const n = mesh(new THREE.PlaneGeometry(31.2, 7.8), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), [0, HF * .52, TH + .02], front); n.renderOrder = 3; veil.name = n.material; }
  const top = grp(); top.rotation.x = A - PI / 2; top.position.set(0, HF, F); lid.add(top);                     // own frame: x right, y up the slope, z out
  const up = z => (F - z) / c, CV = [up(SLOT[1].z), up(SLOT[0].z)], tops = { L: [PORTS.L.x, up(PORTS.L.z)], R: [PORTS.R.x, up(PORTS.R.z)], C: [0, up(PORTS.C.z)] };
  { const s = new THREE.Shape(rrect(2 * W, LEN, .9).getPoints(8).map(p => p.clone().add(new THREE.Vector2(0, LEN / 2 - .1)))); for (const k in tops) hole(s, ...tops[k], 1.4); const q = new THREE.Path(); q.absarc(0, CV[1], 1.1, 0, PI, false); q.absarc(0, CV[0], 1.1, PI, PI * 2, false); s.holes.push(q); const g = grp(); g.position.z = -TH / 2; top.add(g); sheet(s, TH, topM, g); }
  const P = {}; for (const k in tops) P[k] = port(...tops[k], TH / 2, top);
  /* leaning side walls: from the top down and back to the floor */
  { const yz = v => [v * c, HF + v * sn - .25], s0 = poly([yz(12.2), [22.8, 0], [33.6, 0], yz(23)], .3), sp = [-PORTS.S.z + F, PORTS.S.y]; hole(s0, ...sp, 1.4);
    for (const s of [-1, 1]) { const g = grp(), sideM = acryl(2.3, glow(.42)), pm = [blue.clone(), sealM.clone()]; veil[s] = [sideM, ...pm]; for (const m of pm) { m.transparent = true; m.side = 2; } g.rotation.y = PI / 2; g.position.set(s * (W - 1) - TH / 2, 0, F); sheet(s0, TH, sideM, g); lid.add(g); const p = port(s * (W - 1 + TH / 2), PORTS.S.y, PORTS.S.z, lid, ...pm); p.rotation.y = s * PI / 2; } }
  /* hinges and screws */
  for (const s of [-1, 1]) { const g = grp(); g.position.set(s * 10.6, HF, F + .12); const r = cyl(.36, 3.4, blue, [0, 0, 0], g); r.rotation.z = PI / 2; box(3.4, 1.3, .2, blue, [0, -.7, TH], g); lid.add(g);
    for (const i of [-.9, .9]) { screw(s * 10.6 + i, HF - 1.05, TH + .14, front); screw(s * 10.6 + i, 1.5, TH + .05, front); screw(s * 10.6 + i, 1.4, TH / 2 + .04, top); screw(s * (W - 1.2), 17.6 + i, TH / 2 + .04, top); } }

  /* ---- the camera: a case on the top, and under it a straight 0 degree lens tube square to the top. The case slides up and down the slot, the tube goes in and out. The angle never changes */
  const cam = grp(), head = grp(), tube = grp(); cam.rotation.x = A - PI / 2; cam.add(head, tube);
  { const block = (w, d, h, r, m, z) => { const o = slab(rrect(w, d, r), h, m, Math.min(.18, h / 3)); o.rotation.x = PI / 2; o.position.z = z; head.add(o); return o; }, z0 = TH / 2, red = mat(0xd8202a, { roughness: .35 }); block(5.7, 5.7, .35, .5, shell, z0); block(5.1, 5.1, 4.8, .5, shell, z0); block(5.35, 5.35, 1.7, .7, blk, z0 + 4.6); block(4.3, 4.3, .12, .4, shell, z0 + 6.2);
    const btn = (r, x, y, m) => { const o = cyl(r, .24, m, [x, y, z0 + 6.38], head); o.rotation.x = PI / 2; }; for (const [x, y] of [[.95, -1.05], [.95, .05], [.95, -1.85], [.15, -1.05], [1.75, -1.05]]) btn(.27, x, y, red); btn(.11, -1.6, -1.6, new THREE.MeshBasicMaterial({ color: 0x35ff6a }));
    block(2.3, 1.2, 2.6, .25, blk, z0 + 6.25).position.set(.5, 1.45, z0 + 6.25); btn(.5, -1.4, 1.2, blk); const j = cyl(.45, 1.9, blk, [-1.4, 1.2, z0 + 7.2], head); j.rotation.x = PI / 2;
    const t = mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshBasicMaterial({ transparent: true, map: once('camName', () => tex(512, 128, g => { g.fillStyle = '#3a4248'; g.font = '600 66px Figtree, Arial, sans-serif'; g.textAlign = 'center'; g.fillText('HD CAMERA', 256, 88); })) }), [0, -2.57, z0 + 2.5], head); t.rotation.x = PI / 2;
    const led = mesh(new THREE.RingGeometry(1.75, 2.5, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, side: 2 }), [0, 0, -z0 - .03], head); led.receiveShadow = false; }
  const barrel = cyl(.75, 1, mat(0xcfd6da, { roughness: .28, metalness: .7 }), [0, 0, 0], tube, .75, 28), nose = grp(cyl(.8, .8, blk, [0, .4, 0], null, .8, 28), cyl(.55, .04, mat(0x0a1518, { roughness: .08, metalness: .3 }), [0, 0, 0], null, .55, 28)); barrel.rotation.x = nose.rotation.x = PI / 2; tube.add(nose);
  off(cam); cam.traverse(o => { o.frustumCulled = false; });

  /* ---- the screen on its pole, behind and to the left */
  const X = -10, Z = F - 45.5, MY = 47, scr = grp(); lid.add(desk); { const q = slab(rrect(38.6, 22.7, .5), 1.3, mat(0x0b0d0f, { roughness: .3 }), .2); q.rotation.x = PI / 2; q.position.z = -1.32; scr.add(q); box(14, 10, 1.4, blk, [0, 0, -2], scr);
    mesh(new THREE.PlaneGeometry(37.5, 21.6), new THREE.MeshBasicMaterial({ map: once('screen', () => tex(750, 432, (g, w, h) => {
      g.fillStyle = '#c9ced1'; g.fillRect(0, 0, w, h); g.lineCap = g.lineJoin = 'round'; const path = (P, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.stroke(); };
      const pg = g.createLinearGradient(0, 60, 0, h); pg.addColorStop(0, '#e9a59d'); pg.addColorStop(1, '#f0b7b0'); g.fillStyle = pg; g.beginPath(); g.moveTo(130, 62); g.lineTo(610, 62); g.lineTo(670, h); g.lineTo(60, h); g.fill();
      path([[362, 170], [358, 300]], '#c9271f', 13); path([[334, 268], [396, 268]], '#5b2bb0', 5); path([[334, 292], [396, 292]], '#5b2bb0', 5); g.strokeStyle = '#cfd6da'; g.lineWidth = 5; g.beginPath(); g.arc(420, 205, 42, .1, 2.9); g.stroke();
      g.strokeStyle = '#5b2bb0'; g.lineWidth = 4; g.beginPath(); g.moveTo(462, 208); g.bezierCurveTo(560, 200, 540, 330, 300, 400); g.stroke();
      for (const [a, b, d] of [[[190, 440], [312, 250], [330, 205]], [[590, 440], [482, 250], [462, 208]]]) { path([a, b], '#15181b', 21); path([b, d], '#b7c0c5', 9); } })) }), [0, 0, .02], scr);
    scr.position.set(X, MY, F - 42.5); scr.rotation.x = -.105; desk.add(scr); cyl(1.25, 40, blk, [X, 19.5, Z], desk, 1.25, 28); cyl(4.6, .6, blk, [X, -.2, Z], desk, 4.4, 40); const k = V(X, 39, Z), e = V(X, MY - .5, F - 45), n = cyl(1.1, k.distanceTo(e), blk, k.clone().lerp(e, .5).toArray(), desk); n.quaternion.setFromUnitVectors(V(0, 1, 0), e.clone().sub(k).normalize()); }
  const cable = new Tube(blk, .36, 60, 8), power = new Tube(blk, .22, 60, 8); for (const q of [cable, power]) desk.add(q.mesh);

  /* put the lens at p. dp = how far the tube is pushed in from its normal place; the case stays on the top */
  const set = (p, dp = 0) => { cam.position.copy(p); head.position.z = dp; barrel.scale.y = dp + 1; barrel.position.z = (dp - 1) / 2; nose.position.z = -1.2; cam.updateMatrixWorld(true); const at = (x, y, z) => V(x, y, z + dp).applyMatrix4(cam.matrix);
    cable.draw(spline([at(.5, 1.45, 8.6), at(.5, 1.45, 11.5), at(.6, 4, 15), V(X * .55, 33, Z + 9), V(X + 1.7, 26, Z + 2), V(X + 1.7, 14, Z + 1.4), V(X + 5, 2, Z + .6), V(X + 6.6, -.4, Z - 1)], 60)); power.draw(spline([at(-1.4, 1.2, 8), at(-1.4, 1.2, 10), at(-1.8, 3, 12.5), V(X * .6, 29, Z + 9), V(X - 1.6, 23, Z + 2), V(X - 1.7, 12, Z + 1.4), V(X - 4.6, 2, Z + .6), V(X - 6.4, -.4, Z - 1)], 60)); };
  const place = k => set(SLOT[0].clone().lerp(SLOT[1], k)), see = v => { veil.see = v; for (const m of glass) { m.opacity = Math.min(1, v * m.userData.k); m.depthWrite = v >= 1; } };
  /* a sheet that stands between the eye and the work goes faint, so that it never hides the hands. eye: camera, at: the point it looks at */
  const clear = (eye, at) => { const cut = (ax, v) => { const k = (v - at[ax]) / (eye[ax] - at[ax]); return k > 0 && k < 1 ? at.clone().lerp(eye, k) : null; };
    const f = cut('z', F), hid = f && f.y < HF + 1 && Math.abs(f.x) < W + 3; veil.front[0].opacity = Math.min(1, veil.see * frontM.userData.k) * (hid ? .25 : 1); veil.name.opacity = hid ? .25 : 1;
    for (const s of [-1, 1]) { const q = cut('x', s * (W - 1)), h = q && q.y < BOX.y(q.z) + 4 && q.z > -20 && q.z < 18, [m, ...pm] = veil[s]; m.opacity = Math.min(1, veil.see * m.userData.k) * (h ? .12 : 1); for (const x of pm) { x.opacity = h ? .1 : 1; x.depthWrite = !h; } } };
  /* one-port lesson: both instruments need a middle port that is wide enough for two */
  const wide = on => { P.C.scale.set(on ? 1.75 : 1, on ? 1.75 : 1, 1); P.C.children[1].visible = !on; };
  off(lid); const legs = grp(), b = grp(base, lid, legs, cam); place(.85); see(.2); return { g: b, base, desk, glass, see, clear, wide, legs, lid, cam, place, set };
}
