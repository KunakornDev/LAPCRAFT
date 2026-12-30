/* LAPCRAFT: needle, thread and knot choreography shared by every suturing lesson.
   The knot is the one of the fifth reference film (J.J. Woo, "Laparoscopic intracorporeal suturing: fundamentals", MOVES.md part 6):
   the hand with the long end keeps it for every throw. It lays the slack as a long U that points at you, the other jaws go into the U,
   the thread is twisted round them (twice for the first throw), those jaws take the tail and draw it back through, and both ends are pulled apart, low and level.
   For the next throw the other jaws stand outside the U, on the other side of the thread, so the same twist runs the other way: a square knot without a change of hands.
   Two shafts can never pass through each other, so the wrapping hand goes round the TIP of the other one.
   While it ties, a hand holds the needle by its front third: the point stays close to the jaws and the eye leads the thread, in line with it,
   so the needle works as a short wand (the "hold needle" way of that film, and what the first three films show).
   knot: 'c' keeps the older picture, a small C that stands in the air and a wrap that goes under first: for one port and for a cup, where a U has no room. */
'use strict';
const NR = .83, SILK = 0x1f2a44, Z0 = -1.4, UP = new THREE.Vector3(0, 1, 0), XAX = new THREE.Vector3(1, 0, 0), FLAT = 78 * Math.PI / 180, TURN = 3.2, TILT = 28 * Math.PI / 180, THR = .034;   // FLAT: how flat a needle lies on a soft pad. TURN: the fastest a held needle is turned, in radians a second. TILT: the most a needle leans back when it bites (flatter than that it skims along the surface instead of going in). THR: half the thickness of the thread
const nPt = a => V(NR * Math.cos(a), NR * Math.sin(a), 0), SW = [-NR, 0, 0];           // 0 = needle tip, PI = where the thread joins
const mid = (a, b, k = 0) => { const m = a.clone().lerp(b, .5); m.y += k; return m; };
const PH0 = -35, PHO = -115;                                                             // where the wrapping hand starts on its circle, in degrees: on its own side, or (other jaws outside the U) beyond them, above their tip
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
    this.eye = o.eye || null;       // true: the scope follows the stitches along the wound
    this.mid = o.mid;       // [x, z]: a hand-over happens no further out than x and no nearer than z, so both hands stay in the picture
    this.knot = o.knot || 'u';      // 'u': the slack lies as a long U (fifth film). 'c': a small C in the air (first three films)
    this.own = o.own ?? !!(o.P && (o.P.tight || o.P.through));   // the lesson has little room and says itself where the hands go in the pull: then the ends do not change sides (own: false = they do all the same)
    this.s = s; this.free = !!o.free; const id = this.id = o.id || ''; this.nn = 'needle' + id; this.th = 'th' + id; this.tl = 'tl' + id; this.off = 'off' + id; this.pad = o.pad || ['the pad', 'แผ่น']; this.la = deg(130); this.hold = null; this.marks = 0;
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
    const y0 = this.y0 = o.y ?? 1.4, rest = (o.rest || [1.9, y0 + .12, Z0 + 1.6]).slice(); const fl = o.floor ?? y0; this.lying = !this.free && rest[1] - fl < .5 && rest[1] - fl > -1.2; this.ht = o.ht || (() => y0);   /* floor: what the needle lies on when that is not the surface that is sewn. ht(x, z): height of a surface that is not flat, so that no thread runs through it */ if (this.lying) rest[1] += .09;
    this.o = s.obj(this.nn, g, rest, [0, 0, 0, 1]); this.o.quat = true; this.rest(this.free ? this.ori(0, 0, 0) : this.lying ? this.ori(-FLAT, 0, deg(185)) : this.ori(this.lean(V(...rest)), 0, deg(200)));
    this.sw = c => c.obj(this.nn, this.free ? [0, 0, 0] : SW); this.base = o.tail || [V(4.6, .06, Z0 + 3.4), V(3.6, .1, Z0 + 2.6)];
    s.rope(this.th, SILK, THR, this.fn(this.base), 150); s.rope(this.tl, SILK, THR, null); s.rope(this.off, SILK, THR, null);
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
  /* open a new step with the words for this move (moves.js). h = the hand the words are about, d = more words for them, d.o = options of the step.
     hush = no steps: the lesson tells the move in its own words */
  cue(key, h = this.hold || 'R', d = {}) {
    if (this.hush) return this; const s = this.s, O = other(h), N = HN[h], M = HN[O], [title, text, a, b, ok, th, pin, at = 0] = ((this.words && this.words[key]) || MV[key])({ h, H: N[0], O: M[0], Th: N[1], To: M[1], sd: N[2], so: M[2], tsd: N[3], tso: M[3], pad: this.pad[0], tp: this.pad[1], wand: !this.free, free: this.free, wn: '', n: 1, sg: 1, w: ['', ''], ...d });
    st(s, [title, text, h === 'R' ? a : b, h === 'R' ? b : a, ok, th], { key, ...(d.o || {}) }); if (!pin) return this;
    const x = SG[h], q = this.q, wq = this.wq, X = q && this.loc3(q, -q.dx, .05), T = this.tip && this.tip.clone(), E = this.E && this.E.clone(), K = wq && wq.K.clone(), nn = this.nn, sk = this.sk && this.sk.nm;
    const P = { 0: key === 'over' ? c => c.obj(nn, nPt(deg(129)).toArray()) : c => c[h].clone(), 1: c => c[O].clone(), 2: () => X.clone(), 3: () => E.clone().addScaledVector(E.clone().sub(X).normalize(), .9), 4: c => c[h].clone().add(V(x * .7, key === 'cback' && d.sg < 0 ? -.9 : 0, .5)), 5: () => T.clone(), 6: () => K.clone(), 7: c => sk ? c.obj(sk, [0, 0, 0]) : c[O].clone(), 8: () => wq.A.clone().lerp(wq.G, .5).add(V(0, .05, 1.5)) }[at];
    const sx = [1, 5, 7].includes(at) ? -x : x; s.label(pin, P, undefined, at === 4 ? undefined : at === 8 ? [-x * .2, .08] : [sx * .17, at === 3 || at === 5 ? .13 : -.15]); return this;
  }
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
  run(base, e) { const y = this.y0, h = this.ht, a = e[0], b = base[base.length - 1], d = a.distanceTo(b), P = base.map(p => p.clone()), sag = Math.min(.5, d * .1), over = p => h(p.x, p.z);
    if (b.y < y - .3 && a.y > y - .1) { const k = b.clone().lerp(a, .32); k.y = over(k) + .07; const m = k.clone().lerp(a, .5); m.y = Math.max(over(m) + .06, m.y - sag); P.push(k, m); }
    /* slack hangs down, but it cannot hang into the pad: over the pad it lies on the surface */
    else if (d > .12) { const n = d > 1.2 ? 6 : 2; for (let i = 1; i < n; i++) { const u = i / n, m = b.clone().lerp(a, u); m.y = Math.max(m.y - sag * 4 * u * (1 - u), b.y > y - .12 && a.y > y - .12 ? over(m) + .075 : .05); P.push(m); } }   /* and never under the floor of the box */
    return [...P, ...e]; }
  fn(base) { const B = this.climb(base); return c => this.run(B, this.ends(c)); }
  set(base, d = .4) { this.base = base; this.s.shape(this.th, this.fn(base), d); return this; }
  setAt(t, base, d = .3) { this.base = base; this.s.ropes.find(r => r.name === this.th).k.push({ t, t1: t + d, fn: this.fn(base) }); }
  /* a point to hold: on the needle at angle a, or on a bare thread a cm from its end */
  loc(a) { return this.free ? V(a, 0, 0) : nPt(a); }
  gp(a) { const s = this.s; return this.loc(a).applyQuaternion(s.q(this.o, s.t)).add(s.posOf(this.o)); }
  near(th) { return th; }
  /* pick the needle up at local angle a. From the pad it comes up flat in the jaws and is then set square (raw = leave it as it is) */
  take(h, a = deg(130), d = .8, raw) {
    const s = this.s, f = this.hold, lie = this.lying && !f, g = this.gp(a), up = lie ? V(SG[h] * .15, .9, .25) : V(SG[h] * .25, .8, .3), t = this.free ? 't' : '';
    this.cue(t + 'over', h); s.par(() => s.jaw(h, .7, .4), () => s.move(h, g.clone().add(up), d * 1.2)); this.cue(t + 'down', h); s.move(h, g, d * .8);
    if (!t) this.cue('close', h); s.jaw(h, .06, .35); s.attach(h, this.nn, this.loc(a), lie ? .12 : (!f && g.y - this.y0 < .3 && g.y - this.y0 > -.2) ? .1 : undefined); this.la = a; this.hold = h; if (f && f !== h) s.jaw(f, .6, .2);   /* from the pad it is taken with the tips of the jaws */
    s.wait(.2); if (lie) { this.lying = false; if (!raw) this.square(h, Math.min(1.1, d + .2)); } return this;
  }
  /* the lesson starts with the needle already loaded in hand h: held at a, standing as it would to bite at K. Nothing hangs in the air waiting to be taken */
  held(h, a = deg(130), K) { const s = this.s; if (K) this.rest(this.ori(this.sq(h, K, h === 'L' ? PI : 0), h === 'L' ? PI : 0, deg(330))); const g = this.gp(a); s.ch[h].k[0].v = g.toArray(); s.ch[h + 'j'].k[0].v = .06; s.attach(h, this.nn, this.loc(a)); this.la = a; this.hold = h; this.lying = false; return this; }
  /* a second needle comes into the box later, hanging from its thread, and is laid down at spot. hide() at the start of the lesson, bringIn() when it is time */
  hide() { const s = this.s; this.o.v.k[0].v = false; const r = s.ropes.find(o => o.name === this.th); this.B0 = this.base.map(p => p.clone()); r.k[0].fn = null; return this; }
  bringIn(h, kind, spot) {
    const s = this.s, p = PORT[h], QF = this.ori(-FLAT, 0, deg(185)), QH = this.ori(-.45, 0, deg(275)), eye = Q => V(...SW).applyQuaternion(Q), up = V(.1, 1.7, 0), r = V(...spot).add(V(0, .09, 0)), N = HN[h], tx = (a, b) => h === 'R' ? [a, b] : [b, a], low = r.y - .1 + .05 - nPt(0).applyQuaternion(QH).y, dip = V(r.x, low, r.z), B0 = this.B0, nn = this.nn;
    st(s, ['Out for the new needle', `Shut the ${N[0]} and pull it straight out. Outside the box, take the thread of the new needle about 2 cm from the needle.`, ...tx('Shut, straight out', 'Wait'), 'You hold thread, not the needle.', `หุบแล้วดึง${N[1]}ออกจาก port นอกกล่องให้คีบไหมของเข็มใหม่ ห่างเข็มราว 2 ซม.`]); s.swap(h, null); const q = this.o.r.k[this.o.r.k.length - 1]; void q; this.key(s.t, s.t + .001, QH); s.ch[h + 'j'].set(s.t, .05); s.wait(.2);
    st(s, ['Carry it in by its thread', 'Come back through the port. The needle hangs below the tip, point down. Stop as soon as you see it, then go on above the free place on the board.', ...tx('In, needle hanging', 'Wait'), 'The needle hangs in the picture and touches nothing.', 'กลับเข้ามา เข็มห้อยใต้ปลายปากคีบ ปลายชี้ลง เห็นในจอแล้วค่อยพาไปเหนือที่ว่างบนแผ่น']); s.ch[h + 'k'].set(s.t, kind); s.ch[h + 'v'].set(s.t + .01, true); s.t += .05; this.o.p.k = [{ t: 0, v: r.toArray(), lin: 0 }]; s.vis(nn, true); this.o.hold.push({ t: s.t, by: h, local: eye(QH).add(up).applyQuaternion(QH.clone().invert()) }); s.shape(this.th, c => [...B0.map(p => p.clone()), mid(B0[B0.length - 1], c[h], -.4), c[h].clone(), c.obj(nn, SW)], .01);
    s.move(h, dip.clone().add(V(SG[h] * .8, 3.6, 1)).add(eye(QH)).add(up), 1.8); s.move(h, dip.clone().add(V(0, .9, 0)).add(eye(QH)).add(up), 1.3);
    st(s, ['Point down first, then lay it flat', 'Lower until the point touches the board, then go lower still: the thread goes slack and the needle lies down.', ...tx('Down until it lies flat', 'Wait'), 'The needle lies flat on the board.', 'ลดจนปลายเข็มแตะแผ่น แล้วลดต่อ ไหมหย่อน เข็มจะนอนราบ']); s.move(h, dip.clone().add(eye(QH)).add(up), .9); s.free(nn); s.par(() => this.rotTo(QF, 1.4), () => s.slide(nn, r.toArray(), 1.4), () => s.move(h, r.clone().add(eye(QF)).add(V(.9, .5, .5)), 1.4));
    st(s, ['Let go of the thread', 'Open the jaws and lift off.', ...tx('Open, lift off', 'Wait'), 'The needle stays where it is.', 'อ้าปากคีบแล้วยกออก']); s.jaw(h, .7, .3); s.shape(this.th, this.fn(B0), .5); this.lying = true; this.hold = null; s.move(h, r.clone().add(V(SG[h] * 1.2, 2, .6)), .8); return this;
  }
  /* a small stopper knot on the far end of the thread: it follows that end and stops at the tissue */
  stopper() { const s = this.s, r = s.ropes.find(o => o.name === this.th), b = ball(.075, mat(SILK), [0, 0, 0], s.root); b.castShadow = false; s.ticks.push(c => { const P = r.tube.mesh.visible && s.ropeAt(r, c); b.visible = !!P; if (P) b.position.copy(P[0]); }); return this; }
  /* lift a needle that lies flat in the jaws; the other instrument pushes its point until the needle stands square to the shaft */
  square(h, d = 1) {
    const s = this.s, O = other(h), p = s.tip(h), up = V(p.x * .75, p.y + 1.5, p.z - .4); this.cue('lift', h); s.move(h, up, 1 * d);
    const Q0 = this.cur(), e = new THREE.Euler().setFromQuaternion(Q0, 'YXZ'), Q1 = this.ori(this.sq(h, up, e.y), e.y, e.z), plain = () => { this.cue('stand', h); return this.rotTo(Q1, 1.1 * d); }; if (!s.ch[O + 'v'].at(s.t) || !jawed(s.ch[O + 'k'].at(s.t))) return plain();
    const back = s.tip(O), ap = this.pushAt(O, this.la, [Q0, Q1]); if (ap === null) return plain(); const off = V(-SG[h] * .1, .14, .05), at = Q => nPt(ap).sub(nPt(this.la)).applyQuaternion(Q).add(up).add(off);
    this.cue('prop', h); s.jaw(O, 0, .2); s.move(O, at(Q0).add(V(-SG[h] * .5, .6, .3)), 1 * d); s.move(O, at(Q0), .5 * d);
    this.cue('push', h); s.jaw(h, .16, .25); const T = s.t, n = 8, dd = 1.3 * d * s.k; for (let i = 1; i <= n; i++) { const q = Q0.clone().slerp(Q1, smooth(i / n)), A = T + dd * (i - 1) / n, B = T + dd * i / n; this.key(A, B, q); s.ch[O].to(A, B, at(q).toArray(), true); } s.t = T + dd; s.wait(.3);
    this.cue('lock', h); s.jaw(h, .05, .25); s.move(O, back, .9 * d); { const a = new THREE.Euler().setFromQuaternion(Q1, 'YXZ'); this.rotTo(this.ori(a.x, a.y, a.z + deg(20)), .5); this.rotTo(this.ori(a.x, a.y, a.z - deg(14)), .6); this.rotTo(Q1, .4); } return this;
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
    const s = this.s, q = this.q = this.pose(p), a = this.la; this.span(q, a); this.cue('aim', q.H); if (!p.quiet) this.mark2(q, p.io);
    const C = q.C.clone().add(V(q.g * .5, 1.5, .1)), Q1 = this.ori(q.tilt, q.yaw, q.th0), nz = Q => V(0, 0, 1).applyQuaternion(Q), G = this.pt(C, q.yaw, q.th0 + a); let Q0 = this.cur();
    const wait = () => { if (p.alone) return; this.cue('ready', q.H); s.jaw(q.O, .5, .25); s.move(q.O, q.at.clone().add(V(-q.g * (p.far ?? 1.5), p.far ? 1.7 : 1.1, .6)), 1.1); };   /* the other hand waits at the exit, close and low, ready to catch the point (film 2, see MOVES.md) */
    if (nz(Q0).angleTo(nz(Q1)) < deg(14) || !jawed(s.ch[q.O + 'k'].at(s.t))) { s.par(() => s.move(q.H, G, 1.4), () => this.rotTo(Q1, 1.3)); wait(); return this; }
    s.move(q.H, G, 1.3); if (nz(Q0).dot(nz(Q1)) < 0) { this.cue('flip', q.H); this.swing(q.H); Q0 = this.cur(); }
    if (nz(Q0).angleTo(nz(Q1)) < deg(14)) { this.rotTo(Q1, 1); wait(); return this; }
    const ap = this.pushAt(q.O, a, [Q0, Q1]); if (ap === null) { this.rotTo(Q1, 1.1); wait(); return this; }
    this.cue('set', q.H); const off = V(-q.g * .1, .1, .08), at = Q => nPt(ap).sub(nPt(a)).applyQuaternion(Q).add(G).add(off); s.jaw(q.O, 0, .2); s.move(q.O, at(Q0).add(V(-q.g * .4, .5, .3)), .9); s.move(q.O, at(Q0), .4); s.jaw(q.H, .14, .2);
    const T = s.t, n = 10, dd = Math.max(clamp(Q0.angleTo(Q1) / 2, .9, 1.7) * s.k, Q0.angleTo(Q1) / TURN); for (let i = 1; i <= n; i++) { const k = Q0.clone().slerp(Q1, smooth(i / n)), A = T + dd * (i - 1) / n, B = T + dd * i / n; this.key(A, B, k); s.ch[q.O].to(A, B, at(k).toArray(), true); } s.t = T + dd; s.jaw(q.H, .05, .2);
    s.wait(.1); wait(); return this;
  }
  /* the bite in numbers. arc = how much of the needle is under the surface at once. The needle is driven until the jaws that hold it are almost on the way in:
     by then em of it has come out on the other side, and that is the part the other hand takes */
  span(q, la = this.la) { q.arc = 2 * Math.asin(Math.min(.98, q.dx / NR)); q.em = clamp(la - q.arc - deg(24), deg(12), deg(34)); q.th0 = q.e + deg(10); q.thm = q.x - q.em; return q; }
  enter(d = 1) { const q = this.q; this.cue('touch', q.H); this.s.move(q.H, this.pt(q.C, q.yaw, q.th0 + this.la), d); return this; }
  /* the needle runs along its own curve: it turns in its plane round its centre, and the hand that holds it goes round with it */
  turn(h, t0, t1, a, d) { const s = this.s, q = this.q, n = 16, T = s.t; d = Math.max(d * s.k, Math.abs(t1 - t0) / TURN); for (let i = 1; i <= n; i++) { const th = t0 + (t1 - t0) * smooth(i / n), A = T + d * (i - 1) / n, B = T + d * i / n; this.key(A, B, this.ori(q.tilt, q.yaw, th)); s.ch[h].to(A, B, this.pt(q.C, q.yaw, th + a).toArray(), true); } s.t = T + d; return this; }
  /* a yellow arrow shows the way the point takes: round the centre of the needle, from the way in to the way out. The hand does this by rolling, not by pushing */
  arrow(q, t0) { const s = this.s, w = this.arw = { t1: Infinity }, a0 = q.th0 + deg(4), a1 = q.thm - deg(26), R = NR + .3, P = Array.from({ length: 17 }, (_, i) => { const a = a0 + (a1 - a0) * i / 16; return V(R * Math.cos(a), R * Math.sin(a), 0).applyAxisAngle(XAX, q.tilt).applyAxisAngle(UP, q.yaw).add(q.C); }), m = new THREE.MeshBasicMaterial({ color: 0xffc72e, depthTest: false, depthWrite: false, transparent: true, opacity: .95 }), g = new THREE.Group(), tb = tubeOf(P, .04, m, .04, 32, 6), cn = new THREE.Mesh(new THREE.ConeGeometry(.13, .34, 12), m);
    cn.position.copy(P[16]); cn.quaternion.setFromUnitVectors(V(0, 1, 0), P[16].clone().sub(P[15]).normalize()); g.add(tb, cn); g.traverse(o => { o.castShadow = false; o.renderOrder = 7; o.frustumCulled = false; o.raycast = () => {}; }); g.visible = false; s.root.add(g); s.ticks.push(c => { g.visible = c.t >= t0 && c.t < w.t1; }); }
  drive(d = 2.2) { const q = this.q, s = this.s, tm = q.th0 + (q.thm - q.th0) * .5; this.cue('in', q.H, { o: { trail: false } }); this.arrow(q, s.t); this.turn(q.H, q.th0, tm, this.la, d * .6); this.cue('out', q.H, { o: { trail: false } }); this.turn(q.H, tm, q.thm, this.la, d * .6); s.wait(.3); return this; }
  receive(d = .7) { const s = this.s, q = this.q, a = clamp((q.em ?? deg(14)) * .45, deg(6), deg(16)), g = this.pt(q.C, q.yaw, q.thm + a); this.cue('catch', q.O); if (this.arw) this.arw.t1 = s.t; s.jaw(q.O, .55, .2); s.move(q.O, g.clone().add(V(-q.g * .35, .3, .1)), d); s.move(q.O, g, d * .7); s.jaw(q.O, .05, .3); s.wait(.35); s.attach(q.O, this.nn, this.loc(a), .1); this.la = a; this.hold = q.O;
    this.cue('let', q.H); s.jaw(q.H, .7, .25); s.move(q.H, q.at.clone().add(q.far ? V(q.g * 2, 1.6, .5) : V(q.g * 1.35, .75, .55)), .8); return this; }   /* the needle hand lets go and stays low beside the entry: it steadies the tissue while the other hand draws the needle out */
  /* thread follows the needle through the tissue */
  through(lead, d = 1.4) { this.cue('follow', this.q.O); const s = this.s, q = this.q, L = (lead || this.base).map(p => p.clone()), T = s.t, tr = a => this.pt(q.C, q.yaw, a, q.tilt), arc = Array.from({ length: 7 }, (_, i) => tr(q.e + (q.x - q.e) * i / 6));
    /* the needle is drawn out along its own curve until its eye is all but out. The thread is fixed to the eye, so it goes where the eye goes:
       down the way in, along the track the needle made, and up the way out. Nothing jumps: the thread is where the needle has been */
    const end = q.x - PI + deg(7), B = this.climb(L), Qi = this.ori(q.tilt, q.yaw, 0).invert(), lo = q.x - deg(50);
    const eye = c => { const v = this.sw(c).sub(q.C).applyQuaternion(Qi); let a = Math.atan2(v.y, v.x); a += 2 * PI * Math.ceil((lo - a) / (2 * PI)); return a; };
    const pass = c => { const a = eye(c); if (a >= q.e - .01) return this.run(B, this.ends(c)); const P = this.run(B, [arc[0].clone()]), a1 = Math.max(a, q.x), n = Math.max(1, Math.ceil((q.e - a1) / deg(15))); for (let i = 1; i <= n; i++) P.push(tr(q.e + (a1 - q.e) * i / n)); if (a < q.x) P.push(...this.ends(c)); return P; };
    const rope = s.ropes.find(r => r.name === this.th), uIn = clamp((q.thm - (q.e - PI)) / Math.max(.2, q.thm - end), .1, .9); rope.k.push({ t: T, t1: T + Math.max(.2, d * s.k * uIn * .8), fn: pass });
    this.turn(q.O, q.thm, end, this.la, d); this.E = arc[0].clone(); this.X = arc[6].clone(); this.E.y += .03; this.X.y += .03; this.base = [...L, ...arc]; rope.k.push({ t: s.t, t1: s.t + .02, fn: this.fn(this.base) }); this.arc = arc; this.unmark(); return this; }
  pull(to, base, d = 1.6, key = 'draw') { const s = this.s; if (key) this.cue(key, this.hold); if (base) this.set(base, d); s.move(this.hold, to, d); return this; }
  /* short tail left beside the entry, ready to tie */
  split(tip) { this.unmark(); tip = tip.clone(); tip.y = Math.max(tip.y, this.ht(tip.x, tip.z) + .2);   /* the cut end of a thread does not lie flat: it stands a little off the pad, which is what lets jaws take it without digging in */
    this.tip = tip; const E = this.E, X = this.X, two = this.loopTail; this.s.t += .02; this.s.shape(this.tl, () => this.tline(E, tip, .22, two), .01); this.set([X], .01); this.first = true; return this; }

  /* ---------- hand the long end over ----------
     The two grips sit side by side, each on the side of its own hand, so the shafts never cross.
     A needle is taken at two thirds from its point, and between throws nearer its eye; a bare thread a little further from its end. */
  /* let the scope follow to the place p */
  look(p) { if (this.eye) this.s.follow(p); return this; }
  give(to, K, at) {
    const s = this.s, f = this.hold; this.unmark(); if (f === to) { if (!this.free && at === undefined && this.la < deg(100)) { this.give(other(to), K, this.la < deg(45) ? deg(72) : deg(18)); return this.give(to, K, deg(125)); } return this; }
    const sf = SG[f], st = SG[to], la = this.la, m = this.mid, M = V(m ? clamp(K.x, -m[0], m[0]) : K.x, K.y + 2.3, (m ? Math.min(K.z, m[1]) : K.z) + 1.7); let a, Q, half;
    if (this.free) { a = la > .4 ? .1 : .75; Q = this.ori(0, 0, (a > la) === (to === 'R') ? 0 : PI); half = Math.abs(a - la) / 2; }
    /* the line from the old grip to the new one lies level, the new grip on the side of the hand that takes */
    else { a = at ?? (la < deg(80) || la > deg(140) ? deg(120) : deg(160)); const c = nPt(a).sub(nPt(la)); Q = this.face(M, (st * this.side() > 0 ? 0 : PI) - Math.atan2(c.y, c.x)); half = c.length() / 2; }
    half = Math.max(half, .32);
    this.cue(this.free ? 'bringt' : 'bring', to); s.par(() => this.rotTo(Q, 1.2), () => s.move(f, [M.x + sf * half, M.y, M.z], 1.2), () => { s.jaw(to, .7, .3); s.move(to, [M.x + st * (half + 1.5), M.y + .5, M.z + .3], 1.1); });
    this.cue(this.free ? 'gripth' : 'grip', to, { w: whereOn(a * 180 / PI) }); s.move(to, this.gp(a), .8); s.jaw(to, .06, .3); s.wait(.35); s.attach(to, this.nn, this.loc(a)); this.la = a; this.hold = to;
    this.cue('leave', f); s.jaw(f, .7, .3); s.move(f, [M.x + sf * 2.1, M.y + .4, M.z + .2], .8); return this;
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
     The thread is drawn as ONE piece of fixed length from the tissue to the hand:
       tissue -> the slack -> round the jaws, from where it first touches them to where it leaves -> hand.
     Where it touches is worked out as for a string round a peg: nothing lies on the jaws until the hand has gone far enough round them.
     The length is fitted once to the whole throw (fit), so the slack shrinks by exactly what the wraps take up, and a loop can never appear from nowhere.
     Where the slack is depends on the knot:
     U (fifth film, MOVES.md part 6): it lies on the pad as a long, narrow U that points at you. From its second foot G the thread comes up to the jaws.
        The other jaws stand between its two limbs (inside the U) or beside both of them (outside the U), and that is what turns the wrap round.
     C (first three films, MOVES.md part 4): it stands in the air as a wide C, almost an O, on the side of the hand with the long end. The other jaws pass through the O. */
  /* a part of a circle from a to b that is s long, bulging towards dir. Returns the points between a and b */
  bow(a, b, s, dir, n = 10) {
    const ch = b.clone().sub(a), d = ch.length(); if (d < 1e-4 || s < d * 1.004) return [];
    ch.multiplyScalar(1 / d); const nn = dir.clone().addScaledVector(ch, -dir.dot(ch)); if (nn.lengthSq() < 1e-6) nn.set(0, 1, 0).addScaledVector(ch, -ch.y); nn.normalize();
    const f = th => Math.sin(th / 2) / (th / 2) - d / s; let lo = 1e-3, hi = 5.2; if (f(hi) > 0) lo = hi; else for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; }
    const R = d / (2 * Math.sin(lo / 2)), cen = a.clone().lerp(b, .5).addScaledVector(nn, -R * Math.cos(lo / 2)), P = [];
    for (let i = 1; i < n; i++) { const ph = -lo / 2 + lo * i / n; P.push(cen.clone().addScaledVector(ch, R * Math.sin(ph)).addScaledVector(nn, R * Math.cos(ph))); }
    return P;
  }
  /* the same thread as a long U that lies flat: from a out along dir, round, and back to b. With too little thread for two limbs it is a shallow bow */
  ubow(a, b, s, dir, n = 6) {
    const ch = b.clone().sub(a), d = ch.length(); if (d < 1e-4 || s < d * 1.004) return [];
    ch.multiplyScalar(1 / d); const u = dir.clone().addScaledVector(ch, -dir.dot(ch)); u.y = 0; if (u.lengthSq() < 1e-6) u.set(-ch.z, 0, ch.x); u.normalize();
    const r = d / 2, cap = PI * r; if (s <= cap) return this.bow(a, b, s, u);
    const L = (s - cap) / 2, m = a.clone().lerp(b, .5).addScaledVector(u, L), P = [];
    for (let i = 1; i <= n; i++) P.push(a.clone().addScaledVector(u, L * i / n));
    for (let i = 1; i < 8; i++) { const t = PI * i / 8; P.push(m.clone().addScaledVector(ch, -r * Math.cos(t)).addScaledVector(u, r * Math.sin(t))); }
    for (let i = n; i >= 1; i--) P.push(b.clone().addScaledVector(u, L * i / n));
    return P;
  }
  /* the looped thread at the moment of c. Without Len it only says how much thread the tightest path needs */
  loopPts(c, q, Len) {
    const F = this.wf(c[q.W], q.W, q.sg), w = c.v('w'), e = this.ends(c), A = q.A, G = q.U ? q.G : A, d1 = PI / 180, T = c.tool && c.tool[q.W], ax = T && T.axes(), r0 = .34;
    const pol = p => { const v = p.clone().sub(F.O), x = v.dot(F.er), y = v.dot(F.en); return [Math.atan2(y, x) / d1, Math.hypot(x, y)]; };
    let [tA, rA] = pol(G); tA += 360 * Math.round((q.ph0 - tA) / 360); const rE = pol(e[0])[1];
    /* a point of a loop round the real jaws: it follows the bend of curved jaws and widens when the jaws open inside it. dr = how loose the loop is */
    /* where along the jaws the loops sit: 1.15 cm behind the tip, each turn a little nearer to it. But a loop cannot lie on jaws that are not there:
       when the jaws are pulled back out of the thread (the one-port wrap, MOVES.md part 4), the loop hangs in the air in front of the tip, where the thread is */
    const zA = G.clone().sub(c[q.W]).dot(F.a), zE = e[0].clone().sub(c[q.W]).dot(F.a), s0 = Math.min(1.15, Math.max(zA, zE) + .7), air = smooth(clamp(-s0 / .8, 0, 1)) * .22;
    const on = (t, dr) => { const v = F.er.clone().multiplyScalar(Math.cos(t * d1)).addScaledVector(F.en, Math.sin(t * d1)), sa = s0 - .3 * (t - tA) / 360; dr += air; if (!T) return F.O.clone().addScaledVector(v, r0 + dr).addScaledVector(F.a, sa - .8);
      const g = T.girth(sa), rx = g.x + .16 + dr, ry = g.y + .16 + dr, vx = v.dot(ax.x), vy = v.dot(ax.y); return T.center(sa).addScaledVector(v, 1 / Math.sqrt(vx * vx / (rx * rx) + vy * vy / (ry * ry) + 1e-9)); };
    /* string round a peg: it lies on the jaws from c0 to c1, and only if c1 is past c0 */
    const c0 = tA + Math.acos(clamp(r0 / rA, 0, 1)) / d1, c1 = w - Math.acos(clamp(r0 / rE, 0, 1)) / d1, con = c1 - c0;
    const helix = dr => { const H = []; if (con > 0) for (let t = c0; ; t += 30) { if (t > c1 - 8) { H.push(on(c1, dr)); break; } H.push(on(t, dr)); } return H; };
    const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += P[i].distanceTo(P[i - 1]); return s; };
    let H = helix(0); const need = len(q.U ? [A, G, ...H, ...e] : [A, ...H, ...e]); if (Len === undefined) return need;
    /* the slack: first all of it is in the free part (the U or the O). Once the thread is well round the jaws some goes into the ring, which is then loose, as in the films */
    const slack = Math.max(0, Len - need), k = smooth(clamp((con - 60) / 200, 0, 1)), dr = con > 0 ? Math.min(q.U ? .2 : .55, k * slack / Math.max(con * d1, 1.5)) : 0, rest = Math.max(0, slack - dr * Math.max(con, 0) * d1);
    if (dr > 0) H = helix(dr); const low = P => { for (const p of P) p.y = Math.max(p.y, this.ht(p.x, p.z) + .06); return P; };
    if (!q.U) { const to = H[0] || e[0]; return [A.clone(), ...low(this.bow(A, to, A.distanceTo(to) + rest, q.bd(F))), ...H, ...e]; }
    const flat = P => { for (const p of P) p.y = this.ht(p.x, p.z) + .07; return P; }, P1 = [A.clone(), ...flat(this.ubow(A, G, A.distanceTo(G) + rest, q.ud)), G.clone(), ...H, ...e], g = c.v(q.gn); if (g > .999) return P1;
    /* before the U is laid there is one loose bow from the tissue to the hand, where the hand has carried it. It turns into the U as the hand comes back */
    const P0 = [A.clone(), ...low(this.bow(A, e[0], Len - len(e), q.bd(F))), ...e]; return g < .001 ? P0 : ropeMix(P0, P1, 60, g);
  }
  /* how long the looped thread is: as long as the tightest moment of this throw needs, plus what is left of the slack then */
  fit(q) {
    const s = this.s, r = s.ropes.find(o => o.name === this.th), i = r.k.findIndex(k => k.fn === q.fn), t1 = i >= 0 && r.k[i + 1] ? r.k[i + 1].t : (s.dur || s.t); let all = 0, late = 0;   /* up to the moment the next shape of the thread begins (the pull) */
    for (let t = q.t0; t <= t1 + 1e-6; t += .05) { const n = this.loopPts(s.mk(t, null), q); all = Math.max(all, n); if (t >= q.t1) late = Math.max(late, n); }
    /* a U has to be long when the other jaws come to it, however little thread the wraps will take: ulen = the thread that lies in it at that moment */
    if (q.U) return Math.max(late + q.spare, this.loopPts(s.mk(q.t1, null), q) + q.ulen);
    return Math.max(late + q.spare, Math.min(all, late + 1.2));
  }
  wrapLine(c, q) { if (q.Len === undefined) q.Len = this.fit(q); return this.loopPts(c, q, q.Len); }
  /* 1: the slack is laid out, and the empty instrument comes to the knot.
     U: the hand with the long end carries it low towards you and comes back to the knot, so the thread lies doubled as a long U that points at you.
        sg > 0: the other jaws stop inside the U, a limb on each side, and the hand waits on its own side of them.
        sg < 0: the other jaws stop outside the U, on the hand's own side of both limbs, and the hand waits beyond them, in front of their tip. The same twist then runs the other way.
     C: the hand lifts the long end out to its own side and comes back, so the thread stands in the air as a wide C. sg < 0: the slack hangs low and the wrap goes under first */
  cloop(K, sg = 1) {
    this.unmark(); const s = this.s, H = this.hold, W = other(H), x = SG[H], f = this.first, r = (a, b, c) => V(K.x + a, K.y + b, K.z + c), R = p => r(x * p[0], p[1], p[2]), U = this.knot === 'u', out = U && sg < 0, ph0 = out ? PHO : PH0;
    /* needle held by its front third: turn it so the eye points down and across at the other instrument. lead = from the eye up to the jaws that hold the needle; the eye, not the jaws, then follows the taught path */
    const front = !this.free && this.la < deg(100), xs = x * (this.free ? 1 : this.side()), rz = this.free ? deg(x > 0 ? 240 : 300) : front ? deg(xs > 0 ? 45 : 135) - this.la / 2 : deg(xs > 0 ? 120 : 240) - this.la, Q = this.face(K, rz), lead = front ? nPt(this.la).sub(V(...SW)).applyQuaternion(Q) : V(0, 0, 0), hp = p => p.clone().add(lead), cw = front ? .8 : 1.3;
    /* C: the two meet half-way: the other instrument waits a little on its own side, so neither shaft has to lean out.
       U: the tip stands where the U needs it. Inside: just on the hand's side of the limb that comes from the tissue, so the jaws lie across that limb. Outside: further over, clear of both limbs */
    const TW = R(this.P.wrap); if (U) TW.add(V(x * (out ? .5 : .1), 0, out ? .2 : 0)); else TW.addScaledVector(V(lead.x, 0, 0), -.5);
    const G = U ? (out ? V(K.x - x * .55, 0, K.z - .25) : V(K.x + x * .85, 0, K.z + .05)) : null; if (G) G.y = this.ht(G.x, G.z) + .07;
    const q = this.wq = { K, H, W, x, f, sg, r, R, TW, lead, hp, U, out, ph0, G, ud: V(0, 0, 1), gn: 'ug' + this.id, A: f ? this.X.clone() : K.clone(), D: f ? this.E.clone() : K.clone(), F: this.wf(TW, W, sg), spare: U ? 1.1 : .8, ulen: 5.6,
      /* which way the loose thread bulges. C: to the side of the hand that holds the long end and a little towards the viewer; for an under wrap it hangs down instead, so the hand can take it under the jaws. U, before it is laid: down onto the pad, towards the viewer */
      bd: F => U ? V(x * (out ? -.5 : .5), -.3, .8) : sg > 0 ? F.er.clone().add(V(0, .1, .45)) : F.er.clone().multiplyScalar(.35).add(V(0, -1, .2)) };
    if (U) { const g = s.num(q.gn); g.to(s.t, s.t + .001, 0);
      this.cue('ulay', H, { sg }); s.num('w', PH0); s.val('w', ph0, .01); q.t0 = s.t; s.shape(this.th, q.fn = c => this.wrapLine(c, q), f ? 1.2 : 2.6);   /* after a throw the thread was pulled short: the new slack comes while the hand goes out and back, not all at once */
      s.par(() => s.move(H, hp(r(x * (out ? -.45 : .5), 1.05, 2.5)), 1.4), () => this.rotTo(Q, 1.2));
      this.cue('uback', H, { sg }); { const t0 = s.t; s.move(H, hp(this.wp(q.F, ph0)), 1.4); g.to(t0, s.t, 1); }
      this.cue('ujaw', H, { sg }); s.jaw(W, 0, .25); s.move(W, R(this.P.wait), .9); s.move(W, TW, 1.1); q.t1 = s.t; return this; }
    this.cue('cout', H, { sg }); s.num('w', PH0); s.val('w', PH0, .01); q.t0 = s.t; s.shape(this.th, q.fn = c => this.wrapLine(c, q), 1.5);   /* the slack shows as the hand comes back, not all at once */
    s.par(() => s.move(H, hp(r(x * 1.9, 2.5, 1.1)), 1.3), () => this.rotTo(Q, 1.2));
    this.cue('cback', H, { sg }); s.move(H, hp(r(x * cw, 1.7, 2)), 1.2);
    this.cue('still', H, { sg }); s.jaw(W, 0, .25); s.move(W, R(this.P.wait), .9); s.move(W, TW, 1.1); q.t1 = s.t; return this;
  }
  /* 2: round the jaws. Once for a single throw, twice for a double. Every third of a turn is a step of its own. whole = one smooth circle without a stop.
     Jaws inside the U, and every C wrap over: over the jaws, round in front of the tip, back underneath.
     Jaws outside the U: the hand starts beyond them, so it comes over the top towards its own side, goes down, back underneath and up in front of the tip. The same twist, the other way round.
     C wrap under: under the jaws first, up in front of the tip, back over the top */
  wraps(turns = 1, whole) {
    const s = this.s, q = this.wq, p0 = q.ph0, more = (q.turns = turns, !q.U && q.sg < 0 ? 100 : 0), a1 = p0 + 360 * turns + more, T1 = 2.4 + .4 / turns;   /* an under wrap starts on the far side of the thread, so the hand comes a quarter turn further round before the thread lies on the jaws as a loop */
    const lead = { lead: { h: q.H, f: c => this.ends(c)[0] } }, go = (a, b) => s.path(q.H, u => q.hp(this.wp(q.F, a + (b - a) * u)), T1 * (b - a) / 360, Math.max(6, Math.ceil(24 * (b - a) / 360)), (u, t0, t1) => s.num('w').to(t0, t1, a + (b - a) * u, true));
    if (whole) { s.move(q.H, q.hp(this.wp(q.F, p0)), .6); go(p0, a1); return this; }
    for (let i = 1; i <= turns; i++) { const b0 = p0 + 360 * (i - 1), end = i === turns ? a1 : p0 + 360 * i, d = { n: i, nw: ['', 'one', 'two', 'three'][i], wn: turns > 1 ? `Wrap ${i}: ` : '', sg: q.sg, u: q.U, o: lead }, k = q.out ? 'o' : q.sg < 0 ? 'u' : 'w';
      this.cue(k + 1, q.H, d); if (i === 1 && !q.U) s.move(q.H, q.hp(this.wp(q.F, p0)), .6); go(b0, b0 + 150); this.cue(k + 2, q.H, d); go(b0 + 150, b0 + 265); this.cue(k + 3, q.H, d); go(b0 + 265, end); }
    return this;
  }
  /* 3: both go to the tail together, so the loops stay on the jaws. The wrapped instrument takes the very end of the tail */
  reach() { const s = this.s, q = this.wq, tl = this.tip.clone(); let off = this.wp(q.F, q.ph0).sub(q.TW).add(V(0, .5, .3));
    /* with the needle as a wand the eye only has to stay near the loops: just beside the other jaws, on the side of its own hand, where no shaft is in the way.
       After a wrap round jaws that stood outside the U it stays where that wrap ended: in front of their tip */
    if (q.lead.lengthSq() > 0) off = V(q.x * .45, .75, .15); if (q.out) off = V(q.x * .55, .75, -.65); this.cue('totail', q.H); s.par(() => { s.jaw(q.W, .6, .3); s.move(q.W, tl.clone().add(V(0, .06, 0)), 1.3); }, () => s.move(q.H, q.hp(tl.clone().add(off)), 1.4));
    this.cue('gtail', q.H); s.jaw(q.W, .05, .35); const two = this.loopTail; s.shape(this.tl, c => this.tline(q.D, c[q.W].clone(), .18, two), .01); s.wait(.3); return this; }
  /* the tail from A to B: one thread, or two when a loop serves as the tail */
  tline(A, B, up = .2, two = false) { if (!two) return [A.clone(), mid(A, B, up), B.clone()]; const d = B.clone().sub(A), n = V(-d.z, 0, d.x).normalize().multiplyScalar(.16); return [A.clone(), mid(A, B, up).add(n), B.clone().addScaledVector(n, .5), B.clone().addScaledVector(n, -.5), mid(A, B, up).sub(n), A.clone().add(V(.05, 0, .05))]; }
  /* n loose loops round the line from K along dir: what lies round the tail while it is drawn through, before the pull closes them */
  coil(K, dir, n, sg, r = .24) { const a = dir.clone().normalize(), u = UP.clone().addScaledVector(a, -a.y); if (u.lengthSq() < 1e-4) u.set(0, 0, 1); u.normalize(); const v = a.clone().cross(u), P = [], N = 10 * n; for (let i = 0; i <= N; i++) { const f = i / N * 2 * PI * n * sg; P.push(K.clone().addScaledVector(a, (i / N - .5) * .2 * n).addScaledVector(u, Math.cos(f) * r + .06).addScaledVector(v, Math.sin(f) * r)); } return P; }
  /* 4: the tail comes back through the loops, then both ends are pulled apart, low and level.
     U knot (fifth film): the two ends change sides on every throw. Jaws inside the U: the long end goes away from you and the tail comes towards you.
     Jaws outside the U: the long end comes towards you and the tail goes away. Each hand stays on its own side of the picture, so the shafts never cross.
     A lesson that gives its own places for the pull (little room) keeps them for every throw */
  snug(close) {
    const s = this.s, q = this.wq, { K, H, W, x, f, r, R } = q, sg0 = q.sg, P = this.P, EH = f ? (H === 'R' ? this.E : this.X) : K, EW = f ? (H === 'R' ? this.X : this.E) : K;
    const dir = q.U && !this.own ? sg0 : 0, dz = dir > 0 ? [.65, -1.1] : dir < 0 ? [-1.25, .8] : [0, 0], at = (p, i, k = 1) => R([p[0], p[1], p[2] + dz[i] * k]);
    /* U knot: what is left of the U does not vanish when the tail is caught. It stays as a slack bow between the knot and the hand and is drawn out during the pull.
       S = how much longer the thread was, the moment before, than the straight run to the hand */
    const tS = s.t, sn = 'sl' + this.id, plen = P => { let l = 0; for (let i = 1; i < P.length; i++) l += P[i].distanceTo(P[i - 1]); return l; }, low = P => { for (const p of P) p.y = Math.max(p.y, this.ht(p.x, p.z) + .06); return P; }, BD = V(x * .3, 0, 1).normalize(), wfn = q.fn, sk = {};
    const slack = (c, a, e, base) => { if (!q.U) return []; if (sk.S === undefined) { const c0 = s.mk(tS, null); sk.S = Math.max(0, plen(wfn(c0)) - plen(base(c0, []))); } const S = sk.S * c.v(sn); return S < .05 ? [] : low(this.ubow(a, e, a.distanceTo(e) + S, BD)); };   /* a hairpin that points at you, like the U it comes from: it holds any amount of slack, however close the hand is */
    if (q.U) s.num(sn).to(tS, tS + .001, 1);
    this.cue('thru', H); const n = q.turns || 1, two = this.loopTail, thru = (c, m) => { const e = this.ends(c), C = this.coil(K, c[W].clone().sub(K), n, x * sg0); return [EW.clone(), ...C, ...(m || slack(c, C[C.length - 1], e[0], thru)), ...e]; }; s.shape(this.th, c => thru(c), 1); s.shape(this.tl, c => [EH.clone(), ...this.tline(K, c[W].clone(), 0, two)], 1);
    s.par(() => s.move(W, at(P.through[0], 0, .4), 1.2), () => s.move(H, at(P.through[1], 1, .4), 1.2));
    this.cue('flat', H, { shut: !!close, dir }); s.shape(this.th, c => { const e = this.ends(c), m = slack(c, K, e[0], thru); return [EW.clone(), K.clone(), ...(m.length ? m : [mid(K, e[0], .04)]), ...e]; }, 1); const kn = s.num(this.kn).at(s.t); s.par(() => s.move(W, at(P.tight[0], 0), 1.3), () => s.move(H, at(P.tight[1], 1), 1.3), () => { s.wait(.3); s.val(this.kn, f ? .8 : kn + .2, .8); }, () => { if (close) { s.wait(.2); close(); } }); if (q.U) s.num(sn).to(tS + .2, s.t - .1, 0); s.wait(.4);
    this.cue('drop', H, { dir }); if (f) { const E = this.E.clone(), X = this.X.clone(), n = 'st' + this.id + (this.nst = (this.nst || 0) + 1); s.rope(n, SILK, THR, null, 24); s.shape(n, () => [E.clone(), K.clone(), X.clone()], .01); }   /* the stitch stays visible under its knot */
    this.first = false; this.tip = at(P.tail, 0); this.tip.y = Math.max(this.tip.y, this.ht(this.tip.x, this.tip.z) + .12); const nt = this.tip.clone(); s.shape(this.tl, () => this.tline(K, nt, .2, two), .4); s.jaw(W, .6, .25); s.move(W, at(P.away, 0, .5), .7); return this;
  }
  throw_(K, turns, sg = 1, close) { return this.cloop(K, sg).wraps(turns).reach().snug(close); }
  /* ---------- drill and slip knot, from the reference film (MOVES.md) ---------- */
  /* let the loop fall off again: the empty instrument backs out along its own way in, the thread goes back to a C */
  unwrap(d = 1) { const s = this.s, q = this.wq; s.par(() => s.move(q.W, q.R(this.P.wait), d), () => s.val('w', q.ph0, d * .8), () => s.move(q.H, q.hp(this.wp(q.F, q.ph0)), d * .8)); return this; }
  /* a knot that can slide. It sits h above the wound until the other jaws push it down */
  slipAt(K, h = .9) { const s = this.s, b = ball(.1, mat(SILK), [0, 0, 0]), n = this.nslip = (this.nslip || 0) + 1, nm = 'slipk' + this.id + n, v = 'sk' + this.id + n; b.visible = false; this.sk = { K: K.clone(), h, nm, v }; s.obj(nm, grp(b), [K.x, K.y + h, K.z]); s.num(v, 0); s.ticks.push(c => { const q = c.v(v); b.visible = q > .02; b.scale.setScalar(.55 + .5 * q); }); return this; }
  /* one sliding half hitch: C, one wrap, tail back through, always with the same hand. Then the long end goes straight up and the tail stays low,
     so the hitch lies round a straight thread and can slide on it */
  hitch() {
    const s = this.s, k = this.sk, Kp = V(k.K.x, k.K.y + k.h, k.K.z), kc = c => c.obj(k.nm, [0, 0, 0]); this.cloop(Kp).wraps(1).reach();
    const q = this.wq, { H, W, x, f } = q, E = (H === 'R' ? this.E : this.X).clone(), X = (H === 'R' ? this.X : this.E).clone(), up = (a, b, c) => V(Kp.x + x * a, Kp.y + b, Kp.z + c), lg = this.id + 'lg';
    this.cue('hthru', H); if (f) { if (!s.ropes.find(r => r.name === lg)) s.rope(lg, SILK, THR, null, 30); s.shape(lg, c => [E.clone(), kc(c), X.clone()], .5); }
    s.shape(this.th, c => [...this.coil(kc(c), c[W].clone().sub(kc(c)), 1, x), ...this.ends(c)], 1); s.shape(this.tl, c => { const p = kc(c); return [p, mid(p, c[W], .04), c[W].clone()]; }, 1);
    s.par(() => s.move(W, q.R(this.P.through[0]), 1.2), () => s.move(H, q.hp(up(.9, 1.5, .6)), 1.2));
    this.cue('hup', H); s.shape(this.th, c => { const e = this.ends(c), p = kc(c); return [p, mid(p, e[0], .04), ...e]; }, 1); s.par(() => s.move(W, up(-1.5, -.3, .45), 1.2), () => s.move(H, q.hp(up(.08, 2.2, .15)), 1.3), () => { s.wait(.3); s.val(k.v, f ? .6 : 1, .8); }); s.wait(.4);
    this.cue('hdrop', H); this.first = false; this.tip = V(k.K.x - x * 1.7, k.K.y - .08, k.K.z + .5); const tp = this.tip.clone(); s.move(W, tp.clone().add(V(0, .12, 0)), .8); s.shape(this.tl, c => [kc(c), mid(Kp, tp, .15), tp.clone()], .3); s.jaw(W, .6, .2); s.move(W, up(-2, 1.7, .8), .7); return this;
  }
  /* the hand with the long end holds it straight above the knot. The other jaws open a little, sit astride the thread and push the hitches down to the wound */
  push(close) {
    const s = this.s, k = this.sk, q = this.wq, { H, W, x } = q, K = k.K, y1 = K.y + k.h;
    this.cue('pup', H); s.move(H, q.hp(V(K.x + x * .05, y1 + 2.4, K.z + .1)), 1.1);
    this.cue('pastride', H); s.jaw(W, .38, .3); s.move(W, V(K.x - x * .1, y1 + 1, K.z + .3), 1); s.move(W, V(K.x - x * .05, y1 + .36, K.z + .14), .7);
    this.cue('pdown', H); s.par(() => s.move(W, V(K.x - x * .05, K.y + .32, K.z + .14), 1.8), () => s.slide(k.nm, K.toArray(), 1.8), () => s.move(H, q.hp(V(K.x + x * .05, y1 + 2.8, K.z + .1)), 1.8), () => { if (close) { s.wait(.2); close(); } });
    s.wait(.5); const tp = this.tip = V(K.x - x * 1.7, K.y - .08, K.z + .5); s.shape(this.tl, c => [c.obj(k.nm, [0, 0, 0]), mid(K, tp, .15), tp.clone()], .3);
    this.cue('pback', H); s.par(() => { s.move(W, V(K.x - x * 1.6, K.y + 1.7, K.z + .7), .9); s.jaw(W, 0, .2); }, () => s.move(H, q.hp(V(K.x + x * .6, K.y + 2.2, K.z + .5)), .9)); return this;
  }
  /* the same push on a knot that already lies on the wound */
  press(K, close) {
    const s = this.s, q = this.wq, H = this.hold, W = other(H), x = SG[H];
    this.cue('pup', H); s.move(H, q.hp(V(K.x + x * .05, K.y + 2.6, K.z + .1)), 1.1);
    this.cue('pastride', H); s.jaw(W, .38, .3); s.move(W, V(K.x - x * .1, K.y + 1.5, K.z + .3), 1);
    this.cue('pdown', H); s.par(() => s.move(W, V(K.x - x * .05, K.y + .32, K.z + .14), 1.5), () => { if (close) { s.wait(.2); close(); } }); s.wait(.5);
    this.cue('pback', H); s.par(() => { s.move(W, V(K.x - x * 1.6, K.y + 1.7, K.z + .7), .9); s.jaw(W, 0, .2); }, () => s.move(H, q.hp(V(K.x + x * .6, K.y + 2.2, K.z + .5)), .9)); return this;
  }
  /* the place of the next knot. Every knot has its own size channel, so an earlier one stays as it is */
  knotAt(K) { const s = this.s, k = ball(.11, mat(SILK), [K.x, K.y, K.z], s.root), n = this.kn = 'knot' + this.id + (this.nkn = (this.nkn || 0) + 1); this.kball = k; s.num(n, 0); s.ticks.push(c => { const v = c.v(n); k.visible = v > .02; k.scale.set(1.1 * v, .8 * v, v); }); return this; }
  /* the throws of a square knot, each under its own heading. n = words in front of the heading, null = no headings.
     One hand keeps the long end for all of them: the hand on the side the thread did not come out on, so the first throw draws it across the wound.
     U knot: the other jaws go inside the U, outside it, inside it. C knot: the wrap goes over, under, over */
  tie(K, throws = [2, 1, 1], close, n = '', tn) { throws.forEach((m, i) => { if (n !== null) part(this.s, PT['t' + Math.min(i, 2)](n, m === 2, this.knot !== 'u'), i || tn === undefined ? {} : { n: tn }); if (!i) this.tgive(this.X.x <= this.E.x ? 'R' : 'L', K); this.throw_(K, m, i % 2 ? -1 : 1, i ? undefined : close); }); return this; }
  /* swap one hand for scissors and cut both ends */
  /* only the tail: the long end goes on with the seam. Then the forceps come back */
  cutTail(K, kind = 'maryland') { this.cut(K, true); return this.recut(kind); }
  cut(K, one) { const s = this.s, H = this.hold, W = other(H), x = W === 'L' ? -1 : 1; this.Kc = K.clone(); this.cue('chold', H); s.move(H, [K.x - x * 2.4, K.y + 1.7, K.z + .4], 1);
    this.cue('cswap', H); s.swap(W, null); s.enter(W, 'scissors', [K.x + x * 2, K.y + 1.7, K.z + .6], 1.8);
    this.cue('csee', H); s.jaw(W, .7, .3); s.move(W, [K.x + x * .6, K.y + .28, K.z + .24], .9); s.wait(.3);
    this.cue('ctail', H); s.jaw(W, 0, .3); s.shape(this.tl, () => [K.clone(), K.clone().add(V(x * .3, .15, .1)), K.clone().add(V(x * .55, .2, .2))], .15); this.loopTail = false; s.wait(.3); if (one) { s.jaw(W, 0, .1); s.move(W, [K.x + x * 2, K.y + 1.9, K.z + .8], .8); return this; }
    this.cue('clong', H); s.jaw(W, .7, .25); s.move(W, [K.x - x * .2, K.y + 1, K.z + .4], .6); const q = K.clone().add(V(-x * .5, .4, .1)); s.move(W, q, .6); s.wait(.2);
    this.cue('ccut', H); s.jaw(W, 0, .3); s.shape(this.th, () => [K.clone(), K.clone().add(V(-x * .25, .22, .05)), q.clone()], .1); s.shape(this.off, c => { const a = this.ends(c)[0]; return [q.clone().lerp(a, .55).add(V(0, -.4, .2)), q.clone().lerp(a, .8), ...this.ends(c)]; }, .01); s.wait(.3);
    this.cue('caway', H); s.par(() => s.move(H, [K.x - x * 3.2, K.y + 3.2, K.z + 1.4], 1.3), () => s.move(W, [K.x + x * 2.4, K.y + 2.4, K.z + 1], 1.1)); return this; }
  /* put the forceps back after the scissors */
  recut(kind = 'maryland') { const s = this.s, H = this.hold, W = other(H), x = SG[W], K = this.Kc; this.cue('cback2', H); s.swap(W, null); s.enter(W, kind, [K.x + x * 2.2, K.y + 2, K.z + 1], 1.5); return this; }
  /* the stitch that is now tied and cut stays where it is, and the thread and the needle are free for the next one.
     Its shape is taken from the ropes as they lie at this moment, so nothing jumps. on = name of an object it is sewn to and moves with */
  keep(on) {
    const s = this.s, c = s.mk(s.t, null), g = grp(), O = on && s.objs[on], back = O && s.q(O, s.t).invert(), at = O && s.posOf(O), loc = p => O ? p.clone().sub(at).applyQuaternion(back) : p.clone();
    const names = [this.th, this.tl, 'st' + this.id + this.nst, this.id + 'lg'], bake = [];
    for (const n of names) { const r = s.ropes.find(q => q.name === n); if (!r) continue; const P = s.ropeAt(r, c); if (!P) continue; const t = new Tube(mat(SILK, { roughness: .7 }), THR, P.length - 1, 6); t.draw(P.map(loc)); t.mesh.raycast = () => {}; shade(t.mesh, SILK); g.add(t.mesh); bake.push(n); }
    const T = s.t; this.baked = g; g.visible = false; (O ? O.m : s.root).add(g); s.ticks.push(c => { g.visible = c.t >= T; });
    for (const n of bake) s.shape(n, null, .001); return this;
  }
  /* the end of a seam: the last loop is not pulled tight and takes the place of the tail. b = the thread as it lies now */
  /* the thread of that last loop while it still stands beside the way in, k times as long as it will be in the end */
  loopOut(tip, k = 1) { const q = this.q, E = this.pt(q.C, q.yaw, q.e, q.tilt); E.y += .03; const T = E.clone().lerp(tip, k); T.y = Math.max(tip.y, this.ht(T.x, T.z) + .2) + (k - 1) * .5; return this.tline(E, T, .22, true); }
  loopEnd(b, tip, K2) { const s = this.s, n = 'seam' + this.id + (this.nsm = (this.nsm || 0) + 1), Q = b.map(q => q.clone()); s.rope(n, SILK, THR, null, 150); s.shape(n, () => Q, .01); this.loopTail = true; this.split(tip); this.knotAt(K2); return this; }
  /* the rest of the thread, with the needle, after the ends are cut. base = where it trails. It comes from the shape it has now */
  fresh(base) { const s = this.s, r = s.ropes.find(q => q.name === this.off), k = r.k[r.k.length - 1]; if (k.fn) { const f = k.fn; s.shape(this.th, f, .001); s.shape(this.off, null, .001); } this.first = true; if (base) this.set(base, 1); return this; }
  /* ---------- one whole separate stitch, every move of it ----------
     n = words in front of every heading ("Stitch 2: "), K = where the knot sits, tip = where the tail ends, throws, close = what happens when the first throw is pulled flat, bn and tn = the number of the bite part and of the first throw (see `err` in lessons.js).
     The needle may lie on the pad (first stitch) or be in the hand that tied last */
  stitch(p, o = {}) {
    const s = this.s, n = o.n || '', at = V(...p.at), K = o.K || at.clone().add(V(0, .14, 0)), H = p.H || 'R', x = SG[H], tip = o.tip || V(at.x + x * 1.5, this.y0 + .07, at.z + .5), P = o.P || (() => {});
    if (o.loaded || this.hold) this.look(at); if (!o.loaded) { if (this.hold) { part(s, PT.reload(n)); this.load(H, K); } else { part(s, PT.load(n)); this.take(H, deg(130), .9); this.look(at); } if (o.over) { this.cue('clear', H); s.move(H, o.over, 1.3); } }
    part(s, o.bite || PT.bite(n), o.bn === undefined ? {} : { n: o.bn }); this.aim(p).enter(1.1).drive(2.4).receive(.8).through(o.lead || this.base, 1.6);
    this.pull(o.to || [at.x - x * 3, at.y + 3.1, at.z + .5], [tip, mid(tip, this.E, .2), ...this.arc], 1.9, 'tail'); this.split(tip); this.knotAt(K); P();
    this.tie(K, o.throws || [2, 1, 1], o.close, n, o.tn); if (o.cut === false) return this;
    part(s, PT.cut(n)); this.cut(K); if (o.keep !== false) this.keep(o.on); return this;
  }
}
/* open wound: dark leaf shape that closes as channel n goes 1 -> 0 */
function wound(s, at, len, w, yaw = 0, n = 'slit') { const g = new THREE.Shape(); g.moveTo(0, -len / 2); g.quadraticCurveTo(w, 0, 0, len / 2); g.quadraticCurveTo(-w, 0, 0, -len / 2); const G = grp(); const m = mesh(new THREE.ShapeGeometry(g, 24), flat(0x8c2320), [0, 0, 0], G); m.rotation.x = -PI / 2; m.castShadow = false; G.position.set(...at); G.rotation.y = yaw; s.root.add(G); s.num(n, 1); s.ticks.push(c => { m.scale.x = Math.max(.05, c.v(n)); }); }
/* tug test: both ends are pulled once more and the knot must not move */
const tug = (s, w, K) => { const H = w.hold, W = other(H), x = SG[H], T = w.tip.clone(), h0 = s.tip(H);
  st(s, ['Take the tail once more', `The ${HN[W][0]} grips the end of the tail again.`, H === 'R' ? 'Hold the long end' : 'Grip the end of the tail', H === 'R' ? 'Grip the end of the tail' : 'Hold the long end', 'Each hand holds one end.', `${HN[W][1]}คีบปลายหางอีกครั้ง`]); s.jaw(W, .6, .2); s.move(W, T.clone().add(V(0, .06, 0)), 1); s.jaw(W, .05, .3); s.shape(w.tl, c => [K.clone(), mid(K, c[W], .05), c[W].clone()], .01);
  st(s, ['Tug both ends', 'Pull both ends apart, low and level, a little harder than before. A square knot does not move. A knot that slides was wrapped the same way twice.', 'Pull, low and level', 'Pull, low and level', 'You pull and nothing moves.', 'ดึงสองปลายออกจากกันในแนวราบ แรงกว่าเดิมเล็กน้อย ปมสี่เหลี่ยมจะไม่ขยับ ถ้าเลื่อนแปลว่าพันทิศเดิมซ้ำ']); s.label('Nothing moves', () => K.clone(), undefined, [0, -.2]); const pl = () => s.par(() => s.move(W, V(K.x - x * 2.5, K.y + .45, K.z + .4), .8), () => s.move(H, w.wq.hp ? V(K.x + x * 3, K.y + .9, K.z + .3) : h0, .8)); pl(); s.wait(.5);
  st(s, ['Let go of the tail', 'Open and move back. The knot stays as it is.', 'Keep the long end', 'Open, back to your side', 'The knot is still tight.', 'ปล่อยหางแล้วถอย ปมต้องยังแน่นเหมือนเดิม']); s.jaw(W, .6, .2); s.shape(w.tl, () => [K.clone(), mid(K, T, .2), T.clone()], .4); s.move(W, V(K.x - x * 2, K.y + 2, K.z + .7), .8); };
