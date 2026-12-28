/* LAPCRAFT: ตัวเครื่องยนต์ภาพ 3 มิติ
   หน่วยเป็นเซนติเมตร  x = ซ้าย-ขวา, y = ขึ้น-ลง, z = เข้าหาตัว (+) / ไกลตัว (-)
   ทุกท่าคำนวณจาก "เวลา" อย่างเดียว จึงเลื่อนไปมา หยุด หรือเล่นช้าได้เสมอ */
'use strict';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
/* The box is the trainer of the home page: a sloping top with three ports, open at the sides (model in trainer.js).
   PORTS are positions in cm: L and R for the two hands, C in the middle, S in the side walls. Change them here if your box differs. */
const PORTS = { L: V(-7, 16.9, 14), R: V(7, 16.9, 14), C: V(0, 15.6, 17.57), S: V(-14.6, 11.6, .6), P1: V(-1.5, 15.6, 17.57), P2: V(1.5, 15.6, 17.57) };   // P1, P2: both instruments through the middle port, 3 cm apart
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
    const k = this.k, n = k.length - 1; let i = Math.min(this.i || 0, n);   // start where the last question ended: a lesson can have thousands of keys
    while (i > 0 && k[i].t > t) i--; while (i < n && k[i + 1].t <= t) i++; this.i = i;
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

/* A thing that goes under tissue must not simply vanish: you have to see where it runs. So a thread or a needle is drawn a second time, hatched,
   and only where something lies in front of it. It is the dashed hidden line of a technical drawing. shade(mesh, colour) adds that second picture */
const ghost = (color, op = .7) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthFunc: THREE.GreaterDepth, depthWrite: false }); m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('void main() {', 'void main() {\n\tif (mod(gl_FragCoord.x + gl_FragCoord.y, 8.0) < 3.5) discard;'); }; return m; };
const shade = (o, color, op) => { const g = new THREE.Mesh(o.geometry, ghost(color, op)); g.renderOrder = 6; g.frustumCulled = false; g.castShadow = g.receiveShadow = false; g.raycast = () => {}; o.add(g); return o; };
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
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true; this.g.boundingSphere = null;
  }
}
const spline = (pts, n) => new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n);
/* the same curve as n + 1 points that lie equally far apart along it. A thread drawn like this keeps its shape when its control points change in number,
   and a change from one shape to another moves every bit of thread to the place that lies equally far along the new one, as a thread that slides would */
const ropeLen = (pts, n) => { const P = spline(pts, Math.max(2 * n, 8 * pts.length)), S = new Float32Array(P.length); for (let i = 1; i < P.length; i++) S[i] = S[i - 1] + P[i].distanceTo(P[i - 1]); return { P, S, L: S[P.length - 1], j: 1 }; };
const ropePt = (A, t) => { const { P, S } = A, m = P.length; let j = A.j; if (S[j - 1] > t) j = 1; while (j < m - 1 && S[j] < t) j++; A.j = j; const d = S[j] - S[j - 1]; return P[j - 1].clone().lerp(P[j], d > 1e-9 ? clamp((t - S[j - 1]) / d, 0, 1) : 0); };
const even = (pts, n) => { const A = ropeLen(pts, n), Q = new Array(n + 1); if (A.L < 1e-6) return spline(pts, n); for (let k = 0; k <= n; k++) Q[k] = ropePt(A, A.L * k / n); return Q; };
/* from one shape to the next, u = 0 to 1. The part both shapes begin with, such as the stitches that are done, stays where it is: only the thread behind it moves */
const ropeMix = (a, b, n, u) => { const A = ropeLen(a, n), B = ropeLen(b, n); if (A.L < 1e-6 || B.L < 1e-6) { const Q = even(a, n); return even(b, n).map((p, i) => Q[i].lerp(p, u)); }
  const lo = Math.min(A.L, B.L), hi = Math.max(A.L, B.L); let p = 0; while (p + .1 < lo && ropePt(A, p + .1).distanceToSquared(ropePt(B, p + .1)) < 9e-4) p += .1; if (p < .3) p = 0;
  const m = p ? clamp(Math.round(n * p / hi), 1, n - 6) : 0, Q = new Array(n + 1); for (let k = 0; k <= n; k++) { const at = L => k < m ? p * k / m : p + (L - p) * (k - m) / (n - m); Q[k] = ropePt(A, at(A.L)).lerp(ropePt(B, at(B.L)), u); } return Q; };
function tubeOf(pts, r, m, r2 = r, n = 24, seg = 10) { const t = new Tube(m, r, n, seg, r2); t.draw(spline(pts, n)); return t.mesh; }

/* ---------- เครื่องมือ ----------
   Every instrument is drawn at its real size: a 5 mm shaft, a metal fork with a pin, jaws 1.5 to 2.2 cm long.
   Own frame: z runs from the jaw tip up the shaft to the hand, the jaws open along x, the hinge pin lies along y.
   roll turns this frame round the shaft, as the knob on the handle does. The white line on the shaft shows where y points. */
const INS = mat(0x343d42, { roughness: .5 }), white = mat(0xf2f5f6, { roughness: .5 }), ZAX = V(0, 0, 1);
/* the needle holder is bare metal from jaws to handle, as in the reference films: silver all the way, no black sleeve, no colour ring. That is how you tell it from the forceps at a glance */
const SILV = mat(0xcfd6da, { roughness: .3, metalness: .72 }), ETCH = mat(0x7c878d, { roughness: .45, metalness: .5 });
const rnd = (u, L, k) => Math.sqrt(clamp((L - u) / k, 0, 1));
/* one jaw, lofted from behind its hinge (u = 0) to its tip (u = L). The flat face lies on x = 0, the round back points to the side s.
   w(u) = half width along the pin, t(u) = thickness, cy(u) = how far the jaw bends away from the shaft line */
