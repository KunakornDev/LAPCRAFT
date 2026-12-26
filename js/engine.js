/* LAPCRAFT: ตัวเครื่องยนต์ภาพ 3 มิติ
   หน่วยเป็นเซนติเมตร  x = ซ้าย-ขวา, y = ขึ้น-ลง, z = เข้าหาตัว (+) / ไกลตัว (-)
   ทุกท่าคำนวณจาก "เวลา" อย่างเดียว จึงเลื่อนไปมา หยุด หรือเล่นช้าได้เสมอ */
'use strict';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* The box: 37 cm base, 26 cm at the back, roof sloping down to the surgeon.
   PORTS are positions in cm: L and R level, C lower in the middle, S on the left leg. Change them here if your box differs. */
const PORTS = { L: V(-7, 16.9, 14), R: V(7, 16.9, 14), C: V(0, 14.8, 19.8), S: V(-13, 12, -1) };
const PORT = { L: PORTS.L.clone(), R: PORTS.R.clone() };
const usePorts = d => { PORT.L.copy(PORTS[d?.L || 'L']); PORT.R.copy(PORTS[d?.R || 'R']); };
const SLOT = [V(0, 22.5, -1.4), V(0, 19.7, 6.3)], LOOK = V(0, -.94, -.342);   // camera slides along this slot, angle fixed
const REST = { L: [-4.6, 4.5, 1.2], R: [4.6, 4.5, 1.2] };
const SHAFT = 33;                       // ความยาวเครื่องมือ (ซม.)
const other = h => (h === 'L' ? 'R' : 'L');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = u => u * u * (3 - 2 * u);
const mix = (a, b, u) => (Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * u) : a + (b - a) * u);
const COL = { port: 0x2b7fd4, sil: 0xf0786c, amber: 0xd9913f, coral: 0xf0563d, yellow: 0xffc72e, teal: 0x11808a, blue: 0x2f6fd0, pink: 0xf28fb0, lime: 0x7dbb42, white: 0xf7f7f3, ink: 0x14323a };

/* ---------- ช่องค่าที่เปลี่ยนตามเวลา ---------- */
class Chan {
  constructor(v) { this.k = [{ t: 0, v, lin: 0 }]; }
  at(t) {
    const k = this.k; let i = k.length - 1;
    while (i > 0 && k[i].t > t) i--;
    const a = k[i], b = k[i + 1];
    if (!b || typeof a.v === 'string' || typeof a.v === 'boolean') return a.v;
    const u = clamp((t - a.t) / (b.t - a.t || 1e-6), 0, 1);
    return mix(a.v, b.v, b.lin ? u : smooth(u));
  }
  to(t0, t1, v, lin) {
    const cur = this.at(t0), last = this.k[this.k.length - 1];
    if (last.t < t0 - 1e-6) this.k.push({ t: t0, v: cur, lin: 0 });
    this.k.push({ t: Math.max(t1, t0 + 1e-4), v, lin: lin ? 1 : 0 });
  }
  set(t, v) { this.k.push({ t, v, lin: 0 }); }
}

/* ---------- รูปทรง ---------- */
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: .55, metalness: .05 }, o));
const steel = mat(0xb9c3c9, { roughness: .32, metalness: .35 }), dark = mat(0x2b3a40, { roughness: .6 }), gold = mat(0xd9ab3a, { roughness: .35, metalness: .4 });
function mesh(g, m, p, parent) { const o = new THREE.Mesh(g, m); if (p) o.position.set(p[0], p[1], p[2]); o.castShadow = o.receiveShadow = true; if (parent) parent.add(o); return o; }
const cyl = (r, h, m, p, parent, r2 = r, seg = 20) => mesh(new THREE.CylinderGeometry(r2, r, h, seg), m, p, parent);
const box = (w, h, d, m, p, parent) => mesh(new THREE.BoxGeometry(w, h, d), m, p, parent);
const ball = (r, m, p, parent) => mesh(new THREE.SphereGeometry(r, 24, 16), m, p, parent);

