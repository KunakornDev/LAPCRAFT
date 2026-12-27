/* LAPCRAFT: needle, thread and knot choreography shared by every suturing lesson.
   The knot follows the taught sequence (FLS task 5, Szabo and Berci, Edinburgh standard knot):
   hand the needle over, lay the long end in a C, the empty instrument goes into the C and stays still,
   the hand with the long end carries it over the jaws, round in front of the tip and back underneath,
   both go to the tail together, the tail is pulled back through, both ends are pulled apart low and level.
   Two shafts can never pass through each other, so the wrapping hand goes round the TIP of the other one.
   While it ties, a hand holds the needle by its front third: the point stays close to the jaws and the eye leads
   the thread round the other instrument, so the needle works as a short wand (seen in every knot of the reference film, see MOVES.md). */
'use strict';
const NR = .83, SILK = 0x1f2a44, Z0 = -1.4, UP = new THREE.Vector3(0, 1, 0);
const nPt = a => V(NR * Math.cos(a), NR * Math.sin(a), 0), SW = [-NR, 0, 0];           // 0 = needle tip, PI = where the thread joins
const mid = (a, b, k = 0) => { const m = a.clone().lerp(b, .5); m.y += k; return m; };
const PH0 = -35;                                                                         // where the wrapping hand starts on its circle, in degrees
class Sew {
  constructor(s, o = {}) {
    this.s = s; this.free = !!o.free; this.la = deg(130); this.hold = null; this.marks = 0;
    /* where the hands go during a throw, as offsets from the knot. The first number is mirrored for the other hand.
       wrap: tip of the empty instrument while it is being wrapped. wait: the same instrument before it enters the C. through: both hands after the tail is caught. tight: both hands at the end of the pull.
       tail: where the short end lies afterwards. A lesson with little room (a cup, a deep hole) gives its own numbers */
    this.P = Object.assign({ wrap: [.35, 1.5, -.35], wait: [-2.1, 2.9, 1.2], through: [[-1, .9, 1], [2, 1.3, 1]], tight: [[-2.4, .5, .4], [2.9, .9, .3]], tail: [-2, .06, .45], away: [-2, 2, .7] }, o.P);
    const g = new THREE.Group(); if (!this.free) { const P = []; for (let i = 0; i <= 24; i++) P.push(nPt(i / 24 * PI)); g.add(tubeOf(P, .028, mat(0xe3e9ee, { roughness: .25, metalness: .5 }), .06, 40, 8)); }
    this.o = s.obj('needle', g, o.rest || [1.9, (o.y ?? 1.4) + .12, Z0 + 1.6], [0, 0, deg(200)]);
    this.sw = c => c.obj('needle', this.free ? [0, 0, 0] : SW); this.base = o.tail || [V(4.6, .06, Z0 + 3.4), V(3.6, .1, Z0 + 2.6)];
    s.rope('th', SILK, .05, this.fn(this.base), 150); s.rope('tl', SILK, .05, null); s.rope('off', SILK, .05, null);
  }
  /* last points of the long end: the needle's eye, or for a bare thread the jaws that hold it and then its free end */
  ends(c) { const a = this.sw(c); if (!this.free) return [a]; const by = this.s.holdAt(this.o, c.t).by; return by && c[by].distanceTo(a) > .05 ? [c[by].clone(), a] : [a]; }
  fn(base) { return c => { const e = this.ends(c), a = e[0], b = base[base.length - 1], d = a.distanceTo(b); return [...base.map(p => p.clone()), mid(b, a, -Math.min(.5, d * .1)), ...e]; }; }
  set(base, d = .4) { this.base = base; this.s.shape('th', this.fn(base), d); return this; }
  setAt(t, base, d = .3) { this.base = base; this.s.ropes.find(r => r.name === 'th').k.push({ t, t1: t + d, fn: this.fn(base) }); }
  /* a point to hold: on the needle at angle a, or on a bare thread a cm from its end */
  loc(a) { return this.free ? V(a, 0, 0) : nPt(a); }
  gp(a) { const s = this.s; return this.loc(a).applyQuaternion(s.q(this.o, s.t)).add(s.posOf(this.o)); }
  near(th) { const c = this.o.r.at(this.s.t)[2]; return th + 2 * PI * Math.round((c - th) / (2 * PI)); }
  /* pick the needle up at local angle a */
  take(h, a = deg(130), d = .8) { const s = this.s; s.jaw(h, .7, .2); s.move(h, this.gp(a), d); s.jaw(h, .06, .25); s.attach(h, 'needle', this.loc(a)); this.la = a; const f = this.hold; this.hold = h; if (f && f !== h) s.jaw(f, .6, .2); return this; }
  pose(p) { const dx = p.dx ?? .41, h = Math.sqrt(NR * NR - dx * dx), H = p.H || 'R'; return { dx, h, H, far: p.far, O: other(H), g: H === 'R' ? 1 : -1, yaw: (p.yaw || 0) + (H === 'L' ? PI : 0), at: V(...p.at), C: V(...p.at).add(V(0, h, 0)), e: 2 * PI - Math.atan2(h, dx), x: PI + Math.atan2(h, dx) }; }
  pt(C, yaw, a) { return nPt(a).applyAxisAngle(UP, yaw).add(C); }
  loc3(q, x, y) { return V(x, y, 0).applyAxisAngle(UP, q.yaw).add(q.at); }
  aim(p) { const s = this.s, q = this.q = this.pose(p), a = this.la; q.th0 = this.near(q.e + deg(10)); q.thm = q.th0 - (q.e + deg(10)) + q.x - deg(14); const C = q.C.clone().add(V(q.g * .5, 1.5, .1)); s.par(() => s.move(q.H, this.pt(C, q.yaw, q.th0 + a), 1.2), () => s.turn('needle', [0, q.yaw, q.th0], 1.1), () => { s.jaw(q.O, .5); s.move(q.O, q.at.clone().add(V(-q.g * (p.far ?? 1.5), p.far ? 1.7 : 1.1, .6)), 1); }); return this; }   /* the other hand waits at the exit, close and low, ready to catch the point (film 2, see MOVES.md) */
  enter(d = 1) { const q = this.q; this.s.move(q.H, this.pt(q.C, q.yaw, q.th0 + this.la), d); return this; }
  turn(h, t0, t1, a, d) { const s = this.s, q = this.q, n = 16, T = s.t; d *= s.k; for (let i = 1; i <= n; i++) { const th = t0 + (t1 - t0) * smooth(i / n), A = T + d * (i - 1) / n, B = T + d * i / n; this.o.r.to(A, B, [0, q.yaw, th], true); s.ch[h].to(A, B, this.pt(q.C, q.yaw, th + a).toArray(), true); } s.t = T + d; return this; }
  drive(d = 2.2) { const s = this.s, q = this.q; s.par(() => this.turn(q.H, q.th0, q.thm, this.la, d), () => s.roll(q.H, -70 * q.g, d)); return this; }
  receive(d = .7) { const s = this.s, q = this.q, a = deg(9); s.move(q.O, this.pt(q.C, q.yaw, q.thm + a), d); s.jaw(q.O, .05, .25); s.wait(.1); s.attach(q.O, 'needle', this.loc(a)); this.la = a; this.hold = q.O; s.jaw(q.H, .7, .2); s.par(() => s.move(q.H, q.at.clone().add(q.far ? V(q.g * 2, 1.6, .5) : V(q.g * 1.35, .75, .55)), .6), () => s.roll(q.H, 0, .6)); return this; }   /* the needle hand lets go and stays low beside the entry: it steadies the tissue while the other hand draws the needle out */
  /* thread follows the needle through the tissue */
  through(lead, d = 1.4) { const s = this.s, q = this.q, E = this.E = this.loc3(q, q.dx, .03), X = this.X = this.loc3(q, -q.dx, .03), arc = [E, this.loc3(q, q.dx * .55, -.42), this.loc3(q, -q.dx * .55, -.42), X]; this.turn(q.O, q.thm, q.thm + (deg(62) - q.x + deg(14)), this.la, d); this.setAt(s.t - d * s.k * .5, [...(lead || []), ...arc], .25); this.arc = arc; return this; }
  pull(to, base, d = 1.6) { const s = this.s; if (base) this.set(base, d); s.move(this.hold, to, d); return this; }
  /* whole stitch in one go */
  bite(p, lead, to, tight) { this.aim(p).enter().drive().receive().through(lead); return this.pull(to || V(...p.at).add(V(-this.q.g * 2.6, 2.8, .5)), tight, 1.2); }
  /* short tail left beside the entry, ready to tie */
  split(tip) { this.tip = tip; const E = this.E, X = this.X; this.s.t += .02; this.s.shape('tl', () => [E.clone(), mid(E, tip, .22), tip.clone()], .01); this.set([X], .01); this.first = true; return this; }

