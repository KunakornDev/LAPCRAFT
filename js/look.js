/* LAPCRAFT: a 3D picture of the things for each lesson, which you can turn. Shown when "What can I practise with?" is opened.
   SETUP[lesson id] builds the shop-kit version, HOME[lesson id] (homeset.js) the household version:
   { g: group, tags: [[text, [x, y, z]], ...], th, ph } */
'use strict';
const SETUP = {};
{
const at = (g, m, x = 0, y = 0, z = 0, ry = 0, k = 1) => { m.position.set(x, y, z); m.rotation.y = ry; m.scale.multiplyScalar(k); g.add(m); return m; };
const silk = mat(SILK, { roughness: .6 }), thread = (g, P, r = .05) => { const o = tubeOf(P.map(p => V(...p)), r, silk, r, 90, 7); g.add(o); return o; };
let seed = 3; const rnd = () => ((seed = seed * 16807 % 2147483647) / 2147483647);
/* curved needle lying on its side, with a loose thread behind it. y = height of the surface */
const suture = (g, x, y, z, ry = 0, n = 1) => { const s = new THREE.Group(), P = []; if (n) { for (let i = 0; i <= 24; i++) { const a = PI * i / 24; P.push(V(NR * Math.cos(a), 0, -NR * Math.sin(a))); } s.add(tubeOf(P, .035, mat(0xe3e9ee, { roughness: .2, metalness: .7 }), .07, 40, 8)); } thread(s, [[-NR, 0, 0], [-1, 0, .9], [.4, 0, 1.6], [2, .02, .9], [2.6, .03, 2.1], [1, .02, 2.7], [-.8, .02, 2.4], [-2, 0, 3.1]]); at(g, s, x, y + .07, z, ry); };
const tie = (g, x, z, ry = 0) => { const s = new THREE.Group(); thread(s, [[-3, .06, .3], [-1.4, .06, -.4], [.3, .06, .3], [1.8, .06, -.2], [3.2, .06, .4]]); at(g, s, x, 0, z, ry); };
const band = (g, c, x, y, z, k = 1) => { const n = 9, a0 = rnd() * 6, P = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * PI * 2, r = k * (.75 + rnd() * .45); return V(x + Math.cos(a) * r, y + rnd() * .3, z + Math.sin(a) * r * .75); }), t = new Tube(mat(c, { roughness: .45 }), .075, 90, 8); t.draw(new THREE.CatmullRomCurve3(P, true).getPoints(90)); g.add(t.mesh); };
/* fuzzy wire: a green core with thousands of short hairs */
const fuzzy = (g, P) => { const c = new THREE.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), n = 5200, A = new Float32Array(n * 6), C = new Float32Array(n * 6), q = new THREE.Color(); g.add(tubeOf(c.getPoints(40), .15, mat(0x2f9f45, { roughness: 1 }), .15, 120, 8)); for (let i = 0; i < n; i++) { const p = c.getPointAt((i + rnd()) / n), d = V(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(.27 + rnd() * .07); A.set([p.x + d.x * .3, p.y + d.y * .3, p.z + d.z * .3, p.x + d.x, p.y + d.y, p.z + d.z], i * 6); q.set(0x3fbf55).multiplyScalar(.55 + rnd() * .6); C.set([q.r * .7, q.g * .7, q.b * .7, q.r, q.g, q.b], i * 6); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(A, 3)); G.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.add(new THREE.LineSegments(G, new THREE.LineBasicMaterial({ vertexColors: true }))); };
const balls = (g, L) => L.forEach(([i, l, c]) => at(g, M.ball(c), POSTS[i][0], ballY(l), POSTS[i][1]));
const BC7 = [COL.pink, 0x8a5bd0, COL.coral, 0xf28a2e, COL.yellow, COL.lime, COL.blue];
const loose = (g, z) => RC.forEach((c, i) => { const b = M.bead(c); if (i % 3 === 1) { b.rotation.z = PI / 2; at(g, b, -3.6 + i * 1.45, .33, z + (i % 2) * .8, .5 + i); } else at(g, b, -3.6 + i * 1.45, 0, z + (i % 2) * .8); });
const pearls = (g, x, y, z, n, r) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = r * Math.sqrt((i + .4) / n), b = M.pearl(RC[i % 6]); at(g, b, x + Math.cos(a) * q, y + .3, z + Math.sin(a) * q); b.rotation.set(rnd() * 3, 0, rnd() * 3); } };
/* the closed box, or a see-through one with something inside and instruments in the ports */
const theBox = (g, see = 1) => { const B = makeBox(); for (const m of B.glass) { m.opacity = see; m.depthWrite = see === 1; } g.add(B.g); return B; };
const tools = (g, L, R, ports) => { const keep = [PORT.L.clone(), PORT.R.clone()]; usePorts(ports); for (const [h, t] of [['L', L], ['R', R]]) if (t) { const T = new Tool(h); T.set(V(...t[1]), .5, 0, t[0]); T.g.traverse(m => { m.castShadow = false; }); g.add(T.g); } PORT.L.copy(keep[0]); PORT.R.copy(keep[1]); };
const pt = (h, dy = 1.4) => { const p = PORTS[h]; return [p.x, p.y + dy, p.z]; };
const scene = (f, th = .5, ph = .95) => () => { seed = 3; const g = new THREE.Group(), tags = f(g) || []; return { g, tags, th, ph }; };