/* ท่อโค้งที่ปรับรูปได้ทุกเฟรม ใช้ทำไหม ขอบเครื่องมือ และแขน */
class Tube {
  constructor(m, r, n = 60, seg = 7, r2 = r) {
    this.n = n; this.seg = seg; this.r = r; this.r2 = r2;
    const g = this.g = new THREE.BufferGeometry(), idx = [], cnt = (n + 1) * (seg + 1);
    this.pos = new Float32Array(cnt * 3); this.nor = new Float32Array(cnt * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3));
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(idx); this.mesh = new THREE.Mesh(g, m); this.mesh.castShadow = true; this.mesh.frustumCulled = false;
  }
  draw(P) {                              // P: Vector3 จำนวน n+1 จุด
    const { n, seg, pos, nor } = this, T = V(0, 0, 0), N = V(0, 0, 0), B = V(0, 0, 0); let first = true;
    for (let i = 0; i <= n; i++) {
      T.subVectors(P[Math.min(i + 1, n)], P[Math.max(i - 1, 0)]); if (T.lengthSq() < 1e-10) T.set(0, 1, 0); T.normalize();
      if (first) { N.set(Math.abs(T.y) < .9 ? 0 : 1, Math.abs(T.y) < .9 ? 1 : 0, 0); first = false; }
      N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-8) N.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); N.normalize(); B.crossVectors(T, N);
      const r = this.r + (this.r2 - this.r) * i / n;
      for (let j = 0; j <= seg; j++) {
        const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (i * (seg + 1) + j) * 3;
        const x = N.x * c + B.x * s, y = N.y * c + B.y * s, z = N.z * c + B.z * s;
        nor[k] = x; nor[k + 1] = y; nor[k + 2] = z; pos[k] = P[i].x + x * r; pos[k + 1] = P[i].y + y * r; pos[k + 2] = P[i].z + z * r;
      }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}
const spline = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
function tubeOf(pts, r, m, r2 = r, n = 24, seg = 10) { const t = new Tube(m, r, n, seg, r2); t.draw(spline(pts, n)); return t.mesh; }

/* ---------- เครื่องมือ ---------- */
class Tool {
  constructor(h) {
    this.h = h; this.g = new THREE.Group(); this.spin = new THREE.Group(); this.g.add(this.spin); this.kinds = {};
    const ringMat = mat(h === 'L' ? COL.port : COL.coral, { roughness: .5 });
    const mk = (name, hinge, shaftR, jaw) => {
      const k = new THREE.Group(), L = SHAFT - hinge; k.jaws = [];
      const s = cyl(shaftR, L, name === 'loop' || name === 'pusher' ? mat(0xe9eef0) : steel, [0, 0, hinge + L / 2], k); s.rotation.x = Math.PI / 2;
      if (hinge > .4) { const c = cyl(shaftR * 1.02, .5, dark, [0, 0, hinge + .1], k); c.rotation.x = Math.PI / 2; }
      const band = cyl(shaftR * 1.12, .35, ringMat, [0, 0, hinge + 1.1], k); band.rotation.x = Math.PI / 2;
      if (jaw) for (const s of [-1, 1]) { const j = new THREE.Group(); j.position.z = hinge; jaw(j, s); j.side = s; k.add(j); k.jaws.push(j); }
      this.kinds[name] = k; this.spin.add(k); return k;
    };
    mk('maryland', 1.9, .25, (j, s) => { j.add(tubeOf([V(s * .13, 0, .1), V(s * .14, .02, -.6), V(s * .1, .12, -1.3), V(s * .05, .34, -1.95)], .15, steel, .055)); });
    mk('grasper', 2.3, .25, (j, s) => { const b = box(.16, .34, 2.1, steel, [s * .13, 0, -1.02], j), t = mesh(new THREE.SphereGeometry(.17, 12, 8), steel, [s * .13, 0, -2.08], j); t.scale.set(.5, 1, 1.2); const w = box(.18, .16, 1.1, dark, [s * .135, 0, -1.05], j); w.castShadow = false; });
    mk('driver', 1.3, .25, (j, s) => { j.add(tubeOf([V(s * .13, 0, .1), V(s * .12, 0, -.6), V(s * .085, 0, -1.34)], .17, steel, .085)); const i = box(.05, .13, .8, gold, [s * .035, 0, -.85], j); i.castShadow = false; });
    mk('scissors', 1.7, .25, (j, s) => { const b = tubeOf([V(s * .1, 0, .1), V(s * .1, .02, -.7), V(s * .06, .1, -1.3), V(0, .28, -1.8)], .15, steel, .03); b.scale.x = .55; j.add(b); });
    mk('loop', .02, .14); mk('pusher', .25, .22);
    const e = mesh(new THREE.TorusGeometry(.16, .06, 8, 18, Math.PI * 1.5), steel, [0, 0, .12], this.kinds.pusher); e.rotation.y = Math.PI / 2;
    const knob = this.knob = cyl(.75, 1.2, mat(0xdfe6e8), [0, 0, SHAFT + .4], this.spin, .75, 10); knob.rotation.x = Math.PI / 2;
    const hd = this.handle = new THREE.Group(); hd.position.z = SHAFT + 1.4; this.g.add(hd);
    const body = cyl(.9, 2.6, ringMat, [0, 0, .8], hd); body.rotation.x = Math.PI / 2;
    hd.add(tubeOf([V(0, -.3, 1.2), V(0, -2.4, 2.2), V(0, -4.2, 2.4)], .42, ringMat, .36)); hd.add(tubeOf([V(0, -.3, .2), V(0, -2.4, -.5), V(0, -4, -1.2)], .36, ringMat, .3));
    for (const p of [[0, -5.6, 2.3], [0, -5.3, -1.7]]) { const r = mesh(new THREE.TorusGeometry(1.25, .32, 10, 28), ringMat, p, hd); r.rotation.y = Math.PI / 2; }
    this.g.traverse(o => { o.frustumCulled = false; });
  }
  set(tip, open, roll, kind) {
    this.g.position.copy(tip); this.g.lookAt(PORT[this.h]); this.spin.rotation.z = roll * Math.PI / 180;
    for (const n in this.kinds) this.kinds[n].visible = n === kind; this.handle.visible = kind !== 'loop' && kind !== 'pusher'; this.knob.position.z = SHAFT + .4;
    for (const j of this.kinds[kind].jaws) j.rotation.y = -j.side * open * .42;
    this.g.updateMatrixWorld(true);
  }
  /* จุดรอบแกนเครื่องมือ: d = ห่างจากปลาย, a = มุม, r = รัศมี */
  around(d, a, r) { return V(Math.cos(a) * r, Math.sin(a) * r, d).applyMatrix4(this.g.matrixWorld); }
}