/* take the needle out of the box by its thread, as it came in */
const needleOut = (s, w) => { const H = w.hold, W = other(H), cu = .843, su = .538, Gl = V(-NR - .45 * cu, -.45 * su, 0), hang = psi => { const U = V(0, -1, 0), N = V(Math.cos(psi), 0, Math.sin(psi)), Wd = N.clone().cross(U); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(U.clone().multiplyScalar(cu).addScaledVector(Wd, -su), U.clone().multiplyScalar(su).addScaledVector(Wd, cu), N)); }, nm = HN, tx = (h, a, b) => h === 'R' ? [a, b] : [b, a];
  st(s, ['Take the thread close to the eye', `The ${nm[W][0]} grips the thread about 5 mm from the eye of the needle. Not the needle itself.`, ...tx(W, 'Grip the thread, 5 mm from the eye', 'Hold the needle still'), 'One hand holds thread, the other the needle.', `${nm[W][1]}คีบไหมห่างรูเข็มราว 5 มม. ไม่คีบตัวเข็ม`]); const g = Gl.clone().applyQuaternion(w.cur()).add(s.posOf(w.o)); s.jaw(W, .6, .2); s.move(W, g.clone().add(V(SG[W] * .7, .7, .3)), 1.2); s.move(W, g, .6); s.jaw(W, .06, .3); s.wait(.3);
  st(s, ['Let go: the needle hangs', `The ${nm[H][0]} opens. The needle swings down and hangs from its thread, point down.`, ...tx(H, 'Open, move away', 'Hold the thread still'), 'The needle hangs free, point down.', `${nm[H][1]}ปล่อย เข็มจะห้อยจากไหม ปลายชี้ลง`]); s.jaw(H, .7, .25); s.attach(W, w.nn, Gl.clone()); w.hold = W; const f0 = s.ropes.find(r => r.name === w.off).k.at(-1).fn; void f0; s.par(() => s.move(H, V(SG[H] * 2.8, w.y0 + 3.2, Z0 + 1.4), 1), () => w.rotTo(hang(W === 'L' ? .4 : 2.6), 1.2));
  st(s, ['Carry it out and count it', `Pull the ${nm[W][0]} back towards its port, needle hanging, and watch it all the way. Outside the box, count your needles. The number must be the same as before you started.`, ...tx(W, 'Back to your port, needle in view', 'Wait'), 'The needle is out and the count is right.', `ถอย${nm[W][1]}กลับไปหา port ให้เห็นเข็มห้อยตลอดทาง ออกมาแล้วนับเข็ม ต้องครบเท่าเดิม`]); { const P = PORT[W], a = s.tip(W); s.move(W, a.clone().lerp(P, .75), 2.6); } };
