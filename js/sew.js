/* LAPCRAFT: needle, thread and knot choreography shared by every suturing lesson.
   The knot follows the taught sequence (FLS task 5, Szabo and Berci, Edinburgh standard knot):
   hand the needle over, lay the long end in a C, the empty instrument goes into the C and stays still,
   the hand with the long end carries it over the jaws, round in front of the tip and back underneath,
   both go to the tail together, the tail is pulled back through, both ends are pulled apart low and level.
   Two shafts can never pass through each other, so the wrapping hand goes round the TIP of the other one.
   While it ties, a hand holds the needle by its front third: the point stays close to the jaws and the eye leads
   the thread round the other instrument, so the needle works as a short wand (seen in every knot of the reference film, see MOVES.md). */
'use strict';
const NR = .83, SILK = 0x1f2a44, Z0 = -1.4, UP = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), FLAT = 78 * Math.PI / 180, TURN = 3.2, TILT = 28 * Math.PI / 180, THR = .034;   // FLAT: how flat a needle lies on a soft pad. TURN: the fastest a held needle is turned, in radians a second. TILT: the most a needle leans back when it bites (flatter than that it skims along the surface instead of going in). THR: half the thickness of the thread
const nPt = a => V(NR * Math.cos(a), NR * Math.sin(a), 0), SW = [-NR, 0, 0];           // 0 = needle tip, PI = where the thread joins
const mid = (a, b, k = 0) => { const m = a.clone().lerp(b, .5); m.y += k; return m; };
const PH0 = -35;                                                                         // where the wrapping hand starts on its circle, in degrees
/* How the needle sits in space (this is what makes the pictures true to a real box):
   - Jaws hold the wire between their flat faces, across the jaws. The engine turns the jaws to do so (engine.js, solve).
   - A shaft can only roll round itself and swing in its port. So a needle that is driven by rolling the wrist must stand square to the shaft:
     its plane leans back, towards the hand holes, by about the same angle as the shaft comes down. tilt = that lean, yaw = which way the stitch runs,
     rz = how far the needle has turned in its own plane. ori(tilt, yaw, rz) is that pose.
   - On the pad the needle lies almost flat. Picked up, it is flat in the jaws too, and the other instrument pushes its point until it is square.
   - Every change of pose goes the short way round, as one turn of a stiff thing (rotTo). */