SETUP['0-3'] = scene(g => { at(g, M.posts()); balls(g, BC7.map((c, i) => [i, POSTS[i][2], c])); return [['One ball on each post', [.1, 3.2, -4.7]]]; });
const pegBeads = g => [[2, 2], [10, 3], [6, 6], [2, 10], [10, 9], [6, 1]].forEach(([i, j], n) => { const [x, z] = peg(i, j); at(g, M.bead(RC[n], .42, .7), x, .32, z); });
SETUP['1-1'] = scene(g => { at(g, M.pegs()); pegBeads(g); return [['Six beads, far apart', [0, 1.6, -3.6]]]; });
SETUP.cup = scene(g => { at(g, M.posts()); for (let i = 0; i < 10; i++) at(g, M.pearl(RC[i % 6]), -3.6 + (i % 3) * 1.2 + (i % 2) * .15, .8, 2.7 + Math.floor(i / 3) * 1.1).rotation.set(i, 0, i * 2); return [['Ten small beads', [-2.8, 1.3, 3]], ['Dish', [2.4, 1.4, 1.2]]]; }, .4);
SETUP['1-2'] = SETUP['1-3'] = scene(g => { at(g, M.pegs(), 0, 0, -1.5); loose(g, 5); return [['Peg board', [0, 1, -5.5]], ['Six tube beads', [0, .9, 5]]]; }, .4);
SETUP.ring = scene(g => { at(g, M.rings()); fuzzy(g, [[-3.7, .8, 5.6], [-3.9, .5, 8], [-3.2, .3, 10], [-1.4, .3, 10.6], [-.6, .3, 9], [.6, .3, 8.6], [1.4, .3, 10.2], [3, .3, 10.8], [4.4, .3, 9.4]]); return [['Ten rings', [0, 3.6, -4.9]], ['Fuzzy wire', [3, .8, 10.4]]]; }, .45);
SETUP.band = scene(g => { at(g, M.posts()); RC.forEach((c, i) => band(g, c, DISH[0] + ((i % 3) - 1) * .7, .35 + i * .13, DISH[1] + (Math.floor(i / 3) - .5) * .9, .95)); return [['Six rubber bands', [2, 1.8, 2.4]], ['Empty posts', [-1.6, 3.2, -4.7]]]; }, .4);
SETUP['2-1'] = scene(g => { at(g, M.posts(false)); balls(g, [0, 1, 2].flatMap((i, n) => [[i, 0, [COL.yellow, COL.coral, COL.lime][n]], [i, 1, [0xf28a2e, 0x8a5bd0, COL.pink][n]]])); return [['Six foam balls', [-3.6, 4, -4.6]], ['Four empty posts', [1.9, 2.6, -4.7]]]; }, .4);
SETUP['2-2'] = scene(g => {
  const Y = 6, c = M.cloth(), p = c.children[0].geometry.attributes.position, T = [[0, 0]]; let y = 0, z = 0; for (let i = 1; i <= 100; i++) { const a = deg(66) * S01(i / 28) * (1 - S01((i - 48) / 26)); y -= Math.sin(a) * .1; z += Math.cos(a) * .1; T.push([z, y]); }
  for (let i = 0; i < p.count; i++) { const k = clamp((5 - p.getY(i)) * 10, 0, 100), a = Math.floor(Math.min(k, 99)), u = k - a, q = [0, 1].map(j => T[a][j] + (T[a + 1][j] - T[a][j]) * u); p.setXYZ(i, p.getX(i), -q[0], q[1] - T[100][1] + p.getZ(i) * .6 + .08); } c.children[0].geometry.computeVertexNormals(); const top = -T[100][1] + .08;
  at(g, c); at(g, M.clip(), 0, top + .12, .1); at(g, M.bar(top - .1), 0, 0, -2.3); return [['White clip', [0, top + 2.4, -4.6]], ['Gauze, ring facing up', [2.6, .2, 9.2]]];
}, .55, 1);
/* dot pad, one variation per lesson */
const dots = (tag, f, th = .3) => scene(g => { at(g, M.dots()); const t = f ? f(g) : null; return [...(tag ? [[tag === 'b' ? 'Red double row' : 'Blue double row', [DOTS[tag].x, 1.5, DOTS[tag].z - .3]]] : []), ...(t || [])]; }, th, .66);
const needleTag = (x, z) => ['Needle and suture', [x, 1.7, z]], sew1 = g => { suture(g, -2.2, 1.4, -3.4); return [needleTag(-2.2, -4)]; };
SETUP.load = dots(null, g => { suture(g, .4, 1.4, -1); return [needleTag(.4, -1.8)]; }); SETUP.dots = SETUP.weak = dots('a', sew1); SETUP.row = dots('a', g => { suture(g, -2.4, 1.4, -4.6); suture(g, -2.4, 1.4, -.6, .3); return [needleTag(-2.4, -5.2)]; }); SETUP.run = dots('b', g => { suture(g, 3, 1.4, 5.5, .5); return [needleTag(3, 4.6)]; });
SETUP.tie = SETUP.talk = dots(null, g => { const [x, z] = dotMid('a', 3), h = DOTS.a.half; thread(g, [[x + h, 1.36, z], [x + h + .3, 1.5, z + .1], [x + 1.4, 1.47, z + .9], [x + 2.3, 1.47, z + .7]]); thread(g, [[x - h, 1.36, z], [x - h - .4, 1.55, z], [x - 2, 1.47, z - .8], [x - 3.6, 1.47, z + .4], [x - 4.6, 1.47, z - .7], [x - 6.03, 1.49, z - .4]]); const P = []; for (let i = 0; i <= 24; i++) { const a = PI * i / 24; P.push(V(x - 6.86 + NR * Math.cos(a), 1.49, z - .4 + NR * Math.sin(a))); } g.add(tubeOf(P.reverse(), .035, mat(0xe3e9ee, { roughness: .2, metalness: .7 }), .07, 40, 8)); return [['Short tail, 2 to 3 cm', [x + 1.2, 1.7, z]], ['Long end with the needle', [x - 4.4, 1.7, z - 1]]]; });
const slit = (g, x, y, z, len, w) => { const q = new THREE.Shape(); q.moveTo(0, -len / 2); q.quadraticCurveTo(w, 0, 0, len / 2); q.quadraticCurveTo(-w, 0, 0, -len / 2); const o = mesh(new THREE.ShapeGeometry(q, 20), new THREE.MeshBasicMaterial({ color: 0x8c2320, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), [x, y + .015, z], g); o.rotation.x = -PI / 2; o.castShadow = o.receiveShadow = false; };
SETUP['2-5'] = dots(null, g => { const [x, z] = dotMid('a', 2); slit(g, x, 1.4, z + DR / 2, 1.9, .32); suture(g, -2.2, 1.4, -1.6); return [['2 cm slit', [x, 1.5, z - .6]], needleTag(-2.2, -2.2)]; });
/* wound pad: the wound of the day is named */
const pad = (text, c, y, n) => scene(g => { at(g, M.pad()); suture(g, .6, 1, 3.4, .2); if (n) suture(g, 5, 1, 3, -.3); return [[text, [c[0], y, c[1]]]]; }, .35, .72);
{ const T = arch.at(PI / 2); SETUP.curve = pad('Curved lip', [T[0], T[1] - .3], 1.5); } SETUP.star = pad('Star button', [PAD.star.c[0], PAD.star.c[1] - 1], 1.7, 1); SETUP.purse = pad('Small circle', [PAD.purse.c[0], PAD.purse.c[1] - .8], 1.9);
SETUP.stom = scene(g => { at(g, M.stomach(), 0, 0, -3, -PI / 2); tie(g, -1, 8, .1); tie(g, 1.5, 9.4, -.1); return [['Four vessels', [0, .2, 6.6]], ['Two ties, no needle', [.8, .2, 12]]]; }, .3, .8);
SETUP.hole = scene(g => { at(g, M.stomach()); const [x, z] = ORG.stomach.hole; slit(g, x, topOf(ORG.stomach.f, x, z), z, 2.2, .36); suture(g, 2.6, 0, 6.2, .3); suture(g, -2.4, 0, 6.6, -.2); return [['2 cm slit', [x, 1.9, z - 1]], ['Two sutures', [.4, .2, 7]]]; }, .2, .75);
SETUP.liver = scene(g => { at(g, M.liver()); for (let i = 0; i < 8; i++) tie(g, -4 + (i % 2) * 7.4, 7.6 + Math.floor(i / 2) * 1, .06 * (i % 3 - 1)); return [['Four branches', [.8, .2, 6.6]], ['Eight ties', [-.3, .2, 12.6]]]; }, .2, .8);
SETUP.uterus = scene(g => { at(g, M.uterus()); for (let i = 0; i < 4; i++) tie(g, -3.6 + (i % 2) * 7.2, 6.4 + Math.floor(i / 2) * 1.1, .07 * (i - 1)); return [['Left tube', [-5, 1, -4]], ['Right tube', [5, 1, -4]], ['Four ties', [0, .2, 9.6]]]; }, 0, .78);
/* bowel: the state it is in when the lesson starts */
const halves = (g, gap) => { const p = at(g, new THREE.Group(), 0, 0, 0); for (const d of [-1, 1]) { const t = M.tube(6.4); t.position.set(d * (gap + 3.2), BY, 0); p.add(t); at(p, M.clamp(), d * (gap + 8), BY, 0, d * PI / 2, .8); } return p; };
const stay = g => { for (const z of [-1, 1]) { thread(g, [[.3, BY, z * 1.52], [0, BY + .1, z * 1.66], [-.3, BY, z * 1.52]]); ball(.13, silk, [0, BY + .1, z * 1.7], g); thread(g, [[0, BY + .1, z * 1.7], [.3, 1.4, z * 2.8], [.2, 1.6, z * 4.1], [0, 2.1, z * 4.4], [-.3, 1.2, z * 4.8]]); } };
SETUP.mount = scene(g => { at(g, M.bowelPlate()); halves(g, 1.1); suture(g, -5, 0, 9, .2); suture(g, 3, 0, 9, -.2); return [['Two open ends', [0, 4, 0]], ['Spring clamp', [-9.6, 3.4, 0]], ['Ring board', [3.4, 1, 5.2]]]; }, .35, .92);
SETUP.enter = scene(g => { at(g, M.bowelPlate()); const p = at(g, new THREE.Group(), 0, 0, 0, PI / 2), t = M.tube(14); t.position.y = BY; p.add(t); for (const d of [-1, 1]) at(p, M.clamp(), d * 8.7, BY, 0, d * PI / 2, .8); slit(g, 0, BY + BRD, 0, 2.2, .36); suture(g, 7.6, 0, 1); return [['2 cm slit', [0, BY + BRD + .3, -1]], ['Clamp', [0, 3.2, -9.4]], needleTag(7.8, .4)]; }, .5, .9);
SETUP.back = scene(g => { at(g, M.bowelPlate()); stay(halves(g, .06)); suture(g, 5.2, 0, 8.6); return [['Two stay stitches', [0, BY + 1.7, -1.2]], needleTag(5.2, 8)]; }, .35, .85);
SETUP.front = SETUP.back;
SETUP.full = scene(g => { at(g, M.bowelPlate()); halves(g, .5); for (let i = 0; i < 3; i++) suture(g, -7 + i * 5.4, 0, 9.6, .15 * (i - 1)); const s = at(g, new THREE.Group(), 11.5, .75, 9, .35), gl = mat(0xe6f2f8, { transparent: true, opacity: .4, roughness: .08, depthWrite: false }), w = mat(0x3f97dc, { transparent: true, opacity: .8, roughness: .1 }), rod = (r, h, m, z, r2) => { const c = cyl(r, h, m, [0, 0, z], s, r2, 28); c.rotation.x = -PI / 2; return c; }; rod(.7, 6, gl, 0); rod(.6, 3.6, w, -1.1); rod(.6, .4, dark, .9); rod(.3, 4, board, 3); rod(.75, .16, board, 5); rod(1.05, .14, gl, 3); rod(.22, .9, gl, -3.4, .14); return [['Fresh square ends', [0, 4, 0]], ['Coloured water', [11.6, 1.8, 8.4]], ['Three sutures', [-1.6, .5, 9]]]; }, .3, .92);

/* builders shared with homeset.js */
const bits = { at, thread, suture, tie, band, scene, theBox, tools, pt, slit };

/* ---------- viewer ---------- draws only when something changed, so it costs nothing while you read */
const Look = window.Look = {
  bits,
  init() {
    if (this.r) return true; try { this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return false; }
    const r = this.r, s = this.s = new THREE.Scene(); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0, 0); r.domElement.className = 'gl';
    s.environment = makeEnv(r); s.add(new THREE.HemisphereLight(0xffffff, 0x8a9a9c, .55)); const u = this.sun = new THREE.DirectionalLight(0xfff4e2, 2); u.castShadow = true; u.shadow.mapSize.set(2048, 2048); u.shadow.bias = -.0005; u.shadow.normalBias = .03; u.shadow.radius = 4; s.add(u, u.target);
    const f = this.floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: .22 })); f.rotation.x = -PI / 2; f.position.y = -.02; f.receiveShadow = true; s.add(f); this.cam = new THREE.PerspectiveCamera(24, 1, 1, 900); this.ro = new ResizeObserver(() => { this.size(); this.draw(); }); this.bind(); return true;
  },
  stop() { cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect(); if (this.k) { this.s.remove(this.k.g); this.k.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); this.k = null; } this.host = null; },
  mount(el, id, o = {}) {
    const make = (o.set || SETUP)[id]; if (!make || !this.init()) return false; this.stop(); const k = this.k = make(); this.host = el; this.s.add(k.g); k.g.updateMatrixWorld(true); el.prepend(this.r.domElement);
    const b = new THREE.Box3().setFromObject(k.g), c = this.c = b.getCenter(V(0, 0, 0)); this.pts = []; k.g.traverse(m => { if (!m.isMesh && !m.isLineSegments) return; const q = new THREE.Box3().setFromObject(m); for (let i = 0; i < 8; i++) this.pts.push(V(i & 1 ? q.max.x : q.min.x, i & 2 ? q.max.y : q.min.y, i & 4 ? q.max.z : q.min.z)); }); for (const t of k.tags) this.pts.push(V(...t[1])); this.floor.position.y = b.min.y - .02;
    const R = b.getSize(V(0, 0, 0)).length() / 2, u = this.sun; u.position.set(c.x - R * .75, c.y + R * 1.9, c.z + R * .55); u.target.position.copy(c); Object.assign(u.shadow.camera, { left: -R * 1.2, right: R * 1.2, top: R * 1.2, bottom: -R * 1.2, near: .1, far: R * 5 }); u.shadow.camera.updateProjectionMatrix();
    this.tags = el.querySelector('.tags'); this.tags.innerHTML = k.tags.map(t => `<span>${t[0]}</span>`).join(''); this.th = 0; this.ph = 0; this.size(); this.draw(); this.ro.observe(el);
    if (!o.calm) { const t0 = performance.now(), go = t => { const u = clamp((t - t0) / 1500, 0, 1); if (!this.down) this.th = -.55 * (1 - u) ** 3; this.draw(); if (u < 1 && !this.down) this.raf = requestAnimationFrame(go); }; this.raf = requestAnimationFrame(go); } return true;
  },
  size() { const e = this.host; if (!e || !e.clientWidth) return; this.w = e.clientWidth; this.h = e.clientHeight; this.r.setSize(this.w, this.h, false); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); },
  draw() {
    const { k, cam, c, w, h } = this; if (!k || !w) return; const th = k.th + this.th, ph = clamp(k.ph + this.ph, .1, 1.45), n = V(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)), x = V(Math.cos(th), 0, -Math.sin(th)), y = n.clone().cross(x), T = Math.tan(cam.fov * PI / 360), tx = T * cam.aspect * .93, ty = T * .84;
    /* fit: nearest distance and offset that keep every piece inside the frame */
    let X = [-1e9, -1e9], Y = [-1e9, -1e9]; for (const p of this.pts) { const d = p.clone().sub(c), a = d.dot(x), b = d.dot(y), e = d.dot(n); X[0] = Math.max(X[0], a + e * tx); X[1] = Math.max(X[1], e * tx - a); Y[0] = Math.max(Y[0], b + e * ty); Y[1] = Math.max(Y[1], e * ty - b); }
    const D = Math.max((X[0] + X[1]) / 2 / tx, (Y[0] + Y[1]) / 2 / ty), o = c.clone().addScaledVector(x, (X[0] - X[1]) / 2).addScaledVector(y, (Y[0] - Y[1]) / 2 + D * T * .05); cam.position.copy(o).addScaledVector(n, D); cam.lookAt(o); cam.updateMatrixWorld(); this.r.render(this.s, cam);
    const placed = [{ x: 58, y: h - 6, a: 104, b: 26 }]; [...this.tags.children].map((e, i) => { const p = V(...k.tags[i][1]).project(cam), a = e.offsetWidth, b = e.offsetHeight; return { e, a, b, x: clamp((p.x + 1) / 2 * w, a / 2 + 6, w - a / 2 - 6), y: clamp((1 - p.y) / 2 * h - 4, b + 6, h - 6) }; }).sort((p, q) => q.y - p.y).forEach(l => { for (let i = 0; i < 6; i++) { const q = placed.find(q => Math.abs(q.x - l.x) < (q.a + l.a) / 2 + 4 && Math.abs(q.y - l.y) < l.b + 4); if (!q) break; l.y = q.y - l.b - 5; } placed.push(l); l.e.style.transform = `translate(${l.x}px,${l.y}px) translate(-50%,-100%)`; });
  },
  bind() {
    const e = this.r.domElement; e.addEventListener('pointerdown', q => { this.down = [q.clientX, q.clientY, q.pointerId]; try { e.setPointerCapture(q.pointerId); } catch (x) { } });
    e.addEventListener('pointermove', q => { const d = this.down; if (!d || d[2] !== q.pointerId) return; this.th -= (q.clientX - d[0]) * .009; if (q.pointerType === 'mouse') this.ph = clamp(this.ph - (q.clientY - d[1]) * .006, -.9, .7); this.down = [q.clientX, q.clientY, q.pointerId]; this.draw(); }); for (const t of ['pointerup', 'pointercancel']) e.addEventListener(t, () => { this.down = null; });
  }
};
}