function jawGeo(s, L, w, t, cy, n = 20, seg = 8) {
  const P = [], I = [], row = seg + 3, u0 = -.22;
  for (let i = 0; i <= n; i++) {
    const u = u0 + (L - u0) * (1 - Math.pow(1 - i / n, 1.6)), W = w(u), T = t(u), y0 = cy(u);
    P.push(0, y0 - W, -u); for (let j = 0; j <= seg; j++) { const a = -Math.PI / 2 + Math.PI * j / seg; P.push(s * T * Math.cos(a), y0 + W * Math.sin(a), -u); } P.push(0, y0 + W, -u);
  }
  const quad = (a, b, c, d) => (s > 0 ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c));
  for (let i = 0; i < n; i++) { const o = i * row; for (let j = 1; j <= seg; j++) quad(o + j, o + j + 1, o + j + row, o + j + 1 + row); quad(o + seg + 2, o, o + seg + 2 + row, o + row); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/* one scissor blade: a thin plate in the plane the blades open in. Its spine is on the side s, its edge just past the middle, so the two blades overlap when shut */
function bladeGeo(s, L, hs, cy, th = .07, n = 16) {
  const P = [], I = [];
  for (let i = 0; i <= n; i++) { const u = -.2 + (L + .2) * i / n, y0 = s * .04 + cy(u), xe = -s * .03 * clamp(1 - u / L, 0, 1), xs = s * hs(u); P.push(xe, y0 - th / 2, -u, xs, y0 - th / 2, -u, xs, y0 + th / 2, -u, xe, y0 + th / 2, -u); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + (j + 1) % 4; I.push(a, b, a + 4, b, b + 4, a + 4); }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals(); return g;
}
/* the four instruments. L = jaw length. cl(d) = the middle line of the shut jaws, d cm back from the tip */
const KIND = {
  maryland: { L: 2, w: u => (.13 - .085 * clamp(u / 2, 0, 1)) * (.35 + .65 * rnd(u, 2, .16)), t: u => (.15 - .095 * clamp(u / 2, 0, 1)) * (.3 + .7 * rnd(u, 2, .14)), cy: u => .44 * Math.pow(clamp((u - .45) / 1.55, 0, 1), 1.9) },
  grasper: { L: 2.2, w: u => (.13 + .075 * smooth(clamp((u - .28) / .45, 0, 1))) * rnd(u, 2.2, .3), t: u => (.125 - .03 * clamp(u / 2.2, 0, 1)) * (.35 + .65 * rnd(u, 2.2, .2)), cy: () => 0 },
  driver: { L: 1.5, single: 1, w: u => (.135 - .03 * clamp(u / 1.5, 0, 1)) * (.4 + .6 * rnd(u, 1.5, .14)), t: u => (.17 - .05 * clamp(u / 1.5, 0, 1)) * (.4 + .6 * rnd(u, 1.5, .14)), cy: () => 0 },
  scissors: { L: 1.8, blade: 1, hs: u => .015 + .22 * Math.pow(clamp(1 - u / 1.8, 0, 1), .8), cy: u => .2 * Math.pow(clamp((u - .4) / 1.4, 0, 1), 1.9) },
  loop: { L: 0 }, pusher: { L: 0 }
};
for (const k in KIND) { const K = KIND[k]; K.cl = d => V(0, K.L ? K.cy(K.L - d) : 0, d); }
const jawed = k => KIND[k].L > 0;
class Tool {
  constructor(h) {
    this.h = h; this.g = new THREE.Group(); this.spin = new THREE.Group(); this.g.add(this.spin); this.kinds = {}; this.th = 0; this.kind = 'maryland';
    const ringMat = mat(h === 'L' ? COL.port : COL.coral, { roughness: .5 }), rx = (o, a = Math.PI / 2) => { o.rotation.x = a; return o; };
    for (const name in KIND) {
      const K = KIND[name], k = new THREE.Group(), L = K.L; k.jaws = []; this.kinds[name] = k; this.spin.add(k);
      if (!L) { const r = name === 'loop' ? .14 : .22, hz = name === 'loop' ? .02 : .25; rx(cyl(r, SHAFT - hz, mat(0xe9eef0), [0, 0, hz + (SHAFT - hz) / 2], k)); rx(cyl(r * 1.12, .35, ringMat, [0, 0, hz + 1.1], k)); continue; }
      /* insulated shaft, colour ring of this hand, the white line, then the bare metal neck and the fork that carries the pin */
      const bare = name === 'driver';
      rx(cyl(.25, SHAFT - L - .8, bare ? SILV : INS, [0, 0, L + .8 + (SHAFT - L - .8) / 2], k)); if (!bare) rx(cyl(.262, .45, ringMat, [0, 0, L + 2.1], k)); box(.055, .02, 3, bare ? ETCH : white, [0, .246, L + 4.1], k).castShadow = false;
      if (bare) for (const z of [2.6, 2.85]) rx(cyl(.253, .05, ETCH, [0, 0, L + z], k)).castShadow = false;                 // two fine engraved rings where the maker's mark sits
      rx(cyl(.235, .5, steel, [0, 0, L + .62], k)); for (const q of [-1, 1]) { box(.36, .075, .46, steel, [0, q * .19, L + .2], k); cyl(.18, .075, steel, [0, q * .19, L], k, .18, 22); cyl(.07, .03, dark, [0, q * .235, L], k, .07, 14); }
      for (const s of [-1, 1]) {
        const j = new THREE.Group(); j.position.z = L; j.side = s; k.add(j); k.jaws.push(j);
        if (K.blade) { const b = new THREE.Mesh(bladeGeo(s, L, K.hs, K.cy), steel); b.castShadow = true; j.add(b); continue; }
        const b = new THREE.Mesh(jawGeo(s, L, K.w, K.t, K.cy), steel); b.castShadow = b.receiveShadow = true; j.add(b);
        if (name === 'grasper') box(.03, .12, 1, dark, [s * .1, 0, -1.25], j).castShadow = false;                    // the window in each jaw
        if (name === 'driver') box(.016, .19, .95, gold, [s * .005, 0, -.88], j).castShadow = false;                 // hard gold faces that hold the needle
      }
    }
    const e = mesh(new THREE.TorusGeometry(.16, .06, 8, 18, Math.PI * 1.5), steel, [0, 0, .12], this.kinds.pusher); e.rotation.y = Math.PI / 2;
    this.knob = rx(cyl(.98, 1.3, mat(0xdfe6e8), [0, 0, SHAFT + .2], this.spin, .8, 10)); box(.3, .3, 1.2, white, [0, .84, SHAFT + .2], this.spin);
    const hd = this.handle = new THREE.Group(); hd.position.z = SHAFT + 1.4; this.g.add(hd);
    rx(cyl(.9, 2.6, ringMat, [0, 0, .8], hd));
    /* front ring fixed, back ring on a lever: the thumb swings it back and the jaws open */
    const lv = this.lever = new THREE.Group(), ring = (p, to) => { mesh(new THREE.TorusGeometry(1.25, .32, 10, 28), ringMat, p, to).rotation.y = Math.PI / 2; }; lv.position.set(0, -.3, 1.2); hd.add(lv);
    lv.add(tubeOf([V(0, 0, 0), V(0, -2.1, 1), V(0, -3.9, 1.2)], .42, ringMat, .36)); ring([0, -5.3, 1.1], lv); hd.add(tubeOf([V(0, -.3, .2), V(0, -2.4, -.5), V(0, -4, -1.2)], .36, ringMat, .3)); ring([0, -5.3, -1.7], hd);
    this.g.traverse(o => { o.frustumCulled = false; });
  }
  /* tip = the point the jaws hold (or their very tip when bite = 0). open = 0 shut .. 1 wide. roll in degrees.
     bite = how far behind the jaw tips that point lies. gw, gk = thickness of what is held and how firmly (0..1): the jaws then stop on it instead of going through it.
     ga = for a block: the half angle at which both faces just clear all of its edges */
  set(tip, open, roll, kind, bite = 0, gw = 0, gk = 0, ga = 0) {
    const K = KIND[kind], k = this.kinds[kind], r = roll * Math.PI / 180, P = PORT[this.h]; let th = open * .42;
    /* round things touch the faces where they are widest (gw). A block touches them with its edge nearest the hinge: ga is the angle that just clears that edge (worked out in solve) */
    if (K.L && gk > 0) { const d = Math.max(.35, K.L - bite), tw = ga > 0 ? ga : Math.asin(clamp(gw / 2 / d, 0, .75)); th += (Math.max(th, tw) - th) * gk; }
    for (const n in this.kinds) this.kinds[n].visible = n === kind; this.handle.visible = K.L > 0; this.lever.rotation.x = -.7 * th; this.th = th; this.kind = kind; this.bite = bite;
    /* a needle holder has one fixed jaw: only the other one swings, twice as far */
    for (const j of k.jaws) j.rotation.y = K.single ? (j.side > 0 ? -2 * th : 0) : -j.side * th;
    /* the held point in the instrument's own frame: on the middle line of the jaws, bite cm behind their tip. The whole instrument is then laid
       so that this point sits on tip and the shaft still runs through its port, as a real one must */
    const g = K.cl(bite); if (K.single) g.x = Math.max(.35, K.L - bite) * Math.sin(2 * th) / 2; g.applyAxisAngle(ZAX, r);
    const D = tip.distanceTo(P), m = V(-g.x, -g.y, Math.sqrt(Math.max(1e-4, D * D - g.x * g.x - g.y * g.y)) ).normalize();
    this.g.position.copy(tip); this.g.lookAt(P); this.g.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(m, ZAX)); this.g.position.sub(g.applyQuaternion(this.g.quaternion));
    this.spin.rotation.z = r; this.g.updateMatrixWorld(true);
  }
  /* จุดรอบแกนเครื่องมือ: d = ห่างจากปลาย, a = มุม, r = รัศมี */
  around(d, a, r) { return V(Math.cos(a) * r, Math.sin(a) * r, d).applyMatrix4(this.g.matrixWorld); }
  /* a point on the middle line of the shut jaws, d cm back from their tip, and the three directions of the jaw frame, all in the room */
  center(d) { return KIND[this.kind].cl(d).applyMatrix4(this.spin.matrixWorld); }
  axes() { const e = this.spin.matrixWorld.elements; return { x: V(e[0], e[1], e[2]).normalize(), y: V(e[4], e[5], e[6]).normalize(), z: V(e[8], e[9], e[10]).normalize() }; }
  /* half the room the jaws take up across (along x) and along the pin (y), d cm back from the tip: a loop of thread round them must be at least this wide */
  girth(d) { const K = KIND[this.kind]; if (!K.L) return { x: .2, y: .2 }; const u = clamp(K.L - d, 0, K.L), t = K.blade ? .2 : K.t(u), w = K.blade ? .06 : K.w(u); return { x: t + u * Math.sin(this.th), y: Math.max(w, .1) }; }
}