const R0 = q => V(0, NR + .3, 0).applyAxisAngle(XAX, q.tilt).applyAxisAngle(UP, q.yaw).add(q.C);   // top of the arrow that shows the roll
class Sew {
  constructor(s, o = {}) {
    this.s = s; this.free = !!o.free; this.la = deg(130); this.hold = null; this.marks = 0;
    /* where the hands go during a throw, as offsets from the knot. The first number is mirrored for the other hand.
       wrap: tip of the empty instrument while it is being wrapped. wait: the same instrument before it enters the C. through: both hands after the tail is caught. tight: both hands at the end of the pull.
       tail: where the short end lies afterwards. A lesson with little room (a cup, a deep hole) gives its own numbers */
    this.P = Object.assign({ wrap: [.35, 1.5, -.35], wait: [-2.1, 2.9, 1.2], through: [[-1, .9, 1], [2, 1.3, 1]], tight: [[-2.4, .5, .4], [2.9, .9, .3]], tail: [-2, .06, .45], away: [-2, 2, .7] }, o.P);
    const g = new THREE.Group(), nm = mat(0xe8edf1, { roughness: .22, metalness: .55 });
    /* the part of the needle that is inside the tissue is drawn hatched (engine.js, shade), so you can follow the point from the way in to the way out.
       The gold band marks where the needle is held to drive it: two thirds of the way back from the point */
    if (!this.free) { const arc = (a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => nPt(a0 + (a1 - a0) * i / n)); g.add(shade(tubeOf(arc(0, deg(26), 8), .005, nm, .04, 14, 8), 0xffffff, .95)); g.add(shade(tubeOf(arc(deg(25), PI, 22), .04, nm, .045, 40, 8), 0xffffff, .95)); g.add(shade(tubeOf(arc(deg(121), deg(137), 4), .051, mat(0xe2a917, { roughness: .3, metalness: .5 }), .051, 8, 8), 0xe2a917, .95)); }
    /* how jaws must hold it: the wire lies across the jaws, between their flat faces. A bare thread end is held the same way */
    g.userData.grip = this.free ? { type: 'wire', tan: () => [1, 0, 0], w: .09, bite: .22 } : { type: 'wire', tan: L => { const a = Math.atan2(L.y, L.x); return [-Math.sin(a), Math.cos(a), 0]; }, w: .1, bite: .22 };
    const y0 = this.y0 = o.y ?? 1.4, rest = (o.rest || [1.9, y0 + .12, Z0 + 1.6]).slice(); this.lying = !this.free && rest[1] - y0 < .5 && rest[1] - y0 > -1.2; if (this.lying) rest[1] += .09;
    this.o = s.obj('needle', g, rest, [0, 0, 0, 1]); this.o.quat = true; this.rest(this.free ? this.ori(0, 0, 0) : this.lying ? this.ori(-FLAT, 0, deg(185)) : this.ori(this.lean(V(...rest)), 0, deg(200)));
    this.sw = c => c.obj('needle', this.free ? [0, 0, 0] : SW); this.base = o.tail || [V(4.6, .06, Z0 + 3.4), V(3.6, .1, Z0 + 2.6)];
    s.rope('th', SILK, THR, this.fn(this.base), 150); s.rope('tl', SILK, THR, null); s.rope('off', SILK, THR, null);
    /* where the needle goes in (red dot) and where it comes out (blue ring), shown from the moment the needle is aimed until the thread is through */
    this.io = []; const spot = (k, draw) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: once('io' + k, () => tex(96, 96, draw)), depthTest: false, depthWrite: false, transparent: true })); m.scale.setScalar(.36); m.renderOrder = 8; m.visible = false; m.raycast = () => {}; s.root.add(m); return m; }, disc = (g, r, c) => { g.beginPath(); g.arc(48, 48, r, 0, 7); g.fillStyle = c; g.fill(); };
    const sin = spot('in', g => { disc(g, 44, '#ffffff'); disc(g, 36, '#e0281c'); disc(g, 9, '#ffffff'); }), sout = spot('out', g => { disc(g, 44, '#ffffff'); disc(g, 36, '#1f5fd0'); disc(g, 22, '#ffffff'); });
    s.ticks.push(c => { let k = null; for (const q of this.io) if (c.t >= q.t0 && c.t < q.t1) k = q; sin.visible = sout.visible = !!k; if (k) { sin.position.copy(k.E(c)); sout.position.copy(k.X(c)); } });
  }
  /* mark the way in and the way out of the bite that is aimed now. They go away when the thread has followed the needle through (through), or when the next thing starts.
     o.E, o.X = the two places as functions of the moment, for tissue that moves. o.tin, o.tout = other words than In and Out */
  mark2(q, o = {}) { const s = this.s, E0 = this.loc3(q, q.dx, .05), X0 = this.loc3(q, -q.dx, .05), d = V(E0.x - X0.x, 0, E0.z - X0.z).normalize(), E = o.E || (() => E0), X = o.X || (() => X0); this.unmark();
    const k = { t0: s.t, t1: Infinity, E, X, L: [] }; this.io.push(k); for (const [txt, p, g] of [[o.tin || 'In', E, 1], [o.tout || 'Out', X, -1]]) { s.label(txt, c => p(c).clone(), undefined, [g * d.x * .12, g * d.z * .1 - .07]); const l = s.labels[s.labels.length - 1]; l.t1 = Infinity; k.L.push(l); } return this; }
  unmark() { const k = this.io[this.io.length - 1]; if (k && k.t1 === Infinity) { k.t1 = this.s.t; for (const l of k.L) l.t1 = this.s.t; } return this; }
  /* a pin with a few words on the needle, the first time something is done in a lesson */
  say(key, text, at, pin, d = 2.6) { if (this.said && this.said[key]) return; (this.said = this.said || {})[key] = 1; this.s.label(text, at, d, pin); }
  /* ---------- pose of the needle ---------- */
  ori(tilt, yaw, rz) { return new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, yaw, rz, 'YXZ')); }
  cur(t = this.s.t) { return this.s.q(this.o, t); }
  /* the pose it starts in. mirror = turned over, point to the other side (for the other hand) */
  rest(Q, mirror) { if (mirror) Q = this.ori(FLAT, PI, deg(185)); this.o.r.k = [{ t: 0, v: [Q.x, Q.y, Q.z, Q.w], lin: 0 }]; return this; }
  key(t0, t1, q) { const k = this.o.r.k, l = k[k.length - 1].v; let v = [q.x, q.y, q.z, q.w]; if (v[0] * l[0] + v[1] * l[1] + v[2] * l[2] + v[3] * l[3] < 0) v = v.map(x => -x); this.o.r.to(t0, t1, v, true); }
  /* turn the needle to the pose Q in d seconds, the short way round */
  rotTo(Q, d = 1, n = 8) { const s = this.s, Q0 = this.cur(), T = s.t; d = Math.max(d * s.k, Q0.angleTo(Q) / TURN); for (let i = 1; i <= n; i++) this.key(T + d * (i - 1) / n, T + d * i / n, Q0.clone().slerp(Q, smooth(i / n))); s.t = T + d; return this; }
  /* 1 = the viewer sees the side on which the body runs anticlockwise from the point. -1 = the needle has been turned over */
  side(t) { const n = V(0, 0, 1).applyQuaternion(this.cur(t)); return n.y + n.z >= 0 ? 1 : -1; }
  /* how far a needle leans back to be square to a shaft that comes from the hand holes to the point K */
  lean(K) { const a = PORT.L.clone().add(PORT.R).multiplyScalar(.5).sub(K).normalize(); return -Math.atan2(a.y, Math.max(.2, a.z)); }
  /* the same for one hand h and a stitch that runs along yaw. The more the stitch runs along the shaft, the less square the needle can be: then it leans as far as a bite allows */
  sq(h, p, yaw = 0) { const a = PORT[h].clone().sub(p).normalize(), c = a.x * Math.sin(yaw) + a.z * Math.cos(yaw); return -Math.sign(c || 1) * Math.min(TILT, Math.atan2(a.y, Math.abs(c))); }
  /* the pose between stitches: leaning back over K, facing the camera, turned rz in its own plane. A needle that was turned over stays turned over */
  face(K, rz) { if (this.free) return this.ori(0, 0, rz); const f = this.side(); return this.ori(f * this.lean(K), f > 0 ? 0 : PI, rz); }
  /* last points of the long end: the needle's eye, or for a bare thread the jaws that hold it and then its free end */
  ends(c) { const a = this.sw(c); if (!this.free) return [a]; const by = this.s.holdAt(this.o, c.t).by; return by && c[by].distanceTo(a) > .05 ? [c[by].clone(), a] : [a]; }
  /* the long end from where it comes into view to the eye. A thread that comes up from the floor climbs over the edge of the pad and then lies on it */
  /* where the thread comes from the floor up to a point on the pad, it first climbs to the height of the pad and then lies on it: it does not run through the pad */
  climb(base) { const y = this.y0, B = []; base.forEach((p, i) => { B.push(p); const q = base[i + 1]; if (q && p.y < y - .3 && q.y > y - .12 && q.y < y + .4 && Math.hypot(q.x - p.x, q.z - p.z) > .9) { const k = p.clone().lerp(q, .3), m = p.clone().lerp(q, .64); k.y = m.y = y + .075; B.push(k, m); } }); return B; }
  /* the thread along base and on to the end points e (the eye of the needle, or any place it runs to) */
  run(base, e) { const y = this.y0, a = e[0], b = base[base.length - 1], d = a.distanceTo(b), P = base.map(p => p.clone()), sag = Math.min(.5, d * .1);
    if (b.y < y - .3 && a.y > y - .1) { const k = b.clone().lerp(a, .32); k.y = y + .07; const m = k.clone().lerp(a, .5); m.y = Math.max(y + .06, m.y - sag); P.push(k, m); }
    /* slack hangs down, but it cannot hang into the pad: over the pad it lies on the surface */
    else if (d > .12) { const m = mid(b, a, -sag); if (b.y > y - .12 && a.y > y - .12) { m.y = Math.max(m.y, y + .075); if (d > 1.2) { const m1 = b.clone().lerp(a, .22), m2 = b.clone().lerp(a, .78); m1.y = Math.max(m1.y - sag * .6, y + .075); m2.y = Math.max(m2.y - sag * .6, y + .075); P.push(m1, m, m2); } else P.push(m); } else { m.y = Math.max(m.y, .05); P.push(m); } }   /* and never under the floor of the box */
    return [...P, ...e]; }
  fn(base) { const B = this.climb(base); return c => this.run(B, this.ends(c)); }
  set(base, d = .4) { this.base = base; this.s.shape('th', this.fn(base), d); return this; }
  setAt(t, base, d = .3) { this.base = base; this.s.ropes.find(r => r.name === 'th').k.push({ t, t1: t + d, fn: this.fn(base) }); }
  /* a point to hold: on the needle at angle a, or on a bare thread a cm from its end */
  loc(a) { return this.free ? V(a, 0, 0) : nPt(a); }
  gp(a) { const s = this.s; return this.loc(a).applyQuaternion(s.q(this.o, s.t)).add(s.posOf(this.o)); }
  near(th) { return th; }
  /* pick the needle up at local angle a. From the pad it comes up flat in the jaws and is then set square (raw = leave it as it is) */
  take(h, a = deg(130), d = .8, raw) {
    const s = this.s, f = this.hold, lie = this.lying && !f; s.jaw(h, .7, .2); const g = this.gp(a);
    if (lie) { s.move(h, g.clone().add(V(SG[h] * .15, .9, .25)), d * .8); s.move(h, g, d * .5); } else s.move(h, g, d);
    s.jaw(h, .06, .25); s.attach(h, 'needle', this.loc(a), lie ? .12 : (!f && g.y - this.y0 < .3 && g.y - this.y0 > -.2) ? .1 : undefined); this.la = a; this.hold = h; if (f && f !== h) s.jaw(f, .6, .2);   /* from the pad it is taken with the tips of the jaws */
    if (!this.free && a > deg(105) && a < deg(145)) this.say('grip', 'Hold at the gold band: two thirds back from the point', c => c.obj('needle', nPt(a).toArray()), [SG[h] * .16, -.13], 3.2);
    if (lie) { this.lying = false; if (!raw) this.square(h, Math.min(1, d + .1)); } return this;
  }
  /* the lesson starts with the needle already loaded in hand h: held at a, standing as it would to bite at K. Nothing hangs in the air waiting to be taken */
  held(h, a = deg(130), K) { const s = this.s; if (K) this.rest(this.ori(this.sq(h, K, h === 'L' ? PI : 0), h === 'L' ? PI : 0, deg(330))); const g = this.gp(a); s.ch[h].k[0].v = g.toArray(); s.ch[h + 'j'].k[0].v = .06; s.attach(h, 'needle', this.loc(a)); this.la = a; this.hold = h; this.lying = false; return this; }
  /* a small stopper knot on the far end of the thread: it follows that end and stops at the tissue */
  stopper() { const s = this.s, r = s.ropes.find(o => o.name === 'th'), b = ball(.075, mat(SILK), [0, 0, 0], s.root); b.castShadow = false; s.ticks.push(c => { const P = r.tube.mesh.visible && s.ropeAt(r, c); b.visible = !!P; if (P) b.position.copy(P[0]); }); return this; }
  /* lift a needle that lies flat in the jaws; the other instrument pushes its point until the needle stands square to the shaft */
  square(h, d = 1) {
    const s = this.s, O = other(h), p = s.tip(h), up = V(p.x * .75, p.y + 1.5, p.z - .4); s.move(h, up, .7 * d);
    const Q0 = this.cur(), e = new THREE.Euler().setFromQuaternion(Q0, 'YXZ'), Q1 = this.ori(this.sq(h, up, e.y), e.y, e.z); if (!s.ch[O + 'v'].at(s.t) || !jawed(s.ch[O + 'k'].at(s.t))) return this.rotTo(Q1, .8 * d);
    const back = s.tip(O), ap = this.pushAt(O, this.la, [Q0, Q1]); if (ap === null) return this.rotTo(Q1, .8 * d); const off = V(-SG[h] * .1, .14, .05), at = Q => nPt(ap).sub(nPt(this.la)).applyQuaternion(Q).add(up).add(off);
    s.jaw(O, 0, .2); s.move(O, at(Q0).add(V(-SG[h] * .5, .6, .3)), .7 * d); s.move(O, at(Q0), .35 * d);
    const T = s.t, n = 8, dd = .9 * d * s.k; for (let i = 1; i <= n; i++) { const q = Q0.clone().slerp(Q1, smooth(i / n)), A = T + dd * (i - 1) / n, B = T + dd * i / n; this.key(A, B, q); s.ch[O].to(A, B, at(q).toArray(), true); } s.t = T + dd;
    { const la = this.la; this.say('sq', 'Needle square to the jaws, like a letter T', c => c.obj('needle', nPt(la).toArray()), [SG[h] * .18, -.2], 3); } s.wait(.15); s.move(O, back, .7 * d); return this;
  }
  pose(p) { const dx = p.dx ?? .5, h = Math.sqrt(NR * NR - dx * dx), H = p.H || 'R', yaw = (p.yaw || 0) + (H === 'L' ? PI : 0), at = V(...p.at), tilt = this.free ? 0 : p.tilt ?? this.sq(H, at, yaw), up = V(0, 1, 0).applyAxisAngle(XAX, tilt).applyAxisAngle(UP, yaw); return { dx, h, H, far: p.far, O: other(H), g: H === 'R' ? 1 : -1, yaw, tilt, up, at, C: at.clone().addScaledVector(up, h), e: 2 * PI - Math.atan2(h, dx), x: PI + Math.atan2(h, dx) }; }
  pt(C, yaw, a, tilt = this.q ? this.q.tilt : 0) { return nPt(a).applyAxisAngle(XAX, tilt).applyAxisAngle(UP, yaw).add(C); }
  loc3(q, x, y) { return V(x, y, 0).applyAxisAngle(XAX, q.tilt).applyAxisAngle(UP, q.yaw).add(q.at); }
  /* where the other instrument O pushes a needle that is held at a: the part of the needle that stays on O's own side in all the poses Qs, so the two shafts never cross */
  pushAt(O, a, Qs) { let best = null, score = .25; for (const ap of [deg(4), deg(30), deg(150), deg(176)]) { if (Math.abs(ap - a) < deg(80)) continue; const sc = Math.min(...Qs.map(Q => SG[O] * nPt(ap).sub(nPt(a)).applyQuaternion(Q).x)); if (sc > score) { score = sc; best = ap; } } return best; }   // null: no part of it is in reach without crossing
  /* turn the needle over while one hand holds it: the jaws ease, the wire rolls between their faces like the pin of a hinge, and the other
     instrument pushes the body over, past the tip of the jaws. This is the only way a held needle can change from forehand to backhand */
  swing(h, d = 1.1) {
    const s = this.s, O = other(h), Q0 = this.cur(), la = this.la, G = s.tip(h), a = PORT[h].clone().sub(G).normalize(), t = V(-Math.sin(la), Math.cos(la), 0).applyQuaternion(Q0), c = nPt(la).multiplyScalar(-1 / NR).applyQuaternion(Q0);
    const sg = t.clone().cross(c).dot(a) < 0 ? 1 : -1, Qa = u => new THREE.Quaternion().setFromAxisAngle(t, sg * PI * u).multiply(Q0), ap = this.pushAt(O, la, [Q0, Qa(.5), Qa(1)]), at = Q => nPt(ap).sub(nPt(la)).applyQuaternion(Q).add(G).add(V(SG[O] * .08, .12, 0));
    const help = ap !== null && jawed(s.ch[O + 'k'].at(s.t)) && s.ch[O + 'v'].at(s.t); if (help) { s.jaw(O, 0, .2); s.move(O, at(Q0).add(V(SG[O] * .5, .5, .3)), .8); s.move(O, at(Q0), .3); }
    const T = s.t, n = 12, dd = Math.max(d * s.k, PI / TURN); for (let i = 1; i <= n; i++) { const q = Qa(smooth(i / n)), A = T + dd * (i - 1) / n, B = T + dd * i / n; this.key(A, B, q); if (help) s.ch[O].to(A, B, at(q).toArray(), true); } s.t = T + dd; return this;
  }
  /* bring the needle over the entry, square to the stitch. If its plane has to change by more than a little, it cannot do so in shut jaws:
     the jaws ease, the other instrument pushes the point round, the jaws lock again. If it has to be turned over, it is swung over first (swing) */
  aim(p) {
    const s = this.s, q = this.q = this.pose(p), a = this.la; this.span(q, a); if (!p.quiet) this.mark2(q, p.io);
    const C = q.C.clone().add(V(q.g * .5, 1.5, .1)), Q1 = this.ori(q.tilt, q.yaw, q.th0), nz = Q => V(0, 0, 1).applyQuaternion(Q), G = this.pt(C, q.yaw, q.th0 + a); let Q0 = this.cur();
    const wait = () => { s.jaw(q.O, .5); s.move(q.O, q.at.clone().add(V(-q.g * (p.far ?? 1.5), p.far ? 1.7 : 1.1, .6)), 1); };   /* the other hand waits at the exit, close and low, ready to catch the point (film 2, see MOVES.md) */
    if (nz(Q0).angleTo(nz(Q1)) < deg(14) || !jawed(s.ch[q.O + 'k'].at(s.t))) { s.par(() => s.move(q.H, G, 1.2), () => this.rotTo(Q1, 1.1), wait); return this; }
    s.move(q.H, G, 1.1); if (nz(Q0).dot(nz(Q1)) < 0) { this.swing(q.H); Q0 = this.cur(); }
    if (nz(Q0).angleTo(nz(Q1)) < deg(14)) { s.par(() => this.rotTo(Q1, 1), wait); return this; }
    const ap = this.pushAt(q.O, a, [Q0, Q1]); if (ap === null) { s.par(() => this.rotTo(Q1, 1.1), wait); return this; }
    const off = V(-q.g * .1, .1, .08), at = Q => nPt(ap).sub(nPt(a)).applyQuaternion(Q).add(G).add(off); s.jaw(q.O, 0, .2); s.move(q.O, at(Q0).add(V(-q.g * .4, .5, .3)), .7); s.move(q.O, at(Q0), .3);
    const T = s.t, n = 10, dd = Math.max(clamp(Q0.angleTo(Q1) / 2.2, .8, 1.5) * s.k, Q0.angleTo(Q1) / TURN); for (let i = 1; i <= n; i++) { const k = Q0.clone().slerp(Q1, smooth(i / n)), A = T + dd * (i - 1) / n, B = T + dd * i / n; this.key(A, B, k); s.ch[q.O].to(A, B, at(k).toArray(), true); } s.t = T + dd;
    s.wait(.1); wait(); return this;
  }
  /* the bite in numbers. arc = how much of the needle is under the surface at once. The needle is driven until the jaws that hold it are almost on the way in:
     by then em of it has come out on the other side, and that is the part the other hand takes */
  span(q, la = this.la) { q.arc = 2 * Math.asin(Math.min(.98, q.dx / NR)); q.em = clamp(la - q.arc - deg(24), deg(12), deg(34)); q.th0 = q.e + deg(10); q.thm = q.x - q.em; return q; }
  enter(d = 1) { const q = this.q; this.s.move(q.H, this.pt(q.C, q.yaw, q.th0 + this.la), d); return this; }
  /* the needle runs along its own curve: it turns in its plane round its centre, and the hand that holds it goes round with it */
  turn(h, t0, t1, a, d) { const s = this.s, q = this.q, n = 16, T = s.t; d = Math.max(d * s.k, Math.abs(t1 - t0) / TURN); for (let i = 1; i <= n; i++) { const th = t0 + (t1 - t0) * smooth(i / n), A = T + d * (i - 1) / n, B = T + d * i / n; this.key(A, B, this.ori(q.tilt, q.yaw, th)); s.ch[h].to(A, B, this.pt(q.C, q.yaw, th + a).toArray(), true); } s.t = T + d; return this; }
  /* a yellow arrow shows the way the point takes: round the centre of the needle, from the way in to the way out. The hand does this by rolling, not by pushing */
  arrow(q, t0, t1) { const s = this.s, a0 = q.th0 + deg(4), a1 = q.thm - deg(26), R = NR + .3, P = Array.from({ length: 17 }, (_, i) => { const a = a0 + (a1 - a0) * i / 16; return V(R * Math.cos(a), R * Math.sin(a), 0).applyAxisAngle(XAX, q.tilt).applyAxisAngle(UP, q.yaw).add(q.C); }), m = new THREE.MeshBasicMaterial({ color: 0xffc72e, depthTest: false, depthWrite: false, transparent: true, opacity: .95 }), g = new THREE.Group(), tb = tubeOf(P, .04, m, .04, 32, 6), cn = new THREE.Mesh(new THREE.ConeGeometry(.13, .34, 12), m);
    cn.position.copy(P[16]); cn.quaternion.setFromUnitVectors(V(0, 1, 0), P[16].clone().sub(P[15]).normalize()); g.add(tb, cn); g.traverse(o => { o.castShadow = false; o.renderOrder = 7; o.frustumCulled = false; o.raycast = () => {}; }); g.visible = false; s.root.add(g); s.ticks.push(c => { g.visible = c.t >= t0 && c.t < t1; }); }
  drive(d = 2.2) { const q = this.q, s = this.s, t0 = s.t - .6; this.say('roll', 'Roll the wrist: the point follows the curve of the needle', () => R0(q), [-q.g * .02, -.22], 3.4); this.turn(q.H, q.th0, q.thm, this.la, d); this.arrow(q, t0, s.t + .3); return this; }
  receive(d = .7) { const s = this.s, q = this.q, a = clamp((q.em ?? deg(14)) * .45, deg(6), deg(16)), g = this.pt(q.C, q.yaw, q.thm + a); s.move(q.O, g.clone().add(V(-q.g * .35, .3, .1)), d * .7); s.move(q.O, g, d * .45); s.jaw(q.O, .05, .25); s.wait(.1); s.attach(q.O, 'needle', this.loc(a), .1); this.la = a; this.hold = q.O; s.jaw(q.H, .7, .2); s.move(q.H, q.at.clone().add(q.far ? V(q.g * 2, 1.6, .5) : V(q.g * 1.35, .75, .55)), .6); return this; }   /* the needle hand lets go and stays low beside the entry: it steadies the tissue while the other hand draws the needle out */
  /* thread follows the needle through the tissue */
  through(lead, d = 1.4) { const s = this.s, q = this.q, L = (lead || this.base).map(p => p.clone()), T = s.t, tr = a => this.pt(q.C, q.yaw, a, q.tilt), arc = Array.from({ length: 7 }, (_, i) => tr(q.e + (q.x - q.e) * i / 6));
    /* the needle is drawn out along its own curve until its eye is all but out. The thread is fixed to the eye, so it goes where the eye goes:
       down the way in, along the track the needle made, and up the way out. Nothing jumps: the thread is where the needle has been */
    const end = q.x - PI + deg(7), B = this.climb(L), Qi = this.ori(q.tilt, q.yaw, 0).invert(), lo = q.x - deg(50);
    const eye = c => { const v = this.sw(c).sub(q.C).applyQuaternion(Qi); let a = Math.atan2(v.y, v.x); a += 2 * PI * Math.ceil((lo - a) / (2 * PI)); return a; };
    const pass = c => { const a = eye(c); if (a >= q.e - .01) return this.run(B, this.ends(c)); const P = this.run(B, [arc[0].clone()]), a1 = Math.max(a, q.x), n = Math.max(1, Math.ceil((q.e - a1) / deg(15))); for (let i = 1; i <= n; i++) P.push(tr(q.e + (a1 - q.e) * i / n)); if (a < q.x) P.push(...this.ends(c)); return P; };
    const rope = s.ropes.find(r => r.name === 'th'), uIn = clamp((q.thm - (q.e - PI)) / Math.max(.2, q.thm - end), .1, .9); rope.k.push({ t: T, t1: T + Math.max(.2, d * s.k * uIn * .8), fn: pass });
    this.turn(q.O, q.thm, end, this.la, d); this.E = arc[0].clone(); this.X = arc[6].clone(); this.E.y += .03; this.X.y += .03; this.base = [...L, ...arc]; rope.k.push({ t: s.t, t1: s.t + .02, fn: this.fn(this.base) }); this.arc = arc; this.unmark(); return this; }
  pull(to, base, d = 1.6) { const s = this.s; if (base) this.set(base, d); s.move(this.hold, to, d); return this; }
  /* whole stitch in one go */
  bite(p, lead, to, tight) { this.aim(p).enter().drive().receive().through(lead); return this.pull(to || V(...p.at).add(V(-this.q.g * 2.6, 2.8, .5)), tight, 1.2); }
  /* short tail left beside the entry, ready to tie */
  split(tip) { this.unmark(); tip = tip.clone(); tip.y = Math.max(tip.y, this.y0 + .2);   /* the cut end of a thread does not lie flat: it stands a little off the pad, which is what lets jaws take it without digging in */
    this.tip = tip; const E = this.E, X = this.X; this.s.t += .02; this.s.shape('tl', () => [E.clone(), mid(E, tip, .22), tip.clone()], .01); this.set([X], .01); this.first = true; return this; }

  /* ---------- hand the long end over ----------
     The two grips sit side by side, each on the side of its own hand, so the shafts never cross.
     A needle is taken at two thirds from its point, and between throws nearer its eye; a bare thread a little further from its end. */
  give(to, K, at) {
    const s = this.s, f = this.hold; this.unmark(); if (f === to) { if (!this.free && at === undefined && this.la < deg(100)) { this.give(other(to), K, this.la < deg(45) ? deg(72) : deg(18)); return this.give(to, K, deg(125)); } return this; }
    const sf = SG[f], st = SG[to], la = this.la, M = V(K.x, K.y + 2.3, K.z + 1.7); let a, Q, half;
    if (this.free) { a = la > .4 ? .1 : .75; Q = this.ori(0, 0, (a > la) === (to === 'R') ? 0 : PI); half = Math.abs(a - la) / 2; }
    /* the line from the old grip to the new one lies level, the new grip on the side of the hand that takes */
    else { a = at ?? (la < deg(80) || la > deg(140) ? deg(120) : deg(160)); const c = nPt(a).sub(nPt(la)); Q = this.face(M, (st * this.side() > 0 ? 0 : PI) - Math.atan2(c.y, c.x)); half = c.length() / 2; }
    half = Math.max(half, .32);
    s.par(() => this.rotTo(Q, 1), () => s.move(f, [M.x + sf * half, M.y, M.z], 1), () => { s.jaw(to, .7, .3); s.move(to, [M.x + st * (half + 1.5), M.y + .5, M.z + .3], .9); });
    s.move(to, this.gp(a), .6); s.jaw(to, .06, .25); s.wait(.12); s.attach(to, 'needle', this.loc(a)); this.la = a; this.hold = to; s.jaw(f, .7, .25); s.move(f, [M.x + sf * 2.1, M.y + .4, M.z + .2], .55); return this;
  }

  /* hand-over before a throw: the new hand takes the needle by its front third, just beside the other grip. The eye then leads the thread */
  tgive(to, K) { if (this.free || this.hold === to) return this.free ? this.give(to, K) : this; return this.give(to, K, this.la > deg(42) ? deg(20) : deg(65)); }

  /* make sure hand h holds the needle two thirds back, ready to drive. If it holds the point, the other hand helps it to change its grip */
  load(h, K) { if (this.hold === h && this.la < 1) { this.give(other(h), K, deg(70)); return this.give(h, K, deg(125)); } return this.give(h, K); }

  /* ---------- one throw ---------- */
  /* frame of the instrument that gets wrapped: O on its jaws, a along its shaft, er towards the other hand, en = over */
  wf(tip, W, sg = 1) { const a = PORT[W].clone().sub(tip).normalize(), er = PORT[other(W)].clone().sub(tip); er.addScaledVector(a, -er.dot(a)).normalize(); const en = a.clone().cross(er); if (en.y < 0) en.negate(); if (sg < 0) en.negate(); const sn = clamp(a.clone().cross(PORT[other(W)].clone().sub(tip).normalize()).length(), .25, 1); return { O: tip.clone().addScaledVector(a, .8), a, er, en, dip: .78 + .7 / sn }; }
  /* the wrapping hand on its circle. 0 = own side, 90 = over the jaws, 180 = far side, 270 = under.
     On the far side it is in front of the other tip, because a shaft cannot go through a shaft */
  wp(F, ph) { const p = ph * PI / 180, k = Math.abs((((ph % 360) + 360) % 360) - 180), w = smooth(clamp((90 - k) / 50, 0, 1)); return F.O.clone().addScaledVector(F.er, .3 + .7 * Math.cos(p)).addScaledVector(F.en, Math.sin(p)).addScaledVector(F.a, -.35 - F.dip * w); }
  /* ---------- the long end while it is looped ----------
     What the three reference films show (MOVES.md, part 4): the hand with the long end lifts it and comes back towards the knot, so the thread
     stands in the air as a wide C, almost an O, on that hand's own side. It does not lie in a flat U on the pad. The other jaws pass through
     the O, and the O becomes a loose ring round them.
     So the thread is drawn as ONE piece of fixed length from the tissue to the hand:
       tissue -> free arc that holds the slack (a part of a circle) -> round the jaws, from where it first touches them to where it leaves -> hand.
     Where it touches is worked out as for a string round a peg: nothing lies on the jaws until the hand has gone far enough round them.
     The length is fitted once to the whole throw (fit), so the O shrinks by exactly what the wraps take up, and a loop can never appear from nowhere. */
  /* a part of a circle from a to b that is s long, bulging towards dir. Returns the points between a and b */
  bow(a, b, s, dir, n = 10) {
    const ch = b.clone().sub(a), d = ch.length(); if (d < 1e-4 || s < d * 1.004) return [];
    ch.multiplyScalar(1 / d); const nn = dir.clone().addScaledVector(ch, -dir.dot(ch)); if (nn.lengthSq() < 1e-6) nn.set(0, 1, 0).addScaledVector(ch, -ch.y); nn.normalize();
    const f = th => Math.sin(th / 2) / (th / 2) - d / s; let lo = 1e-3, hi = 5.2; if (f(hi) > 0) lo = hi; else for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    const R = d / (2 * Math.sin(lo / 2)), cen = a.clone().lerp(b, .5).addScaledVector(nn, -R * Math.cos(lo / 2)), P = [];
    for (let i = 1; i < n; i++) { const ph = -lo / 2 + lo * i / n; P.push(cen.clone().addScaledVector(ch, R * Math.sin(ph)).addScaledVector(nn, R * Math.cos(ph))); }
    return P;
  }
  /* the looped thread at the moment of c. Without Len it only says how much thread the tightest path needs */
  loopPts(c, q, Len) {
    const F = this.wf(c[q.W], q.W, q.sg), w = c.v('w'), e = this.ends(c), A = q.A, d1 = PI / 180, T = c.tool && c.tool[q.W], ax = T && T.axes(), r0 = .34;
    const pol = p => { const v = p.clone().sub(F.O), x = v.dot(F.er), y = v.dot(F.en); return [Math.atan2(y, x) / d1, Math.hypot(x, y)]; };
    let [tA, rA] = pol(A); tA += 360 * Math.round((PH0 - tA) / 360); const rE = pol(e[0])[1];
    /* a point of a loop round the real jaws: it follows the bend of curved jaws and widens when the jaws open inside it. dr = how loose the loop is */
    /* where along the jaws the loops sit: 1.15 cm behind the tip, each turn a little nearer to it. But a loop cannot lie on jaws that are not there:
       when the jaws are pulled back out of the thread (the one-port wrap, MOVES.md part 4), the loop hangs in the air in front of the tip, where the thread is */
    const zA = A.clone().sub(c[q.W]).dot(F.a), zE = e[0].clone().sub(c[q.W]).dot(F.a), s0 = Math.min(1.15, Math.max(zA, zE) + .7), air = smooth(clamp(-s0 / .8, 0, 1)) * .22;
    const on = (t, dr) => { const v = F.er.clone().multiplyScalar(Math.cos(t * d1)).addScaledVector(F.en, Math.sin(t * d1)), sa = s0 - .3 * (t - tA) / 360; dr += air; if (!T) return F.O.clone().addScaledVector(v, r0 + dr).addScaledVector(F.a, sa - .8);
      const g = T.girth(sa), rx = g.x + .16 + dr, ry = g.y + .16 + dr, vx = v.dot(ax.x), vy = v.dot(ax.y); return T.center(sa).addScaledVector(v, 1 / Math.sqrt(vx * vx / (rx * rx) + vy * vy / (ry * ry) + 1e-9)); };
    /* string round a peg: it lies on the jaws from c0 to c1, and only if c1 is past c0 */
    const c0 = tA + Math.acos(clamp(r0 / rA, 0, 1)) / d1, c1 = w - Math.acos(clamp(r0 / rE, 0, 1)) / d1, con = c1 - c0;
    const helix = dr => { const H = []; if (con > 0) for (let t = c0; ; t += 30) { if (t > c1 - 8) { H.push(on(c1, dr)); break; } H.push(on(t, dr)); } return H; };
    const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += P[i].distanceTo(P[i - 1]); return s; };
    let H = helix(0); const need = len([A, ...H, ...e]); if (Len === undefined) return need;
    /* the slack: first it all stands in the free arc (the O). Once the thread is well round the jaws it goes into the ring, which is then loose, as in the films */
    const slack = Math.max(0, Len - need), k = smooth(clamp((con - 60) / 200, 0, 1)), dr = con > 0 ? Math.min(.55, k * slack / Math.max(con * d1, 1.5)) : 0, rest = Math.max(0, slack - dr * Math.max(con, 0) * d1);
    if (dr > 0) H = helix(dr);
    const to = H[0] || e[0], B = this.bow(A, to, A.distanceTo(to) + rest, q.bd(F)); for (const p of B) p.y = Math.max(p.y, this.y0 + .06);
    return [A.clone(), ...B, ...H, ...e];
  }
  /* how long the looped thread is: as long as the tightest moment of this throw needs, plus enough for a loose ring */
  fit(q) {
    const s = this.s, r = s.ropes.find(o => o.name === 'th'), i = r.k.findIndex(k => k.fn === q.fn), t1 = i >= 0 && r.k[i + 1] ? r.k[i + 1].t : (s.dur || s.t); let all = 0, late = 0;   /* up to the moment the next shape of the thread begins (the pull) */
    for (let t = q.t0; t <= t1 + 1e-6; t += .05) { const n = this.loopPts(s.mk(t, null), q); all = Math.max(all, n); if (t >= q.t1) late = Math.max(late, n); }
    return Math.max(late + q.spare, Math.min(all, late + 1.2));
  }
  wrapLine(c, q) { if (q.Len === undefined) q.Len = this.fit(q); return this.loopPts(c, q, q.Len); }
  /* 1: the hand with the long end lifts it out to its own side and comes back towards the knot, so the thread stands in the air as a wide C on that side.
     The empty instrument then comes to the knot, its tip beside the C */
  cloop(K, sg = 1) {
    this.unmark(); const s = this.s, H = this.hold, W = other(H), x = SG[H], f = this.first, r = (a, b, c) => V(K.x + a, K.y + b, K.z + c), R = p => r(x * p[0], p[1], p[2]);
    /* needle held by its front third: turn it so the eye points down and across at the other instrument. lead = from the eye up to the jaws that hold the needle; the eye, not the jaws, then follows the taught path */
    const front = !this.free && this.la < deg(100), xs = x * (this.free ? 1 : this.side()), rz = this.free ? deg(x > 0 ? 240 : 300) : front ? deg(xs > 0 ? 45 : 135) - this.la / 2 : deg(xs > 0 ? 120 : 240) - this.la, Q = this.face(K, rz), lead = front ? nPt(this.la).sub(V(...SW)).applyQuaternion(Q) : V(0, 0, 0), hp = p => p.clone().add(lead), cw = front ? .8 : 1.3;
    /* the two meet half-way: the other instrument waits a little on its own side, so neither shaft has to lean out */
    const TW = R(this.P.wrap).addScaledVector(V(lead.x, 0, 0), -.5);
    const q = this.wq = { K, H, W, x, f, sg, r, R, TW, lead, hp, A: f ? this.X.clone() : K.clone(), D: f ? this.E.clone() : K.clone(), F: this.wf(TW, W, sg), spare: .8,
      /* which way the C bulges: to the side of the hand that holds the long end and a little towards the viewer. For an under wrap the slack hangs down instead, so the hand can take it under the jaws */
      bd: F => sg > 0 ? F.er.clone().add(V(0, .1, .45)) : F.er.clone().multiplyScalar(.35).add(V(0, -1, .2)) };
    s.num('w', PH0); s.val('w', PH0, .01); q.t0 = s.t; s.shape('th', q.fn = c => this.wrapLine(c, q), 1.5);   /* the slack shows as the hand comes back, not all at once */
    s.par(() => { s.move(H, hp(r(x * 1.9, 2.5, 1.1)), 1); s.move(H, hp(r(x * cw, 1.7, 2)), .9); }, () => this.rotTo(Q, 1), () => { s.jaw(W, 0, .25); s.move(W, R(this.P.wait), .8); });
    s.move(W, TW, 1); q.t1 = s.t; return this;
  }
  /* 2: over the jaws, round in front of the tip, back underneath. Once for a single throw, twice for a double */
  wraps(turns = 1) { const s = this.s, q = this.wq, more = q.sg < 0 ? 100 : 0, a1 = PH0 + 360 * turns + more;   /* an under wrap starts on the far side of the thread, so the hand comes a quarter turn further round before the thread lies on the jaws as a loop */
    s.move(q.H, q.hp(this.wp(q.F, PH0)), .6); s.path(q.H, u => q.hp(this.wp(q.F, PH0 + (a1 - PH0) * u)), (2.4 * turns + .4) * (1 + more / 360 / turns), Math.ceil(24 * turns * (1 + more / 360 / turns)), (u, a, b) => s.num('w').to(a, b, PH0 + (a1 - PH0) * u, true)); return this; }
  /* 3: both go to the tail together, so the loops stay on the jaws. The wrapped instrument takes the very end of the tail */
  reach() { const s = this.s, q = this.wq, tl = this.tip.clone(); let off = this.wp(q.F, PH0).sub(q.TW).add(V(0, .5, .3));
    /* with the needle as a wand the eye only has to stay near the loops: just beside the other jaws, on the side of its own hand, where no shaft is in the way */
    if (q.lead.lengthSq() > 0) off = V(q.x * .45, .75, .15); s.par(() => { s.jaw(q.W, .6, .3); s.move(q.W, tl.clone().add(V(0, .06, 0)), 1.1); s.jaw(q.W, .05, .3); }, () => s.move(q.H, q.hp(tl.clone().add(off)), 1.2)); s.shape('tl', c => [q.D.clone(), mid(q.D, c[q.W], .18), c[q.W].clone()], .01); return this; }
  /* 4: the tail comes back through the loops, then both ends are pulled apart, low and level, each to the other side */
  snug(close) {
    const s = this.s, q = this.wq, { K, H, W, x, f, r, R } = q, P = this.P, EH = f ? (H === 'R' ? this.E : this.X) : K, EW = f ? (H === 'R' ? this.X : this.E) : K;
    s.shape('th', c => { const e = this.ends(c); return [EW.clone(), K.clone(), mid(K, e[0], .04), ...e]; }, 1); s.shape('tl', c => [EH.clone(), K.clone(), mid(K, c[W]), c[W].clone()], 1);
    s.par(() => s.move(W, R(P.through[0]), 1), () => s.move(H, R(P.through[1]), 1));
    s.num('knot', 0); const kn = s.num('knot').at(s.t); s.par(() => s.move(W, R(P.tight[0]), 1.1), () => s.move(H, R(P.tight[1]), 1.1), () => { s.wait(.3); s.val('knot', f ? .8 : kn + .2, .7); }, () => { if (f && close) { s.wait(.2); close(); } }); s.wait(.3);
    if (f) { const E = this.E.clone(), X = this.X.clone(), n = 'st' + (this.nst = (this.nst || 0) + 1); s.rope(n, SILK, THR, null, 24); s.shape(n, () => [E.clone(), K.clone(), X.clone()], .01); }   /* the stitch stays visible under its knot */
    this.first = false; this.tip = R(P.tail); const nt = this.tip.clone(); s.shape('tl', () => [K.clone(), mid(K, nt, .2), nt.clone()], .4); s.jaw(W, .6, .2); s.move(W, R(P.away), .5); return this;
  }
  throw_(K, turns, sg = 1, close) { return this.cloop(K, sg).wraps(turns).reach().snug(close); }
  /* ---------- drill and slip knot, from the reference film (MOVES.md) ---------- */
  /* let the loop fall off again: the empty instrument backs out along its own way in, the thread goes back to a C */
  unwrap(d = .8) { const s = this.s, q = this.wq; s.par(() => s.move(q.W, q.R(this.P.wait), d), () => s.val('w', PH0, d * .8), () => s.move(q.H, q.hp(this.wp(q.F, PH0)), d * .8)); return this; }
  /* a knot that can slide. It sits h above the wound until the other jaws push it down */
  slipAt(K, h = .9) { const s = this.s, b = ball(.1, mat(SILK), [0, 0, 0]); b.visible = false; this.sk = { K: K.clone(), h }; s.obj('slipk', grp(b), [K.x, K.y + h, K.z]); s.num('sk', 0); s.ticks.push(c => { const v = c.v('sk'); b.visible = v > .02; b.scale.setScalar(.55 + .5 * v); }); return this; }
  /* one sliding half hitch: C, one wrap, tail back through, always with the same hand. Then the long end goes straight up and the tail stays low,
     so the hitch lies round a straight thread and can slide on it */
  hitch() {
    const s = this.s, k = this.sk, Kp = V(k.K.x, k.K.y + k.h, k.K.z), kc = c => c.obj('slipk', [0, 0, 0]); this.cloop(Kp).wraps(1).reach();
    const q = this.wq, { H, W, x, f } = q, E = (H === 'R' ? this.E : this.X).clone(), X = (H === 'R' ? this.X : this.E).clone(), up = (a, b, c) => V(Kp.x + x * a, Kp.y + b, Kp.z + c);
    if (f) { s.rope('lg', SILK, THR, null, 30); s.shape('lg', c => [E.clone(), kc(c), X.clone()], .5); }
    s.shape('th', c => { const e = this.ends(c), p = kc(c); return [p, mid(p, e[0], .04), ...e]; }, 1); s.shape('tl', c => { const p = kc(c); return [p, mid(p, c[W], .04), c[W].clone()]; }, 1);
    s.par(() => s.move(W, q.R(this.P.through[0]), 1), () => s.move(H, q.hp(up(.9, 1.5, .6)), 1));
    s.par(() => s.move(W, up(-1.5, -.3, .45), 1), () => s.move(H, q.hp(up(.08, 2.2, .15)), 1.1), () => { s.wait(.3); s.val('sk', f ? .6 : 1, .7); }); s.wait(.3);
    this.first = false; this.tip = V(k.K.x - x * 1.7, k.K.y - .08, k.K.z + .5); const tp = this.tip.clone(); s.move(W, tp.clone().add(V(0, .12, 0)), .7); s.shape('tl', c => [kc(c), mid(Kp, tp, .15), tp.clone()], .3); s.jaw(W, .6, .2); s.move(W, up(-2, 1.7, .8), .5); return this;
  }
  /* the hand with the long end holds it straight above the knot. The other jaws open a little, sit astride the thread and push the hitches down to the wound */
  push(close) {
    const s = this.s, k = this.sk, q = this.wq, { H, W, x } = q, K = k.K, y1 = K.y + k.h;
    s.par(() => s.move(H, q.hp(V(K.x + x * .05, y1 + 2.4, K.z + .1)), 1), () => { s.jaw(W, .38, .3); s.move(W, V(K.x - x * .1, y1 + 1, K.z + .3), .9); });
    s.move(W, V(K.x - x * .05, y1 + .36, K.z + .14), .6);
    s.par(() => s.move(W, V(K.x - x * .05, K.y + .32, K.z + .14), 1.4), () => s.slide('slipk', K.toArray(), 1.4), () => s.move(H, q.hp(V(K.x + x * .05, y1 + 2.8, K.z + .1)), 1.4), () => { if (close) { s.wait(.2); close(); } });
    s.wait(.5); const tp = this.tip = V(K.x - x * 1.7, K.y - .08, K.z + .5); s.shape('tl', c => [c.obj('slipk', [0, 0, 0]), mid(K, tp, .15), tp.clone()], .3);
    s.par(() => { s.move(W, V(K.x - x * 1.6, K.y + 1.7, K.z + .7), .7); s.jaw(W, 0, .2); }, () => s.move(H, q.hp(V(K.x + x * .6, K.y + 2.2, K.z + .5)), .7)); return this;
  }
  /* the same push on a knot that already lies on the wound */
  press(K, close) {
    const s = this.s, q = this.wq, H = this.hold, W = other(H), x = SG[H];
    s.par(() => s.move(H, q.hp(V(K.x + x * .05, K.y + 2.6, K.z + .1)), 1), () => { s.jaw(W, .38, .3); s.move(W, V(K.x - x * .1, K.y + 1.5, K.z + .3), .9); });
    s.par(() => s.move(W, V(K.x - x * .05, K.y + .32, K.z + .14), 1.2), () => { if (close) { s.wait(.2); close(); } }); s.wait(.5);
    s.par(() => { s.move(W, V(K.x - x * 1.6, K.y + 1.7, K.z + .7), .7); s.jaw(W, 0, .2); }, () => s.move(H, q.hp(V(K.x + x * .6, K.y + 2.2, K.z + .5)), .7)); return this;
  }
  knotAt(K) { const s = this.s, k = ball(.11, mat(SILK), [K.x, K.y, K.z], s.root); s.num('knot', 0); s.ticks.push(c => { const v = c.v('knot'); k.visible = v > .02; k.scale.set(1.1 * v, .8 * v, v); }); return this; }
  tie(K, throws = [2, 1, 1], close) { throws.forEach((n, i) => { this.tgive(i === 0 ? (this.X.x <= this.E.x ? 'R' : 'L') : other(this.hold), K); this.throw_(K, n, 1, close); }); return this; }
  /* swap one hand for scissors and cut both ends */
  cut(K) { const s = this.s, H = this.hold, W = other(H), x = W === 'L' ? -1 : 1; s.move(H, [K.x - x * 2.4, K.y + 1.7, K.z + .4], .6); s.swap(W, null); s.enter(W, 'scissors', [K.x + x * 2, K.y + 1.7, K.z + .6], 1.6); s.jaw(W, .7, .2); s.move(W, [K.x + x * .6, K.y + .28, K.z + .24], .7); s.jaw(W, 0, .2); s.shape('tl', () => [K.clone(), K.clone().add(V(x * .3, .15, .1)), K.clone().add(V(x * .55, .2, .2))], .15); s.jaw(W, .7, .2); s.move(W, [K.x - x * .2, K.y + 1, K.z + .4], .4); const q = K.clone().add(V(-x * .5, .4, .1)); s.move(W, q, .5); s.jaw(W, 0, .2); s.shape('th', () => [K.clone(), K.clone().add(V(-x * .25, .22, .05)), q.clone()], .1); s.shape('off', c => { const a = this.ends(c)[0]; return [q.clone().lerp(a, .55).add(V(0, -.4, .2)), q.clone().lerp(a, .8), ...this.ends(c)]; }, .01); s.par(() => s.move(H, [K.x - x * 4, K.y + 4, K.z + 2], 1.2), () => s.move(W, [K.x + x * 2.4, K.y + 2.4, K.z + 1], 1)); return this; }
  /* a finished stitch that simply appears */
  mark(p, on = false) { const q = this.pose(p), g = new THREE.Group(), m = mat(SILK); g.add(tubeOf([V(q.dx, -.1, 0), V(q.dx, .05, 0), V(0, .09, 0), V(-q.dx, .05, 0), V(-q.dx, -.1, 0)], THR, m)); ball(.1, m, [0, .12, 0], g); g.add(tubeOf([V(0, .14, 0), V(.2, .3, .1), V(.34, .34, .28)], THR, m)); g.add(tubeOf([V(0, .14, 0), V(-.2, .3, .1), V(-.3, .34, .28)], THR, m)); const o = this.s.obj('mk' + this.marks++, g, p.at, [0, p.yaw || 0, 0]); o.v.k[0].v = on; (this.mp = this.mp || {})[o.name] = p; return o.name; }
  /* a stitch the lesson has already shown in full, done again in short: the needle hand dips in at the way in, the other hand takes at the way out, and the finished stitch is there.
     Nothing appears by itself: the hands go to every stitch. names = marks made by mark() */
  quick(names, d = 1, each) { const s = this.s; s.label('In short: the same stitch again', c => c.R.clone().lerp(c.L, .5).add(V(0, 1.2, 0)), undefined, [0, -.24]); const lab = s.labels[s.labels.length - 1];
    names.forEach((n, i) => { const q = this.pose(this.mp[n]), H = q.H, O = q.O, E = this.loc3(q, q.dx, .16), X = this.loc3(q, -q.dx, .18), eh = E.clone().add(V(q.g * .9, .7, .2)), xh = X.clone().add(V(-q.g * 1.1, .8, .2));
      /* one hand at a time at the stitch, each from its own side, so the two tips never meet */
      s.par(() => s.move(H, E.clone().add(V(q.g * .2, .7, .1)), .55 * d), () => { s.jaw(O, .5, .2); s.move(O, xh, .55 * d); }); s.move(H, E, .3 * d); s.move(H, eh, .35 * d);
      s.move(O, X, .35 * d); s.jaw(O, .08, .15); s.vis(n, true); if (each) each(i); s.move(O, xh, .35 * d); s.jaw(O, .4, .15); }); lab.t1 = s.t; return this; }
}
/* open wound: dark leaf shape that closes as channel n goes 1 -> 0 */
function wound(s, at, len, w, yaw = 0, n = 'slit') { const g = new THREE.Shape(); g.moveTo(0, -len / 2); g.quadraticCurveTo(w, 0, 0, len / 2); g.quadraticCurveTo(-w, 0, 0, -len / 2); const G = grp(); const m = mesh(new THREE.ShapeGeometry(g, 24), flat(0x8c2320), [0, 0, 0], G); m.rotation.x = -PI / 2; m.castShadow = false; G.position.set(...at); G.rotation.y = yaw; s.root.add(G); s.num(n, 1); s.ticks.push(c => { m.scale.x = Math.max(.05, c.v(n)); }); }