  /* ---------- hand the long end over ----------
     The two grips sit side by side, each on the side of its own hand, so the shafts never cross.
     A needle is taken at two thirds from its point, and between throws nearer its eye; a bare thread a little further from its end. */
  give(to, K, at) {
    const s = this.s, f = this.hold; if (f === to) { if (!this.free && at === undefined && this.la < deg(100)) { this.give(other(to), K, this.la < deg(45) ? deg(72) : deg(18)); return this.give(to, K, deg(125)); } return this; }
    const sf = SG[f], st = SG[to], la = this.la, M = V(K.x, K.y + 2.3, K.z + 1.7); let a, rz, half;
    if (this.free) { a = la > .4 ? .1 : .75; rz = (a > la) === (to === 'R') ? 0 : PI; half = Math.abs(a - la) / 2; }
    else { a = at ?? (la < deg(80) || la > deg(140) ? deg(120) : deg(160)); rz = ((a > la) === (to === 'R') ? deg(270) : deg(90)) - (la + a) / 2; half = NR * Math.sin(Math.abs(a - la) / 2); }
    half = Math.max(half, .32);
    s.par(() => s.turn('needle', [0, 0, this.near(rz)], 1), () => s.move(f, [M.x + sf * half, M.y, M.z], 1), () => { s.jaw(to, .7, .3); s.move(to, [M.x + st * (half + 1.5), M.y + .5, M.z + .3], .9); });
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
  /* the long end while it is being wrapped: from the tissue, through the C, round the jaws, to the hand */
  wrapLine(c, q) {
    const F = this.wf(c[q.W], q.W, q.sg), w = c.v('w'), e = this.ends(c), A = q.A, P = [A.clone()], deg1 = PI / 180;
    const ang = p => { const v = p.clone().sub(F.O); return Math.atan2(v.dot(F.en), v.dot(F.er)) / deg1; }; let tA = ang(A); tA += 360 * Math.round((PH0 - 90 - tA) / 360);
    const H = []; if (w > PH0 + 20) for (let t = tA + 75, end = w - 75; t < end + 1e-6; t = t + 30 > end && t < end ? end : t + 30) H.push(F.O.clone().addScaledVector(F.er, Math.cos(t * deg1) * .3).addScaledVector(F.en, Math.sin(t * deg1) * .3).addScaledVector(F.a, .25 - .22 * (t - tA) / 360));
    const to = H[0] || e[0], k = c.v('wb') * (1 - .7 * clamp((w - PH0) / 360, 0, 1));           // slack left in the C
    q.L.forEach((p, i) => P.push(A.clone().lerp(to, (i + 1) / 4).lerp(p, k)));
    return [...P, ...H, ...e];
  }
  /* 1: the hand with the long end sweeps it across and back, so the thread lies in a C. The empty instrument then goes into the C */
  cloop(K, sg = 1) {
    const s = this.s, H = this.hold, W = other(H), x = SG[H], f = this.first, r = (a, b, c) => V(K.x + a, K.y + b, K.z + c), R = p => r(x * p[0], p[1], p[2]);
    /* needle held by its front third: turn it so the eye points down and across at the other instrument. lead = from the eye up to the jaws that hold the needle; the eye, not the jaws, then follows the taught path */
    const front = !this.free && this.la < deg(100), rz = this.free ? deg(x > 0 ? 240 : 300) : front ? deg(x > 0 ? 45 : 135) - this.la / 2 : deg(x > 0 ? 120 : 240) - this.la, lead = front ? nPt(this.la).sub(V(...SW)).applyAxisAngle(V(0, 0, 1), rz) : V(0, 0, 0), hp = p => p.clone().add(lead), cw = front ? .8 : 1.3;
    /* the two meet half-way: the other instrument waits a little on its own side, so neither shaft has to lean out */
    const TW = R(this.P.wrap).addScaledVector(V(lead.x, 0, 0), -.5);
    const q = this.wq = { K, H, W, x, f, sg, r, R, TW, lead, hp, A: f ? this.X.clone() : K.clone(), D: f ? this.E.clone() : K.clone(), F: this.wf(TW, W, sg), L: [r(-x * .9, .1, .8), r(-x * .7, .3, 1.7), r(x * .2, .9, 2.2)] };
    s.num('w', PH0); s.num('wb', 0); s.val('w', PH0, .01); s.val('wb', 0, .01); s.shape('th', c => this.wrapLine(c, q), .5);
    s.par(() => { s.move(H, hp(r(-x * .6, 1.2, 1.5)), 1); s.move(H, hp(r(x * cw, 1.7, 2)), .9); }, () => s.turn('needle', [0, 0, this.near(rz)], 1), () => { s.jaw(W, 0, .25); s.move(W, R(this.P.wait), .8); }, () => { s.wait(.7); s.val('wb', 1, 1.1); });
    s.move(W, TW, 1); return this;
  }
  /* 2: over the jaws, round in front of the tip, back underneath. Once for a single throw, twice for a double */
  wraps(turns = 1) { const s = this.s, q = this.wq, a1 = PH0 + 360 * turns; s.move(q.H, q.hp(this.wp(q.F, PH0)), .6); s.path(q.H, u => q.hp(this.wp(q.F, PH0 + (a1 - PH0) * u)), 2.4 * turns + .4, Math.ceil(24 * turns), (u, a, b) => s.num('w').to(a, b, PH0 + (a1 - PH0) * u, true)); return this; }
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
    if (f) { const E = this.E.clone(), X = this.X.clone(), n = 'st' + (this.nst = (this.nst || 0) + 1); s.rope(n, SILK, .05, null, 24); s.shape(n, () => [E.clone(), K.clone(), X.clone()], .01); }   /* the stitch stays visible under its knot */
    this.first = false; this.tip = R(P.tail); const nt = this.tip.clone(); s.shape('tl', () => [K.clone(), mid(K, nt, .2), nt.clone()], .4); s.jaw(W, .6, .2); s.move(W, R(P.away), .5); return this;
  }
  throw_(K, turns, sg = 1, close) { return this.cloop(K, sg).wraps(turns).reach().snug(close); }
  /* ---------- drill and slip knot, from the reference film (MOVES.md) ---------- */
  /* let the loop fall off again: the empty instrument backs out along its own way in, the thread goes back to a C */
  unwrap(d = .8) { const s = this.s, q = this.wq; s.par(() => s.move(q.W, q.R(this.P.wait), d), () => s.val('w', PH0, d * .8), () => s.move(q.H, q.hp(this.wp(q.F, PH0)), d * .8)); return this; }
  /* a knot that can slide. It sits h above the wound until the other jaws push it down */
  slipAt(K, h = .9) { const s = this.s, b = ball(.15, mat(SILK), [0, 0, 0]); b.visible = false; this.sk = { K: K.clone(), h }; s.obj('slipk', grp(b), [K.x, K.y + h, K.z]); s.num('sk', 0); s.ticks.push(c => { const v = c.v('sk'); b.visible = v > .02; b.scale.setScalar(.55 + .5 * v); }); return this; }
  /* one sliding half hitch: C, one wrap, tail back through, always with the same hand. Then the long end goes straight up and the tail stays low,
     so the hitch lies round a straight thread and can slide on it */
  hitch() {
    const s = this.s, k = this.sk, Kp = V(k.K.x, k.K.y + k.h, k.K.z), kc = c => c.obj('slipk', [0, 0, 0]); this.cloop(Kp).wraps(1).reach();
    const q = this.wq, { H, W, x, f } = q, E = (H === 'R' ? this.E : this.X).clone(), X = (H === 'R' ? this.X : this.E).clone(), up = (a, b, c) => V(Kp.x + x * a, Kp.y + b, Kp.z + c);
    if (f) { s.rope('lg', SILK, .05, null, 30); s.shape('lg', c => [E.clone(), kc(c), X.clone()], .5); }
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
  knotAt(K) { const s = this.s, k = ball(.16, mat(SILK), [K.x, K.y, K.z], s.root); s.num('knot', 0); s.ticks.push(c => { const v = c.v('knot'); k.visible = v > .02; k.scale.set(1.1 * v, .8 * v, v); }); return this; }
  tie(K, throws = [2, 1, 1], close) { throws.forEach((n, i) => { this.tgive(i === 0 ? (this.X.x <= this.E.x ? 'R' : 'L') : other(this.hold), K); this.throw_(K, n, 1, close); }); return this; }
  /* swap one hand for scissors and cut both ends */
  cut(K) { const s = this.s, H = this.hold, W = other(H), x = W === 'L' ? -1 : 1; s.move(H, [K.x - x * 2.4, K.y + 1.7, K.z + .4], .6); s.swap(W, null); s.enter(W, 'scissors', [K.x + x * 2, K.y + 1.7, K.z + .6], 1.6); s.jaw(W, .7, .2); s.move(W, [K.x + x * .6, K.y + .28, K.z + .24], .7); s.jaw(W, 0, .2); s.shape('tl', () => [K.clone(), K.clone().add(V(x * .3, .15, .1)), K.clone().add(V(x * .55, .2, .2))], .15); s.jaw(W, .7, .2); s.move(W, [K.x - x * .2, K.y + 1, K.z + .4], .4); const q = K.clone().add(V(-x * .5, .4, .1)); s.move(W, q, .5); s.jaw(W, 0, .2); s.shape('th', () => [K.clone(), K.clone().add(V(-x * .25, .22, .05)), q.clone()], .1); s.shape('off', c => { const a = this.ends(c)[0]; return [q.clone().lerp(a, .55).add(V(0, -.4, .2)), q.clone().lerp(a, .8), ...this.ends(c)]; }, .01); s.par(() => s.move(H, [K.x - x * 4, K.y + 4, K.z + 2], 1.2), () => s.move(W, [K.x + x * 2.4, K.y + 2.4, K.z + 1], 1)); return this; }
  /* a finished stitch that simply appears */
  mark(p, on = false) { const q = this.pose(p), g = new THREE.Group(), m = mat(SILK); g.add(tubeOf([V(q.dx, -.1, 0), V(q.dx, .05, 0), V(0, .09, 0), V(-q.dx, .05, 0), V(-q.dx, -.1, 0)], .05, m)); ball(.14, m, [0, .13, 0], g); g.add(tubeOf([V(0, .14, 0), V(.2, .3, .1), V(.34, .34, .28)], .05, m)); g.add(tubeOf([V(0, .14, 0), V(-.2, .3, .1), V(-.3, .34, .28)], .05, m)); const o = this.s.obj('mk' + this.marks++, g, p.at, [0, p.yaw || 0, 0]); o.v.k[0].v = on; return o.name; }
}
/* open wound: dark leaf shape that closes as channel n goes 1 -> 0 */
function wound(s, at, len, w, yaw = 0, n = 'slit') { const g = new THREE.Shape(); g.moveTo(0, -len / 2); g.quadraticCurveTo(w, 0, 0, len / 2); g.quadraticCurveTo(-w, 0, 0, -len / 2); const G = grp(); const m = mesh(new THREE.ShapeGeometry(g, 24), flat(0x8c2320), [0, 0, 0], G); m.rotation.x = -PI / 2; m.castShadow = false; G.position.set(...at); G.rotation.y = yaw; s.root.add(G); s.num(n, 1); s.ticks.push(c => { m.scale.x = Math.max(.05, c.v(n)); }); }