/* ---------- ฉากหนึ่งบท ---------- */
class Show {
  constructor(def) {
    this.root = new THREE.Group(); this.t = 0; this.k = 1; this.steps = []; this.parts = []; this.seen = new Set(); this.objs = {}; this.ropes = []; this.labels = []; this.nums = {}; this.ticks = [];
    this.ch = { L: new Chan(REST.L), R: new Chan(REST.R), Lj: new Chan(0), Rj: new Chan(0), Lr: new Chan(0), Rr: new Chan(0), Lk: new Chan(def.kind?.[0] || 'maryland'), Rk: new Chan(def.kind?.[1] || 'maryland'), Lv: new Chan(true), Rv: new Chan(true), cam: new Chan(def.cam ?? .85), dep: new Chan(0), fov: new Chan(def.fov || 38), out: new Chan(def.out || [.8, 1.12, 62, 0, 8, 5]) };
    this.faces = { L: [{ t: 0, n: null }], R: [{ t: 0, n: null }] }; this.man = { L: [{ t: 0, v: false }], R: [{ t: 0, v: false }] };
    usePorts(def.ports); this.def = def; def.build(this); this.close(); this.solve(); if (def.done) def.done(this);
  }
  /* --- คำสั่งกำกับท่า --- */
  /* A lesson is a row of parts, a part is a row of steps, and a step is one single move. part() opens a part: the next step belongs to it.
     o.n = the number by which lessons.js (err) points at this part */
  part(o) { this.close(); const l = this.parts[this.parts.length - 1]; if (l && l.k === this.steps.length) { Object.assign(l, { title: o.title, text: [l.text, o.text].filter(Boolean).join(' '), th: [l.th, o.th].filter(Boolean).join(' '), ok: l.ok || o.ok, n: l.n ?? o.n ?? null }); return this; }   /* two headings in a row become one */
    this.parts.push(Object.assign({ k: this.steps.length, t0: this.t, n: null }, o)); return this; }
  step(title, text, o = {}) { this.close(); if (!this.parts.length) this.parts.push({ title: '', k: 0, t0: 0, n: 0 }); this.steps.push(Object.assign({ title, text, t0: this.t, view: 'scope', part: this.parts.length - 1 }, o)); if (o.out) this.ch.out.to(this.t, this.t + 1.1, o.out); return this; }
  /* a step stays long enough to read it the first time. The same words later in the lesson need less */
  close() { const s = this.steps[this.steps.length - 1]; if (s && s.t1 === undefined) { const id = s.title + s.text, old = this.seen.has(id); this.seen.add(id); const min = s.t0 + (old ? 1.5 : clamp(s.text.length / 32, 2, 4.5)); if (this.t < min) this.t = min; this.t += old ? .35 : .55; s.t1 = this.t; } this.dur = this.t; }
  par(...f) { const t0 = this.t; let m = t0; for (const g of f) { this.t = t0; g(); m = Math.max(m, this.t); } this.t = m; return this; }
  wait(d) { this.t += d * this.k; return this; }
  num(n, v0 = 0) { return this.nums[n] || (this.nums[n] = new Chan(v0)); }
  val(n, v, d = .8, lin) { d *= this.k; this.num(n).to(this.t, this.t + d, v, lin); this.t += d; return this; }
  tip(h, t = this.t) { return V(...this.ch[h].at(t)); }
  move(h, p, d, lin) { if (p.isVector3) p = p.toArray(); const c = this.tip(h).distanceTo(V(...p)); d = Math.max((d ?? (.35 + c / 7)) * this.k, c / 14); this.ch[h].to(this.t, this.t + d, p, lin); this.t += d; return this; }   // never faster than a hand can steer a 33 cm lever
  jaw(h, v, d = .3) { d *= this.k; this.ch[h + 'j'].to(this.t, this.t + d, v); this.t += d; return this; }
  roll(h, v, d = .7) { d *= this.k; this.ch[h + 'r'].to(this.t, this.t + d, v); this.t += d; return this; }
  /* turn the jaws so that they open along the direction n (for instance [0, 1, 0]: one jaw above a sheet, one below). Stays until face(h, null).
     Jaws look the same after half a turn, curved ones do not: side = the direction their curve must point to (for instance [1, 0, 0]: curved scissors that bend to the right) */
  face(h, n, side) { this.faces[h].push({ t: this.t, n: n ? V(...n).normalize() : null, y: side ? V(...side).normalize() : null }); return this; }
  /* manual(h, true): from now on only roll() turns this instrument, even while it holds something */
  manual(h, v) { this.man[h].push({ t: this.t, v: !!v }); return this; }
  cam(v, d = 1.4) { d *= this.k; this.ch.cam.to(this.t, this.t + d, v); this.t += d; return this; }
  zoom(v, d = 1.2) { d *= this.k; this.ch.fov.to(this.t, this.t + d, v); this.t += d; return this; }
  /* push the scope v cm further in along its own axis (0 = where it normally sits). The picture gets closer, the angle stays */
  push(v, d = 1.2) { d *= this.k; this.ch.dep.to(this.t, this.t + d, v); this.t += d; return this; }
  /* the assistant with the scope follows the work: slides the case in its slot until p stands in the middle (or to the place p of the slot, 0 to 1), and zooms if fov is given. Goes on beside the hands, so it takes no time of its own */
  follow(p, fov, d = 1.4) { const c = typeof p === 'number' ? p : clamp((p.z + 1.4 + .3638 * (22.5 - p.y)) / 8.72, 0, 1), t = this.t, go = (ch, v) => { const k = ch.k, l = k[k.length - 1]; if (Math.abs(l.v - v) < .004) return; if (t < .05 && k.length === 1) { l.v = v; return; } if (l.t > t) { const u = ch.at(t); while (k.length > 1 && k[k.length - 1].t > t) k.pop(); k.push({ t, v: u, lin: 0 }); } ch.to(t, t + d, v); }; go(this.ch.cam, c); if (fov) go(this.ch.fov, fov); return this; }
  outTo(v, d = 1.2) { this.ch.out.to(this.t, this.t + d, v); return this; }
  /* ถอดเครื่องมือออกจาก port แล้วเปลี่ยนชิ้นใหม่ (kind = null คือถอดทิ้งไว้) */
  swap(h, kind) { const p = PORT[h]; this.jaw(h, 0, .15); this.move(h, [p.x * .93, p.y - 1.2, p.z - .8], 1.5); this.ch[h + 'v'].set(this.t, false); this.t += .15; if (kind) { this.ch[h + 'k'].set(this.t, kind); this.ch[h + 'v'].set(this.t + .02, true); this.t += .1; } return this; }
  start(h, kind) { const p = PORT[h]; this.ch[h].k = [{ t: 0, v: [p.x * .93, p.y - 1.2, p.z - .8], lin: 0 }]; this.ch[h + 'v'].k = [{ t: 0, v: !!kind }]; if (kind) this.ch[h + 'k'].k = [{ t: 0, v: kind }]; return this; }
  enter(h, kind, p, d = 1.1) { this.ch[h + 'k'].set(this.t, kind); this.ch[h + 'v'].set(this.t + .01, true); this.t += .05; return this.move(h, p, d); }
  obj(name, m, pos, rot = [0, 0, 0]) { this.root.add(m); return (this.objs[name] = { m, name, p: new Chan(pos), r: new Chan(rot), v: new Chan(true), hold: [{ t: 0, by: null }], grip: m.userData.grip || null, order: 'XYZ' }); }
  holdAt(o, t) { let i = o.hold.length - 1; while (i > 0 && o.hold[i].t > t) i--; return o.hold[i]; }
  q(o, t) { const r = o.r.at(t); return o.quat ? new THREE.Quaternion(r[0], r[1], r[2], r[3]).normalize() : new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], o.order)); }   // o.quat: the pose is kept as a quaternion, so it turns the short way
  posOf(o, t = this.t) { const h = this.holdAt(o, t); if (!h.by) return V(...o.p.at(t)); return this.tip(h.by, t).sub(h.local.clone().applyQuaternion(this.q(o, t))); }
  /* bite = how far behind the jaw tips this grip sits, when it is not the usual depth for that thing (a needle taken by the very tips, close to the tissue) */
  attach(h, o, local, bite) { o = this.objs[o]; const l = local || this.tip(h).sub(this.posOf(o)).applyQuaternion(this.q(o, this.t).invert()); const w = this.posOf(o).toArray(); o.p.k.push({ t: this.t, v: w, lin: 0 }); o.hold.push({ t: this.t, by: h, local: l, bite }); return this; }
  free(o) { o = this.objs[o]; const p = this.posOf(o).toArray(); o.p.k.push({ t: this.t - 1e-4, v: p, lin: 0 }, { t: this.t, v: p, lin: 0 }); o.hold.push({ t: this.t, by: null }); return this; }
  grab(h, o) { this.jaw(h, .12, .3); return this.attach(h, o); }
  drop(h, o, pos, d = .3) { const c = this.objs[o]; this.free(o); if (pos) c.p.to(this.t, this.t + d * this.k, pos); this.jaw(h, 1, .25); return this; }
  turn(o, r, d = .8) { d *= this.k; const O = this.objs[o]; if (O.quat && r.length === 3) { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0], r[1], r[2], 'YXZ')), l = O.r.at(this.t); r = [q.x, q.y, q.z, q.w]; if (r[0] * l[0] + r[1] * l[1] + r[2] * l[2] + r[3] * l[3] < 0) r = r.map(x => -x); } O.r.to(this.t, this.t + d, r); this.t += d; return this; }
  slide(o, p, d = .8) { d *= this.k; this.objs[o].p.to(this.t, this.t + d, p); this.t += d; return this; }
  vis(o, v) { this.objs[o].v.set(this.t, v); return this; }
  /* พาปลายเครื่องมือ h ไปตามเส้นโค้ง f(u), u = 0..1 (ต้องอยู่ที่ f(0) ก่อนเรียก)  each(u, t0, t1) ใช้ขยับช่องค่าอื่นไปพร้อมกัน */
  path(h, f, d, n = 24, each) {
    d *= this.k; const T = this.t;
    for (let i = 1; i <= n; i++) { const a = T + d * (i - 1) / n, b = T + d * i / n, u = smooth(i / n); this.ch[h].to(a, b, f(u).toArray(), true); if (each) each(u, a, b); }
    this.t = T + d; return this;
  }
  /* ไหม: รูปทรงเป็นฟังก์ชัน แล้วค่อยๆ เปลี่ยนจากท่าหนึ่งไปอีกท่าหนึ่ง */
  rope(name, color, r, fn, n = 80) { const o = { name, tube: new Tube(mat(color, { roughness: .7 }), r, n, 6), k: [{ t: 0, t1: 0, fn }] }; if (r < .07) shade(o.tube.mesh, color); this.root.add(o.tube.mesh);   /* only thin thread gets a hatched twin: it is what goes under tissue */ this.ropes.push(o); return o; }
  shape(name, fn, d = .6) { const o = this.ropes.find(r => r.name === name); d *= this.k; o.k.push({ t: this.t, t1: this.t + d, fn }); return this; }
  /* pin = [dx, dy]: the text stands that far from the point (parts of the picture height, up is minus) and a line with a dot leads to it */
  label(text, at, t1, pin) { this.labels.push({ text, pin, at: typeof at === 'function' ? at : () => (Array.isArray(at) ? V(...at) : at), t0: this.t, t1: t1 === undefined ? null : this.t + t1, step: this.steps.length - 1 }); return this; }
  /* --- วาดตามเวลา --- */
  mk(t, tools) { return { t, L: this.tip('L', t), R: this.tip('R', t), tool: tools, v: n => this.num(n).at(t), obj: (n, l) => { const o = this.objs[n]; return V(...l).applyQuaternion(this.q(o, t)).add(this.posOf(o, t)); } }; }
  /* the points of one rope at the time of c, or null while it is not there */
  ropeAt(o, c) {
    const t = c.t; let i = o.k.length - 1; while (i > 0 && o.k[i].t > t) i--; const a = o.k[i], pts = a.fn && a.fn(c); if (!pts) return null;
    const prev = t < a.t1 && i > 0 && o.k[i - 1].fn, old = prev && prev(c);
    return old ? ropeMix(old, pts, o.tube.n, smooth((t - a.t) / (a.t1 - a.t))) : even(pts, o.tube.n);
  }
  apply(t, tools) {
    const c = this.ctx = this.mk(t, tools);
    for (const h of ['L', 'R']) { const T = tools[h], g = this.trk ? this.grip(h, t) : null; T.g.visible = this.ch[h + 'v'].at(t); T.set(c[h], this.ch[h + 'j'].at(t), g ? g.roll : this.ch[h + 'r'].at(t), this.ch[h + 'k'].at(t), g ? g.bite : 0, g ? g.w : 0, g ? g.k : 0, g ? g.a : 0); }
    for (const n in this.objs) { const o = this.objs[n]; o.m.visible = o.v.at(t); o.m.position.copy(this.posOf(o, t)); o.m.quaternion.copy(this.q(o, t)); }
    for (const o of this.ropes) { const P = this.ropeAt(o, c); o.tube.mesh.visible = !!P; if (P) o.tube.draw(P); }
    for (const f of this.ticks) f(c);
  }
  /* ---------- what the jaws hold, and how they must be turned to hold it ----------
     A real instrument cannot hold a wire, a wall or a sheet any way it likes: the thing has to lie between the two flat faces.
     So for every moment of the show this works out, for each hand: what is held (an attached object, a thread or a lace between shut jaws, or a
     face() hint), how far inside the jaws it sits (bite), how wide the jaws stay (w), and the roll that puts the faces on it.
     A wire lies across the jaws, along the pin. A wall or sheet is pinched across its thickness. The roll is turned in time, before the jaws close. */
  solve() {
    const dt = 1 / 12, N = Math.ceil(this.dur / dt) + 2, D2R = Math.PI / 180, H = ['L', 'R'], tr = this.trk = { dt, N };
    const holdOf = (o, h, t) => { const k = this.holdAt(o, t); return k.by === h ? k : null; };
    const frame = (h, t) => { const p = this.tip(h, t), z = PORT[h].clone().sub(p).normalize(), x = V(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return { p, x, y, z }; };
    const segD = (p, a, b) => { const ab = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1e-9), 0, 1); return a.clone().addScaledVector(ab, u).distanceTo(p); };
    const kindAt = (h, t) => this.ch[h + 'v'].at(t) ? this.ch[h + 'k'].at(t) : null;
    const lastAt = (L, t) => { let i = L.length - 1; while (i > 0 && L[i].t > t) i--; return L[i]; };
    /* a thread, lace or band between the jaws: the nearest rope within reach of the held point */
    const rope = (c, h, jaw) => {
      let best = null; const p = c[h];
      for (const o of this.ropes) {
        let i = o.k.length - 1; while (i > 0 && o.k[i].t > c.t) i--; const f = o.k[i].fn; if (!f) continue; let cp; try { cp = f(c); } catch (e) { continue; } if (!cp) continue;
        let far = 9; for (let j = 0; j < cp.length - 1; j++) far = Math.min(far, segD(p, cp[j], cp[j + 1])); if (far > 1) continue;
        const P = this.ropeAt(o, c), r = o.tube.r, lim = r + (jaw < .3 ? .1 : .05); let d = 9, at = 0; for (let j = 0; j < P.length - 1; j++) { const q = segD(p, P[j], P[j + 1]); if (q < d) { d = q; at = j; } }
        if (d < lim && (!best || d < best.d)) { const a = P[Math.max(0, at - 1)], b = P[Math.min(P.length - 1, at + 2)]; best = { d, id: 'r:' + o.name, type: 'wire', dir: b.clone().sub(a).normalize(), w: r * 1.7, bite: Math.min(.3, .16 + r), lim: r > .06 ? 2.6 : 0 }; }
      }
      return best;
    };
    for (const h of H) {
      const id = new Array(N).fill(''), held = new Array(N).fill(null), one = new Uint8Array(N), phi = new Float32Array(N).fill(NaN), bite = new Float32Array(N), w = new Float32Array(N), gk = new Float32Array(N), roll = new Float32Array(N), lim = new Float32Array(N), slant = new Float32Array(N), miss = new Float32Array(N);
      const exp = i => this.ch[h + 'r'].at(i * dt) * D2R, jawAt = i => this.ch[h + 'j'].at(i * dt);
      /* 1: what is held at every sample, and the direction the jaws must open along */
      for (let i = 0; i < N; i++) {
        const t = Math.min(i * dt, this.dur), kind = kindAt(h, t); if (!kind || !jawed(kind)) continue; const F = frame(h, t); let g = null, xd = null;
        for (const n in this.objs) { const o = this.objs[n], k = holdOf(o, h, t); if (!k) continue; const sp = o.grip || { type: 'free', bite: .3 }; if (!g || (g.type === 'free' && sp.type !== 'free')) { g = { id: 'o:' + n, o, local: k.local, ...sp }; if (k.bite !== undefined) { g.bite = k.bite; g.id += '~' + k.bite; } } }
        if (g && g.o) { const q = this.q(g.o, t), L = g.local, dir = v => V(...v).applyQuaternion(q);
          if (g.type === 'wire') g.dir = dir(g.tan(L)); else if (g.type === 'sheet') g.n = dir(g.nor(L)); else if (g.type === 'faces') g.ns = g.nors.map(dir); }
        const fc = lastAt(this.faces[h], t); if (!g && fc.n) g = { id: 'f' + this.faces[h].indexOf(fc), type: 'sheet', n: fc.n, bite: 0, soft: 1, side: fc.y };
        if (!g && this.ch[h + 'j'].at(t) < .5) g = rope(this.mk(t, null), h, this.ch[h + 'j'].at(t));
        if (!g) continue; id[i] = g.id; held[i] = g; bite[i] = g.bite ?? .3; w[i] = g.w || 0; gk[i] = g.soft ? 0 : 1; lim[i] = g.lim ?? 8.5;
        if (lastAt(this.man[h], t).v) { id[i] += '|m'; continue; }
        if (g.type === 'wire') { const c = F.z.clone().cross(g.dir); if (c.length() > .3) xd = c.normalize(); if (g.o) slant[i] = Math.asin(clamp(Math.abs(g.dir.dot(F.z)), 0, 1)); }
        else if (g.type === 'sheet') { const c = g.n.clone().addScaledVector(F.z, -g.n.dot(F.z)); if (c.length() > .3) xd = c.normalize(); }
        else if (g.type === 'faces') { let b = 0; for (const n of g.ns) { const c = n.clone().addScaledVector(F.z, -n.dot(F.z)), l = c.length(); if (l > b + .05) { b = l; xd = c.normalize(); } } }
        if (xd && g.side) { if (F.z.clone().cross(xd).dot(g.side) < 0) xd.negate(); one[i] = 1; }   // only one of the two half turns points the curve that way
        if (xd) phi[i] = Math.atan2(xd.dot(F.y), xd.dot(F.x));
      }
      /* a hold shorter than a quarter of a second is a jaw passing by, not a grip */
      for (let i = 0; i < N;) { let j = i; while (j < N && id[j] === id[i]) j++; if (id[i] && id[i][0] === 'r' && j - i < 3) for (let k = i; k < j; k++) { id[k] = ''; phi[k] = NaN; bite[k] = w[k] = gk[k] = 0; } i = j; }
      /* 2: the roll. Outside a hold it is what roll() asked for, plus whatever the last hold left behind. Jaws look the same after half a turn,
            so each hold takes the half turn that needs the least twisting of the wrist */
      let off = 0; const runs = [];
      for (let i = 0; i < N;) {
        let j = i; while (j < N && id[j] === id[i]) j++;
        let a = i; while (a < j && isNaN(phi[a])) a++;
        if (!id[i] || a === j) { for (let k = i; k < j; k++) roll[k] = exp(k) + off; if (id[i] && !id[i].endsWith('|m')) off = roll[j - 1] - exp(j - 1); i = j; continue; }
        for (let k = a - 1; k >= i; k--) phi[k] = phi[k + 1];
        for (let k = a + 1; k < j; k++) { if (isNaN(phi[k])) { phi[k] = phi[k - 1]; continue; } const per = one[k] ? 2 * Math.PI : Math.PI; phi[k] += per * Math.round((phi[k - 1] - phi[k]) / per); }
        const before = i ? roll[i - 1] : exp(0); let lo = 1e9, hi = -1e9; for (let k = i; k < j; k++) { lo = Math.min(lo, phi[k]); hi = Math.max(hi, phi[k]); }
        /* a needle holder has one jaw that swings and one that is fixed. It is turned so that the swinging jaw opens upwards, away from the pad: the fixed jaw slides under the thing, the other one comes down on it */
        const sng = KIND[kindAt(h, Math.min(i * dt, this.dur)) || 'maryland'].single; let best = 0, cost = 1e9; for (let m = -3; m <= 3; m++) { if (one[a] && m % 2) continue; const s = m * Math.PI, far = Math.max(Math.abs(lo + s), Math.abs(hi + s)), c = Math.abs(phi[i] + s - before) + .6 * far + (far > 3.3 ? 6 * (far - 3.3) : 0) + (sng && Math.sin(phi[a] + s) < -.2 ? 2.5 : 0); if (c < cost) { cost = c; best = s; } }   // a forearm cannot wind up: stay within about half a turn of neutral
        /* a stiff thing (needle, wall) takes the jaws with it, but no wrist rolls faster than about 480 degrees a second. A thread bends where it leaves
           the jaws, so once it is gripped the jaws need not follow it at all (lim = 0); a lace is followed slowly */
        roll[i] = phi[i] + best; for (let k = i + 1; k < j; k++) { const m = lim[k] * dt; roll[k] = roll[k - 1] + clamp(phi[k] + best - roll[k - 1], -m, m); } off = roll[j - 1] - exp(j - 1); runs.push([i, j]); i = j;
      }
      /* 3: turn in time. The knob is turned on the way in and is still by the time the jaws start to close */
      let free = 0; const ease = (arr, a, b, v0, v1) => { for (let k = Math.max(a, 0); k <= b && k < N; k++) arr[k] = v0 + (v1 - v0) * smooth(b > a ? (k - a) / (b - a) : 1); };
      for (const [i, j] of runs) {
        let e = i; const j0 = jawAt(i); while (e > free && i - e < 8 && jawAt(e) < j0 + .2) e--; if (jawAt(e) < j0 + .2) e = Math.max(free, i - 1);
        const d = Math.abs(roll[i] - roll[Math.max(free, e)]), n = Math.round(clamp(d / 3.2, .3, 2.2) / dt), a = Math.max(free, e - n);
        if (i > 0) { const v0 = roll[Math.max(a - 1, 0)]; ease(roll, a, e, a > 0 ? v0 : roll[i], roll[i]); for (let k = e + 1; k < i; k++) roll[k] = roll[i]; }
        /* no room to turn beforehand (one hold follows another): turn during the first third of a second of the new hold */
        if (i > 0 && e - a < 2 && Math.abs(roll[i] - roll[i - 1]) > .12) { const v0 = roll[i - 1], m = Math.max(5, Math.round(Math.abs(roll[i] - v0) / 5.2 / dt)); for (let k = i; k < Math.min(j, i + m); k++) roll[k] = v0 + (roll[k] - v0) * smooth((k - i + 1) / (m + 1)); }   // a long turn takes longer: never faster than a wrist
        free = j;
      }
      /* 4: how far the thing sits inside the jaws, and how firmly the jaws lie on it. Both are in place before the jaws close */
      const B = new Float32Array(N), K = new Float32Array(N); let iB = 0;
      for (let i = 0; i < N;) {
        let j = i; while (j < N && id[j] === id[i]) j++; if (!id[i]) { i = j; continue; }
        let e = i; const j0 = jawAt(i); while (e > 0 && i - e < 8 && jawAt(e) < j0 + .2) e--; const b = bite[i], n = 5;
        for (let k = Math.max(0, e - n); k < i; k++) B[k] = Math.max(B[k], b * smooth(clamp((k - (e - n)) / n, 0, 1)));
        for (let k = i; k < j; k++) { B[k] = Math.max(B[k], bite[k]); K[k] = gk[k] * clamp((k - i + 1) / 2, 0, 1); }
        for (let k = j; k < Math.min(N, j + 6); k++) B[k] = Math.max(B[k], bite[j - 1] * (1 - smooth(clamp((k - j) / 5, 0, 1))));
        if (j < N) K[j] = Math.max(K[j], gk[j - 1] * .5); i = j;
      }
      for (let i = 1; i < N; i++) if (!w[i] && w[i - 1] && K[i]) w[i] = w[i - 1];
      /* for check/: how far the jaws are off the thing they hold (0 = the faces lie on it), and how far a held wire leans along the jaws */
      for (let i = 0; i < N; i++) if (!isNaN(phi[i]) && lim[i] > 5) { const d = roll[i] - phi[i]; miss[i] = Math.abs(d - Math.PI * Math.round(d / Math.PI)); }
      /* 5: a block (grip.box = its half sizes). The jaws are two flat faces that meet at the hinge, so a block between them touches with the edge that is nearest
            to the hinge, not with its middle. For every edge of the block that crosses the jaws: how far from the hinge, how far to the side. The jaws open
            until they clear all of them. Without this the jaws would close to the width of the block and cut through its near corners */
      const A = new Float32Array(N), EDG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (let i = 0; i < N; i++) { const g = held[i]; if (!g || !g.o || !g.box) continue; const t = Math.min(i * dt, this.dur), kd = kindAt(h, t); if (!kd) continue;
        const F = frame(h, t), c = Math.cos(roll[i]), sn = Math.sin(roll[i]), X = F.x.clone().multiplyScalar(c).addScaledVector(F.y, sn), Y = F.y.clone().multiplyScalar(c).addScaledVector(F.x, -sn), q = this.q(g.o, t), cen = g.local.clone().applyQuaternion(q).negate(), d0 = KIND[kd].L - B[i];
        const C = []; for (let k = 0; k < 8; k++) C.push(V((k & 1 ? 1 : -1) * g.box[0], (k & 2 ? 1 : -1) * g.box[1], (k & 4 ? 1 : -1) * g.box[2]).applyQuaternion(q).add(cen));
        let a = 0; for (const off of [-.13, 0, .13]) for (const [u, v] of EDG) { const yu = C[u].dot(Y) - off, yv = C[v].dot(Y) - off; if (yu * yv > 0) continue; const P = C[u].clone().lerp(C[v], yu === yv ? 0 : yu / (yu - yv)); a = Math.max(a, Math.atan2(Math.abs(P.dot(X)) + .012, Math.max(d0 - P.dot(F.z), .3))); }
        A[i] = Math.min(a, 1); }
      tr[h] = { id, roll, bite: B, w, k: K, miss, slant, a: A };
    }
  }
  /* roll (degrees), bite, held thickness and grip strength of hand h at time t */
  grip(h, t) { const T = this.trk, a = T[h], x = clamp(t / T.dt, 0, T.N - 1.001), i = Math.floor(x), u = x - i, m = (A) => A[i] + (A[i + 1] - A[i]) * u; return { roll: m(a.roll) * 180 / Math.PI, bite: m(a.bite), w: Math.max(a.w[i], a.w[i + 1]), k: m(a.k), a: a.a[i] && a.a[i + 1] ? m(a.a) : Math.max(a.a[i], a.a[i + 1]), id: a.id[u < .5 ? i : i + 1] }; }
  stepAt(t) { let i = this.steps.length - 1; while (i > 0 && this.steps[i].t0 > t) i--; return i; }
}