/* ---------- ฉากหนึ่งบท ---------- */
class Show {
  constructor(def) {
    this.root = new THREE.Group(); this.t = 0; this.k = 1; this.steps = []; this.objs = {}; this.ropes = []; this.labels = []; this.nums = {}; this.ticks = [];
    this.ch = { L: new Chan(REST.L), R: new Chan(REST.R), Lj: new Chan(0), Rj: new Chan(0), Lr: new Chan(0), Rr: new Chan(0), Lk: new Chan(def.kind?.[0] || 'maryland'), Rk: new Chan(def.kind?.[1] || 'maryland'), Lv: new Chan(true), Rv: new Chan(true), cam: new Chan(def.cam ?? .85), fov: new Chan(def.fov || 38), out: new Chan(def.out || [.8, 1.12, 62, 0, 8, 5]) };
    usePorts(def.ports); this.def = def; def.build(this); this.close();
  }
  /* --- คำสั่งกำกับท่า --- */
  step(title, text, o = {}) { this.close(); this.steps.push(Object.assign({ title, text, t0: this.t, view: 'scope' }, o)); if (o.out) this.ch.out.to(this.t, this.t + 1.1, o.out); return this; }
  close() { const s = this.steps[this.steps.length - 1]; if (s && s.t1 === undefined) { const min = s.t0 + Math.max(2.5, s.text.length / 24); if (this.t < min) this.t = min; this.t += .5; s.t1 = this.t; } this.dur = this.t; }
  par(...f) { const t0 = this.t; let m = t0; for (const g of f) { this.t = t0; g(); m = Math.max(m, this.t); } this.t = m; return this; }
  wait(d) { this.t += d * this.k; return this; }
  num(n, v0 = 0) { return this.nums[n] || (this.nums[n] = new Chan(v0)); }
  val(n, v, d = .8, lin) { d *= this.k; this.num(n).to(this.t, this.t + d, v, lin); this.t += d; return this; }
  tip(h, t = this.t) { return V(...this.ch[h].at(t)); }
  move(h, p, d, lin) { if (p.isVector3) p = p.toArray(); const c = this.tip(h).distanceTo(V(...p)); d = (d ?? (.35 + c / 7)) * this.k; this.ch[h].to(this.t, this.t + d, p, lin); this.t += d; return this; }
  jaw(h, v, d = .3) { d *= this.k; this.ch[h + 'j'].to(this.t, this.t + d, v); this.t += d; return this; }
  roll(h, v, d = .7) { d *= this.k; this.ch[h + 'r'].to(this.t, this.t + d, v); this.t += d; return this; }
  cam(v, d = 1.4) { d *= this.k; this.ch.cam.to(this.t, this.t + d, v); this.t += d; return this; }
  zoom(v, d = 1.2) { d *= this.k; this.ch.fov.to(this.t, this.t + d, v); this.t += d; return this; }
  outTo(v, d = 1.2) { this.ch.out.to(this.t, this.t + d, v); return this; }
  /* ถอดเครื่องมือออกจาก port แล้วเปลี่ยนชิ้นใหม่ (kind = null คือถอดทิ้งไว้) */
  swap(h, kind) { const p = PORT[h]; this.jaw(h, 0, .15); this.move(h, [p.x * .93, p.y - 1.2, p.z - .8], 1); this.ch[h + 'v'].set(this.t, false); this.t += .15; if (kind) { this.ch[h + 'k'].set(this.t, kind); this.ch[h + 'v'].set(this.t + .02, true); this.t += .1; } return this; }
  start(h, kind) { const p = PORT[h]; this.ch[h].k = [{ t: 0, v: [p.x * .93, p.y - 1.2, p.z - .8], lin: 0 }]; this.ch[h + 'v'].k = [{ t: 0, v: !!kind }]; if (kind) this.ch[h + 'k'].k = [{ t: 0, v: kind }]; return this; }
  enter(h, kind, p, d = 1.1) { this.ch[h + 'k'].set(this.t, kind); this.ch[h + 'v'].set(this.t + .01, true); this.t += .05; return this.move(h, p, d); }
  obj(name, m, pos, rot = [0, 0, 0]) { this.root.add(m); return (this.objs[name] = { m, name, p: new Chan(pos), r: new Chan(rot), v: new Chan(true), hold: [{ t: 0, by: null }] }); }
  holdAt(o, t) { let i = o.hold.length - 1; while (i > 0 && o.hold[i].t > t) i--; return o.hold[i]; }
  q(o, t) { const r = o.r.at(t); return new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2])); }
  posOf(o, t = this.t) { const h = this.holdAt(o, t); if (!h.by) return V(...o.p.at(t)); return this.tip(h.by, t).sub(h.local.clone().applyQuaternion(this.q(o, t))); }
  attach(h, o, local) { o = this.objs[o]; const l = local || this.tip(h).sub(this.posOf(o)).applyQuaternion(this.q(o, this.t).invert()); const w = this.posOf(o).toArray(); o.p.k.push({ t: this.t, v: w, lin: 0 }); o.hold.push({ t: this.t, by: h, local: l }); return this; }
  free(o) { o = this.objs[o]; const p = this.posOf(o).toArray(); o.p.k.push({ t: this.t - 1e-4, v: p, lin: 0 }, { t: this.t, v: p, lin: 0 }); o.hold.push({ t: this.t, by: null }); return this; }
  grab(h, o) { this.jaw(h, .12, .3); return this.attach(h, o); }
  drop(h, o, pos, d = .3) { const c = this.objs[o]; this.free(o); if (pos) c.p.to(this.t, this.t + d * this.k, pos); this.jaw(h, 1, .25); return this; }
  turn(o, r, d = .8) { d *= this.k; this.objs[o].r.to(this.t, this.t + d, r); this.t += d; return this; }
  slide(o, p, d = .8) { d *= this.k; this.objs[o].p.to(this.t, this.t + d, p); this.t += d; return this; }
  vis(o, v) { this.objs[o].v.set(this.t, v); return this; }
  /* ควงปลายเครื่องมือ h รอบเครื่องมือ w (พันไหม) */
  orbit(h, w, turns, a0, r, d0, d1, dur) {
    const tl = Show.probe(w), wp = this.tip(w); tl.set(wp, 0, 0, 'driver'); const n = Math.ceil(Math.abs(turns) * 14); dur *= this.k;
    const t0 = this.t; for (let i = 0; i <= n; i++) { const u = i / n; this.ch[h].to(this.t, t0 + (i ? dur * u : .5 * this.k), tl.around(d0 + (d1 - d0) * u, a0 + turns * Math.PI * 2 * u, r).toArray(), i > 0); this.t = t0 + (i ? dur * u : 0); if (!i) { this.t = t0 + .5 * this.k; } } return this;
  }
  static probe(h) { return (Show._p || (Show._p = { L: new Tool('L'), R: new Tool('R') }))[h]; }
  /* ไหม: รูปทรงเป็นฟังก์ชัน แล้วค่อยๆ เปลี่ยนจากท่าหนึ่งไปอีกท่าหนึ่ง */
  rope(name, color, r, fn, n = 80) { const o = { name, tube: new Tube(mat(color, { roughness: .7 }), r, n, 6), k: [{ t: 0, t1: 0, fn }] }; this.root.add(o.tube.mesh); this.ropes.push(o); return o; }
  shape(name, fn, d = .6) { const o = this.ropes.find(r => r.name === name); d *= this.k; o.k.push({ t: this.t, t1: this.t + d, fn }); return this; }
  label(text, at, t1) { this.labels.push({ text, at: typeof at === 'function' ? at : () => (Array.isArray(at) ? V(...at) : at), t0: this.t, t1: t1 === undefined ? null : this.t + t1, step: this.steps.length - 1 }); return this; }
  /* --- วาดตามเวลา --- */
  apply(t, tools) {
    const c = this.ctx = { t, L: null, R: null, tool: tools, v: n => this.num(n).at(t), obj: (n, l) => { const o = this.objs[n]; return V(...l).applyQuaternion(this.q(o, t)).add(this.posOf(o, t)); } };
    for (const h of ['L', 'R']) { const p = c[h] = this.tip(h, t), T = tools[h]; T.g.visible = this.ch[h + 'v'].at(t); T.set(p, this.ch[h + 'j'].at(t), this.ch[h + 'r'].at(t), this.ch[h + 'k'].at(t)); }
    for (const n in this.objs) { const o = this.objs[n]; o.m.visible = o.v.at(t); o.m.position.copy(this.posOf(o, t)); o.m.quaternion.copy(this.q(o, t)); }
    for (const o of this.ropes) {
      let i = o.k.length - 1; while (i > 0 && o.k[i].t > t) i--; const a = o.k[i], pts = a.fn && a.fn(c);
      o.tube.mesh.visible = !!pts; if (!pts) continue;
      let P = spline(pts, o.tube.n); const prev = i > 0 && o.k[i - 1].fn;
      if (prev && t < a.t1) { const Q = spline(prev(c), o.tube.n), u = smooth((t - a.t) / (a.t1 - a.t)); P = P.map((p, j) => Q[j].lerp(p, u)); }
      o.tube.draw(P);
    }
    for (const f of this.ticks) f(c);
  }
  stepAt(t) { let i = this.steps.length - 1; while (i > 0 && this.steps[i].t0 > t) i--; return i; }
}

/* ---------- the box ---------- one model for the lessons and for the set-up pictures */
function makeBox() {
  const b = new THREE.Group(), glass = [], HD = 0xf3f5f6, blue = mat(COL.port, { roughness: .4 });
  const pl = () => { const m = mat(HD, { roughness: .45, transparent: true, opacity: 1 }); glass.push(m); return m; };
  const line = (g, parent, src) => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color: 0x8fa3b3 })); e.position.copy(src.position); e.rotation.copy(src.rotation); parent.add(e); };
  const fl = mesh(new THREE.ExtrudeGeometry(rrect(27, 37, 1.6), { depth: .9, bevelEnabled: false, curveSegments: 8 }), mat(0xcfd8de, { roughness: .95 }), [0, -.9, 8.5], b); fl.rotation.x = -Math.PI / 2; fl.castShadow = false;
  for (let i = 0; i < 4; i++) for (const x of [-9.5, 9.5]) { const h = cyl(.32, .02, new THREE.MeshBasicMaterial({ color: 0x51606b }), [x, .012, -7 + i * 7.5], b); h.castShadow = false; }
  for (const x of [-12.2, 12.2]) { for (const s of [-1, 1]) { const w = slab(rrect(1.9, 1.5, .25), .4, blue, .08); w.position.set(x, 0, 8.5 + s * .95); b.add(w); for (const d of [-.5, .5]) cyl(.14, .06, steel, [x + d, .42, 8.5 + s * 1.1], b); } const q = cyl(.34, 1.9, blue, [x, .42, 8.5], b); q.rotation.z = Math.PI / 2; }
  const lt = slab(rrect(2.6, 1.5, .3), .8, mat(0x7a2622), .12); lt.position.set(0, 0, -8.6); b.add(lt); ball(.42, mat(0xd8453a, { roughness: .3 }), [.7, 1, -8.4], b);
  const roofY = z => 26 - (z + 11) * 14 / 38.5, legs = new THREE.Group(); b.add(legs);
  for (const x of [-13.3, 12.5]) { const q = new THREE.Shape([[-7, 0], [1.5, 0], [6, roofY(6) - .5], [-3, roofY(-3) - .5]].map(p => new THREE.Vector2(-p[0], p[1]))), g = new THREE.ExtrudeGeometry(q, { depth: .8, bevelEnabled: false }), o = mesh(g, pl(), [x, 0, 0], legs); o.rotation.y = Math.PI / 2; o.castShadow = false; line(g, legs, o); }
  const lid = new THREE.Group(); b.add(lid); const roof = new THREE.Group(); roof.position.set(0, 19, 8.25); roof.rotation.x = -1.2217; lid.add(roof);
  const rs = rrect(27, 41, 2), sl = new THREE.Path(), holes = [[-7, -6.15], [7, -6.15], [0, -12.3]]; sl.absarc(0, 10.25, 1.05, 0, Math.PI, false); sl.absarc(0, 2.05, 1.05, Math.PI, Math.PI * 2, false); sl.closePath(); rs.holes.push(sl); for (const [x, y] of holes) { const h = new THREE.Path(); h.absarc(x, y, .9, 0, Math.PI * 2, true); rs.holes.push(h); }
  const rg = new THREE.ExtrudeGeometry(rs, { depth: .8, bevelEnabled: false, curveSegments: 14 }), rm = mesh(rg, pl(), [0, 0, 0], roof); rm.castShadow = false; line(rg, roof, rm);
  /* soft rubber port: a rolled rim that dips into a funnel */
  const prof = [[.72, -.5], [.8, -.1], [1, .3], [1.3, .52], [1.65, .46], [1.86, .2], [1.86, 0]].map(p => new THREE.Vector2(...p)), port = g => { const o = mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prof).getPoints(22), 40), mat(COL.port, { roughness: .4, side: 2 }), [0, 0, 0], g); o.rotation.x = Math.PI / 2; o.castShadow = false; };
  for (const [x, y] of holes) { const g = new THREE.Group(); g.position.set(x, y, .8); roof.add(g); port(g); }
  { const g = new THREE.Group(); g.position.set(-13.3, 12, -1); g.rotation.y = -Math.PI / 2; legs.add(g); port(g); }
  { const k = M.screw(); k.position.set(0, 18.2, .5); k.rotation.x = Math.PI / 2; roof.add(k); }
  const fr = box(27, 11.4, .8, pl(), [0, 5.7, 27.3], lid); fr.castShadow = false; line(fr.geometry, lid, fr);
  /* camera: slides in the slot, angle never changes */
  const cam = new THREE.Group(); b.add(cam); const cb = cyl(.75, 2.6, dark, [0, 0, -.6], cam); cb.rotation.x = Math.PI / 2; const ln = cyl(.45, .3, mat(0x0a1518, { roughness: .1 }), [0, 0, .8], cam); ln.rotation.x = Math.PI / 2; const cl = box(2.6, .5, 1.6, blue, [0, 0, -2], cam); cl.rotation.x = Math.PI / 2; for (const o of [cb, ln, cl]) o.castShadow = false;
  const place = k => { const p = SLOT[0].clone().lerp(SLOT[1], k); cam.position.copy(p); cam.lookAt(p.clone().addScaledVector(LOOK, 20)); }; place(.85);
  return { g: b, glass, legs, lid, cam, place };
}
/* a bright room to reflect, so steel looks like steel and silicone looks wet */
function makeEnv(r) {
  const s = new THREE.Scene(), add = (w, h, d, c, x, y, z, k = 1) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k * .42), side: 2 })); m.position.set(x, y, z); s.add(m); };
  add(40, 24, 40, 0x8d979d, 0, 6, 0, .8); add(40, .2, 40, 0x9aa3a6, 0, -5.8, 0, .6); add(13, .2, 9, 0xffffff, -6, 17.5, -3, 7); add(6, .2, 6, 0xfff1dc, 10, 17.5, 8, 5); add(.2, 9, 12, 0xffffff, -19.5, 6, 4, 2.4); add(12, 7, .2, 0xe6f1ff, 6, 7, -19.5, 2);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, .035).texture; g.dispose(); return t;
}