/* Several shows one after the other that look like one from outside: a long operation is built from the lessons it is made of (SHOWS.full).
   names = the heading over the parts of each piece */
class Chain {
  constructor(list, names) {
    const num = list[list.length - 1].def.num || (j => j === 1 ? 0 : null);       // the number that `err` in lessons.js uses for the parts of lesson j. The last one keeps its own
    this.list = list; this.def = list[0].def; this.root = new THREE.Group(); this.steps = []; this.parts = []; this.labels = []; this.dur = 0; const last = list.length - 1;
    list.forEach((s, j) => { const T = s.at0 = this.dur, k0 = this.steps.length, p0 = this.parts.length; this.root.add(s.root); s.steps.forEach(x => this.steps.push({ ...x, t0: x.t0 + T, t1: x.t1 + T, part: x.part + p0 })); s.parts.forEach(p => this.parts.push({ ...p, k: p.k + k0, t0: p.t0 + T, g: names[j], n: j === last && !list[last].def.num ? p.n : num(j) }));
      s.labels.forEach(l => this.labels.push({ ...l, t0: l.t0 + T, t1: l.t1 ? l.t1 + T : l.t1, step: l.step + k0 })); this.dur += s.dur; });
    this.ch = {}; for (const k in list[0].ch) this.ch[k] = { at: t => { const s = this.on(t); return s.ch[k].at(t - s.at0); } };
    /* the scope glides from one lesson to the next */
    for (const k of ['cam', 'fov', 'dep']) { const f = this.ch[k].at; this.ch[k].at = t => { const s = this.on(t), v = f(t), i = list.indexOf(s), u = t - s.at0; if (!i || u > 1.2) return v; const p = list[i - 1]; return mix(p.ch[k].at(p.dur), v, smooth(u / 1.2)); }; }
  }
  on(t) { let i = this.list.length - 1; while (i > 0 && this.list[i].at0 > t) i--; return this.list[i]; }
  tip(h, t) { const s = this.on(t); return s.tip(h, t - s.at0); }
  mk(t, tools) { const s = this.on(t); return s.mk(t - s.at0, tools); }
  grip(h, t) { const s = this.on(t); return s.grip(h, t - s.at0); }
  apply(t, tools) { const s = this.on(t); for (const x of this.list) x.root.visible = x === s; s.apply(t - s.at0, tools); this.ctx = s.ctx; }
  stepAt(t) { let i = this.steps.length - 1; while (i > 0 && this.steps[i].t0 > t) i--; return i; }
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
    const B = makeBox(); s.add(B.g); this.box = B.g; this.glass = B.glass; this.legs = B.legs; this.base = B.base; this.lid = B.lid; this.camModel = B.cam; this.setScope = B.set; this.see = B.see; this.clear = B.clear; this.wide = B.wide;
    this.scopeCam = new THREE.PerspectiveCamera(44, 1, .5, 120); this.outCam = new THREE.PerspectiveCamera(36, 1, 1, 400);
    this.user = { th: 0, ph: 0, z: 1 }; this.ro = new ResizeObserver(() => this.size()); this.bind(); this.loop = this.loop.bind(this); return true;
  },
  mount(el, show, o) {
    if (this.show) { this.scene.remove(this.show.root); this.show.root.traverse(m => { m.geometry && m.geometry.dispose(); }); }
    this.ro.disconnect(); this.host = el; this.opt = Object.assign({ view: null, flip: false }, o); this.show = show; usePorts(show.def.ports); this.wide(show.def.ports?.L === 'P1'); this.scene.add(show.root);
    el.prepend(this.r.domElement); this.pm = el.querySelector('.p-main'); this.ps = el.querySelector('.p-side'); this.lay = el.querySelector('.tags'); if (this.lay) this.lay.innerHTML = '';
    this.pins = null; if (this.lay) { el.querySelector('.pins')?.remove(); this.lay.insertAdjacentHTML('beforebegin', '<svg class="pins" aria-hidden="true"></svg>'); this.pins = this.lay.previousElementSibling; this.pinned = ''; }
    /* two small dials in the corners of the picture: how far the knob of each hand is turned, seen from the handle */
    this.dial = null; if (this.lay && this.pm) { let d = this.pm.querySelector('.rolls'); if (!d) { d = document.createElement('div'); d.className = 'rolls'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = [['L', '#2b7fd4'], ['R', '#f0563d']].map(([h, c]) => `<b class="d${h}"><svg viewBox="-14 -14 28 28"><circle r="12.4" fill="#343d42" stroke="${c}" stroke-width="2.6"/><path d="M-1.3-9.2A9.3 9.3 0 0 0-1.3 9.2Z" fill="#cfd7db"/><path d="M1.3-9.2A9.3 9.3 0 0 1 1.3 9.2Z" fill="#cfd7db"/><rect x="-1.4" y="-13.7" width="2.8" height="5.2" rx="1.1" fill="#fff"/></svg><span></span></b>`).join(''); this.pm.append(d); } this.dial = d; }
    this.t = o.t || 0; this.speed = this.speed || 1; this.user = { th: 0, ph: 0, z: 1 }; this.ro.observe(el); this.size(); this.last = 0; this.shown = -1; this.dirty = true;
    for (const g of [this.lid, this.legs]) g.userData.off = !!show.def.nobox; this.camModel.userData.off = !!show.def.nobox; this.legs.visible = this.base.visible = !show.def.nobox; if (!this.raf && !this.manual) this.raf = requestAnimationFrame(this.loop);
  },
  size() { if (!this.host) return; const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); const b = this.host.getBoundingClientRect(), rc = e => { const q = e.getBoundingClientRect(); return [Math.round(q.left - b.left), Math.round(q.top - b.top), Math.round(q.width), Math.round(q.height)]; }; this.A = rc(this.pm); this.B = this.ps && this.ps.offsetWidth ? rc(this.ps) : null; this.dirty = true; },
  loop(now) {
    this.raf = requestAnimationFrame(this.loop); if (!this.host || !this.host.isConnected || document.hidden) { this.last = 0; return; }
    const r = this.host.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) { this.last = 0; return; }
    const dt = this.last ? Math.min(.06, (now - this.last) / 1000) : 0; this.last = now;
    if (this.playing) {
      let t = this.t + dt * this.speed; const s = this.show.steps[this.show.stepAt(this.t)];
      if (this.opt.range) { if (t > this.opt.range[1]) t = this.opt.range[0]; }
      else if (t >= s.t1) { if (this.opt.hold && this.opt.hold()) t = s.t1 - 1e-3; else if (this.repeat) { const S = this.show.steps, i = S.indexOf(s); if (this.repeat !== 'part') t = s.t0; else if (!S[i + 1] || S[i + 1].part !== s.part) t = S[this.show.parts[s.part].k].t0; } else if (t >= this.show.dur) { t = this.show.dur - 1e-3; this.playing = false; this.opt.onEnd && this.opt.onEnd(); } }
      this.t = t; this.dirty = true;
    }
    if (this.opt.spin && this.playing) { this.user.th += dt * this.opt.spin; this.dirty = true; }
    if (this.dirty) this.draw();
  },
  view() { return this.force || (this.opt.view || this.show.steps[this.show.stepAt(this.t)].view); },
  draw() {
    this.dirty = false; const { show, t, w, h, r } = this; if (!w) return; show.apply(t, this.tools);
    const S = this.scopeCam, dp = show.ch.dep.at(t), cp = SLOT[0].clone().lerp(SLOT[1], show.ch.cam.at(t)).addScaledVector(LOOK, dp), aim = cp.clone().addScaledVector(LOOK, 20), fv = show.ch.fov.at(t); S.position.copy(cp); S.lookAt(aim); this.setScope(cp, dp); this.see(this.opt.solid ? .4 : .2);
    const main = this.view(), flip = !!(this.opt.flip && !show.def.noflip); r.domElement.style.transform = flip ? 'scaleX(-1)' : ''; this.flip = flip;
    r.setScissorTest(false); r.setClearColor(0, 0); r.clear(); r.setScissorTest(true);
    const o = show.ch.out.at(t), pane = (kind, [x, y, W, H]) => {
      const sc = kind === 'scope', cam = sc ? S : this.outCam; if (!sc) { const th = o[0] + this.user.th, ph = clamp(o[1] + this.user.ph, .12, 1.5), R = o[2] * this.user.z * Math.max(1, 1.3 / (W / H)); cam.position.set(o[3] + R * Math.sin(ph) * Math.sin(th), o[4] + R * Math.cos(ph), o[5] + R * Math.sin(ph) * Math.cos(th)); cam.lookAt(o[3], o[4], o[5]); this.clear(cam.position, V(o[3], o[4], o[5])); } else { const k = Math.tan(fv / 114.592); cam.fov = 2 * Math.atan(W / H < 1.25 ? k * 1.25 / (W / H) : k) * 57.296; }
      cam.aspect = W / H; cam.updateProjectionMatrix(); this.lid.visible = this.camModel.visible = !sc && !show.def.nobox; if (show.outer) show.outer.visible = !sc;
      const X = flip ? w - x - W : x, Y = h - y - H; r.setViewport(X, Y, W, H); r.setScissor(X, Y, W, H); r.setClearColor(sc ? 0xe4ebef : (this.opt.bg ?? 0xdcebf7), 1); r.render(this.scene, cam); return cam;
    };
    if (this.B) pane(main === 'scope' ? 'out' : 'scope', this.B); const mc = pane(main, this.A); if (this.lay) this.tags(mc, flip); if (this.dial) this.dials(flip);
    const i = show.stepAt(t); if (this.opt.onTick) this.opt.onTick(t, i);
  },
  tags(cam, flip) {
    const { show, t } = this, [, , w, h] = this.A, i = show.stepAt(t), P2 = p => { const q = p.clone().project(cam); return q.z > 1 ? null : [(flip ? 1 - (q.x + 1) / 2 : (q.x + 1) / 2) * w, (1 - q.y) / 2 * h]; }, on = show.labels.filter(l => l.t0 <= t + 1e-3 && (l.t1 ? t < l.t1 : l.step === i)); let lines = '';
    while (this.lay.children.length < on.length) this.lay.append(document.createElement('span')); cam.updateMatrixWorld(); if (this.way !== false) lines += this.trail(i, P2); const put = [];
    [...this.lay.children].forEach((e, j) => {
      const l = on[j]; if (!l) { e.hidden = true; return; } const p = l.at(show.ctx).clone().project(cam); if (p.z > 1) { e.hidden = true; return; } e.hidden = false; if (e.textContent !== l.text) e.textContent = l.text;
      const X = (flip ? 1 - (p.x + 1) / 2 : (p.x + 1) / 2) * w, Y = (1 - p.y) / 2 * h, q = l.pin || [0, 0], ew = e.offsetWidth / 2 + 6, x = clamp(X + q[0] * h * (flip ? -1 : 1), ew, w - ew), y0 = clamp(Y + q[1] * h, 34, h - 8), eh = e.offsetHeight + 4; let y = y0 < 78 && (x - ew < 96 || x + ew > w - 96) ? 78 : y0;
      /* two texts never lie on each other: the later one moves up, or down if there is no room above */
      for (let n = 0; n < 4; n++) { const o = put.find(b => x - ew < b[1] && x + ew > b[0] && y - eh < b[3] && y > b[2]); if (!o) break; const top = o[2] - 1; y = top - eh > 2 && !(top < 78 && (x - ew < 96 || x + ew > w - 96)) ? top : o[3] + eh + 1; } put.push([x - ew, x + ew, y - eh, y]); e.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      if (l.pin) { const d = `M${X.toFixed(1)} ${Y.toFixed(1)}L${x.toFixed(1)} ${(y - e.offsetHeight / 2).toFixed(1)}`; lines += `<path d="${d}" stroke="#fff" stroke-width="5"/><path d="${d}" stroke="#10243a" stroke-width="2"/><circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="6.5" fill="#ffc72e" stroke="#10243a" stroke-width="2.5"/>`; }
    }); if (this.pins && this.pinned !== lines) this.pins.innerHTML = this.pinned = lines;
  },
  /* the way each hand takes in this step: a dotted line in the colour of the hand, with an arrow head where it ends. So you see where a hand has to go before you copy it */
  trail(i, P2) {
    const { show } = this, st = show.steps[i]; if (st.trail === false) return '';
    if (!st.way) { const N = 60; st.way = []; for (const h of ['L', 'R']) { if (typeof st.trail === 'string' && st.trail !== h) continue; const P = [], f = st.lead && st.lead.h === h ? st.lead.f : null; let len = 0; for (let j = 0; j <= N; j++) { const q = Math.min(st.t0 + (st.t1 - st.t0) * j / N, st.t1 - .01); if (!show.ch[h + 'v'].at(q)) { if (P.length) break; continue; } const p = f ? f(show.mk(q, null)) : show.tip(h, q), l = P[P.length - 1]; if (l) { const d = l.distanceTo(p); if (d < .05) continue; len += d; } P.push(p); } if (len > .45) st.way.push({ h, P }); } }
    let o = ''; for (const { h, P } of st.way) { const Q = P.map(P2).filter(Boolean); if (Q.length < 2) continue; const e = Q[Q.length - 1]; let k = Q.length - 2; while (k > 0 && Math.hypot(e[0] - Q[k][0], e[1] - Q[k][1]) < 14) k--; const dx = e[0] - Q[k][0], dy = e[1] - Q[k][1], l = Math.hypot(dx, dy); if (l < 5) continue; const ux = dx / l, uy = dy / l, c = h === 'L' ? '#1f6fc4' : '#e0391f', d = 'M' + Q.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), a = `M${(e[0] + ux * 9).toFixed(1)} ${(e[1] + uy * 9).toFixed(1)}L${(e[0] - ux * 7 - uy * 8).toFixed(1)} ${(e[1] - uy * 7 + ux * 8).toFixed(1)}L${(e[0] - ux * 7 + uy * 8).toFixed(1)} ${(e[1] - uy * 7 - ux * 8).toFixed(1)}Z`;
      o += `<path d="${d}" stroke="#fff" stroke-opacity=".75" stroke-width="7"/><path d="${d}" stroke="${c}" stroke-width="4" stroke-dasharray=".1 8.5"/><path d="${a}" fill="${c}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`; }
    return o;
  },
  dials(flip) {
    const { show, t } = this, sg = flip ? -1 : 1; this.dial.classList.toggle('flip', flip);
    for (const h of ['L', 'R']) {
      const e = this.dial.querySelector('.d' + h), k = show.ch[h + 'v'].at(t) ? show.ch[h + 'k'].at(t) : null; if (!k || !jawed(k)) { e.hidden = true; continue; } e.hidden = false;
      const r = show.grip(h, t).roll, w = (show.grip(h, Math.min(show.dur, t + .12)).roll - r) / .12, a = (((r % 360) + 540) % 360 - 180) * sg, on = Math.abs(w) > 25;
      e.firstChild.style.transform = `rotate(${-a}deg)`; const txt = (on ? (w * sg > 0 ? '\u21ba ' : '\u21bb ') : '') + Math.round(a) + '\u00b0'; if (e.lastChild.textContent !== txt) e.lastChild.textContent = txt; e.classList.toggle('on', on);
    }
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