/* ---------- เวทีเดียวใช้ทั้งเว็บ ---------- */
const Stage = {
  init() {
    if (this.r) return true;
    try { this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    const r = this.r; r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setScissorTest(true); r.domElement.className = 'gl';
    const s = this.scene = new THREE.Scene(); s.environment = makeEnv(r); s.add(new THREE.HemisphereLight(0xffffff, 0x7f9a99, .62));
    const sun = new THREE.DirectionalLight(0xfff4e2, 1.8); sun.position.set(-8, 26, 5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 2, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 3; s.add(sun);
    this.tools = { L: new Tool('L'), R: new Tool('R') }; s.add(this.tools.L.g, this.tools.R.g);
    const B = makeBox(); s.add(B.g); this.box = B.g; this.glass = B.glass; this.legs = B.legs; this.lid = B.lid; this.camModel = B.cam;
    this.scopeCam = new THREE.PerspectiveCamera(44, 1, .5, 120); this.outCam = new THREE.PerspectiveCamera(36, 1, 1, 400);
    this.user = { th: 0, ph: 0, z: 1 }; this.ro = new ResizeObserver(() => this.size()); this.bind(); this.loop = this.loop.bind(this); return true;
  },
  mount(el, show, o) {
    if (this.show) { this.scene.remove(this.show.root); this.show.root.traverse(m => { m.geometry && m.geometry.dispose(); }); }
    this.ro.disconnect(); this.host = el; this.opt = Object.assign({ view: null, flip: false }, o); this.show = show; usePorts(show.def.ports); this.scene.add(show.root);
    el.prepend(this.r.domElement); this.pm = el.querySelector('.p-main'); this.ps = el.querySelector('.p-side'); this.lay = el.querySelector('.tags'); if (this.lay) this.lay.innerHTML = '';
    this.t = o.t || 0; this.speed = this.speed || 1; this.user = { th: 0, ph: 0, z: 1 }; this.ro.observe(el); this.size(); this.last = 0; this.shown = -1; this.dirty = true;
    for (const g of [this.lid, this.legs]) g.userData.off = !!show.def.nobox; this.camModel.userData.off = !!show.def.nobox; this.legs.visible = !show.def.nobox; if (!this.raf && !this.manual) this.raf = requestAnimationFrame(this.loop);
  },
  size() { if (!this.host) return; const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); const b = this.host.getBoundingClientRect(), rc = e => { const q = e.getBoundingClientRect(); return [Math.round(q.left - b.left), Math.round(q.top - b.top), Math.round(q.width), Math.round(q.height)]; }; this.A = rc(this.pm); this.B = this.ps && this.ps.offsetWidth ? rc(this.ps) : null; this.dirty = true; },
  loop(now) {
    this.raf = requestAnimationFrame(this.loop); if (!this.host || !this.host.isConnected || document.hidden) { this.last = 0; return; }
    const r = this.host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { this.last = 0; return; }
    const dt = this.last ? Math.min(.06, (now - this.last) / 1000) : 0; this.last = now;
    if (this.playing) {
      let t = this.t + dt * this.speed; const s = this.show.steps[this.show.stepAt(this.t)];
      if (this.opt.range) { if (t > this.opt.range[1]) t = this.opt.range[0]; }
      else if (t >= s.t1) { if (this.opt.hold && this.opt.hold()) t = s.t1 - 1e-3; else if (this.repeat) t = s.t0; else if (t >= this.show.dur) { t = this.show.dur - 1e-3; this.playing = false; this.opt.onEnd && this.opt.onEnd(); } }
      this.t = t; this.dirty = true;
    }
    if (this.opt.spin && this.playing) { this.user.th += dt * this.opt.spin; this.dirty = true; }
    if (this.dirty) this.draw();
  },
  view() { return this.force || (this.opt.view || this.show.steps[this.show.stepAt(this.t)].view); },
  draw() {
    this.dirty = false; const { show, t, w, h, r } = this; if (!w) return; show.apply(t, this.tools);
    const S = this.scopeCam, cp = SLOT[0].clone().lerp(SLOT[1], show.ch.cam.at(t)), aim = cp.clone().addScaledVector(LOOK, 20), fv = show.ch.fov.at(t); S.position.copy(cp); S.lookAt(aim); this.camModel.position.copy(cp); this.camModel.lookAt(aim); const see = this.opt.solid ? 1 : .2; for (const m of this.glass) { m.opacity = see; m.depthWrite = see === 1; }
    const main = this.view(), flip = !!(this.opt.flip && !show.def.noflip); r.domElement.style.transform = flip ? 'scaleX(-1)' : ''; this.flip = flip;
    r.setScissorTest(false); r.setClearColor(0, 0); r.clear(); r.setScissorTest(true);
    const o = show.ch.out.at(t), pane = (kind, [x, y, W, H]) => {
      const sc = kind === 'scope', cam = sc ? S : this.outCam; if (!sc) { const th = o[0] + this.user.th, ph = clamp(o[1] + this.user.ph, .12, 1.5), R = o[2] * this.user.z * Math.max(1, 1.3 / (W / H)); cam.position.set(o[3] + R * Math.sin(ph) * Math.sin(th), o[4] + R * Math.cos(ph), o[5] + R * Math.sin(ph) * Math.cos(th)); cam.lookAt(o[3], o[4], o[5]); } else { const k = Math.tan(fv / 114.592); cam.fov = 2 * Math.atan(W / H < 1.25 ? k * 1.25 / (W / H) : k) * 57.296; }
      cam.aspect = W / H; cam.updateProjectionMatrix(); this.lid.visible = this.camModel.visible = !sc && !show.def.nobox; if (show.outer) show.outer.visible = !sc;
      const X = flip ? w - x - W : x, Y = h - y - H; r.setViewport(X, Y, W, H); r.setScissor(X, Y, W, H); r.setClearColor(sc ? 0xe4ebef : (this.opt.bg ?? 0xdcebf7), 1); r.render(this.scene, cam); return cam;
    };
    if (this.B) pane(main === 'scope' ? 'out' : 'scope', this.B); const mc = pane(main, this.A); if (this.lay) this.tags(mc, flip);
    const i = show.stepAt(t); if (this.opt.onTick) this.opt.onTick(t, i);
  },
  tags(cam, flip) {
    const { show, t } = this, [, , w, h] = this.A, i = show.stepAt(t), on = show.labels.filter(l => l.t0 <= t + 1e-3 && (l.t1 ? t < l.t1 : l.step === i));
    while (this.lay.children.length < on.length) this.lay.append(document.createElement('span')); cam.updateMatrixWorld();
    [...this.lay.children].forEach((e, j) => {
      const l = on[j]; if (!l) { e.hidden = true; return; } const p = l.at(show.ctx).clone().project(cam); if (p.z > 1) { e.hidden = true; return; } e.hidden = false; if (e.textContent !== l.text) e.textContent = l.text;
      const ew = e.offsetWidth / 2 + 6, x = clamp((flip ? 1 - (p.x + 1) / 2 : (p.x + 1) / 2) * w, ew, w - ew); const y = clamp((1 - p.y) / 2 * h, 34, h - 8); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    });
  },
  bind() {
    const c = this.r.domElement; let p = null, moved = 0, pinch = 0; const pts = new Map(), inA = e => { const b = c.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, A = this.A; return x < A[0] + A[2] && y < A[1] + A[3]; };
    c.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); p = [e.clientX, e.clientY]; moved = 0; });
    addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.user.z = clamp(this.user.z * pinch / d, .35, 2); pinch = d; moved = 99; this.dirty = true; return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; p = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6 && !this.opt.view) { this.user.th -= dx * .008 * (this.flip ? -1 : 1); if (e.pointerType === 'mouse') this.user.ph -= dy * .006; this.dirty = true; }
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; pinch = 0; if (moved < 7 && e.type === 'pointerup') { const f = inA(e) ? this.opt.onTap : this.opt.onSwap; f && f(); } };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
};
