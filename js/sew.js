/* LAPCRAFT: needle, thread and knot choreography shared by every suturing lesson */
'use strict';
const NR = .83, SILK = 0x1f2a44, Z0 = -1.4, UP = new THREE.Vector3(0, 1, 0);
const nPt = a => V(NR * Math.cos(a), NR * Math.sin(a), 0), SW = [-NR, 0, 0];           // 0 = needle tip, PI = where the thread joins
const mid = (a, b, k = 0) => { const m = a.clone().lerp(b, .5); m.y += k; return m; };
class Sew {
  constructor(s, o = {}) {
    this.s = s; this.free = !!o.free; this.la = deg(130); this.hold = null; this.marks = 0;
    const g = new THREE.Group(); if (!this.free) { const P = []; for (let i = 0; i <= 24; i++) P.push(nPt(i / 24 * PI)); g.add(tubeOf(P, .028, mat(0xe3e9ee, { roughness: .25, metalness: .5 }), .06, 40, 8)); }
    this.o = s.obj('needle', g, o.rest || [1.9, (o.y ?? 1.4) + .12, Z0 + 1.6], [0, 0, deg(200)]);
    this.sw = c => c.obj('needle', this.free ? [0, 0, 0] : SW); this.base = o.tail || [V(4.6, .06, Z0 + 3.4), V(3.6, .1, Z0 + 2.6)];
    s.rope('th', SILK, .05, this.fn(this.base), 150); s.rope('tl', SILK, .05, null); s.rope('off', SILK, .05, null);
  }
  fn(base) { return c => { const a = this.sw(c), b = base[base.length - 1], d = a.distanceTo(b); return [...base.map(p => p.clone()), mid(b, a, -Math.min(.5, d * .1)), a]; }; }
  set(base, d = .4) { this.base = base; this.s.shape('th', this.fn(base), d); return this; }
  setAt(t, base, d = .3) { this.base = base; this.s.ropes.find(r => r.name === 'th').k.push({ t, t1: t + d, fn: this.fn(base) }); }
  loc(a) { return this.free ? V(0, 0, 0) : nPt(a); }
  gp(a) { const s = this.s; return this.loc(a).applyQuaternion(s.q(this.o, s.t)).add(s.posOf(this.o)); }
  near(th) { const c = this.o.r.at(this.s.t)[2]; return th + 2 * PI * Math.round((c - th) / (2 * PI)); }
  /* pick the needle up at local angle a */
  take(h, a = deg(130), d = .8) { const s = this.s; s.jaw(h, .7, .2); s.move(h, this.gp(a), d); s.jaw(h, .06, .25); s.attach(h, 'needle', this.loc(a)); this.la = a; const f = this.hold; this.hold = h; if (f && f !== h) s.jaw(f, .6, .2); return this; }
  pose(p) { const dx = p.dx ?? .41, h = Math.sqrt(NR * NR - dx * dx), H = p.H || 'R'; return { dx, h, H, O: other(H), g: H === 'R' ? 1 : -1, yaw: (p.yaw || 0) + (H === 'L' ? PI : 0), at: V(...p.at), C: V(...p.at).add(V(0, h, 0)), e: 2 * PI - Math.atan2(h, dx), x: PI + Math.atan2(h, dx) }; }
  pt(C, yaw, a) { return nPt(a).applyAxisAngle(UP, yaw).add(C); }
  loc3(q, x, y) { return V(x, y, 0).applyAxisAngle(UP, q.yaw).add(q.at); }
  aim(p) { const s = this.s, q = this.q = this.pose(p), a = this.la; q.th0 = this.near(q.e + deg(10)); q.thm = q.th0 - (q.e + deg(10)) + q.x - deg(14); const C = q.C.clone().add(V(q.g * .5, 1.5, .1)); s.par(() => s.move(q.H, this.pt(C, q.yaw, q.th0 + a), 1.2), () => s.turn('needle', [0, q.yaw, q.th0], 1.1), () => { s.jaw(q.O, .5); s.move(q.O, q.at.clone().add(V(-q.g * 2, 1.7, .6)), 1); }); return this; }
  enter(d = 1) { const q = this.q; this.s.move(q.H, this.pt(q.C, q.yaw, q.th0 + this.la), d); return this; }
  turn(h, t0, t1, a, d) { const s = this.s, q = this.q, n = 16, T = s.t; d *= s.k; for (let i = 1; i <= n; i++) { const th = t0 + (t1 - t0) * smooth(i / n), A = T + d * (i - 1) / n, B = T + d * i / n; this.o.r.to(A, B, [0, q.yaw, th], true); s.ch[h].to(A, B, this.pt(q.C, q.yaw, th + a).toArray(), true); } s.t = T + d; return this; }
  drive(d = 2.2) { const s = this.s, q = this.q; s.par(() => this.turn(q.H, q.th0, q.thm, this.la, d), () => s.roll(q.H, -70 * q.g, d)); return this; }
  receive(d = .7) { const s = this.s, q = this.q, a = deg(9); s.move(q.O, this.pt(q.C, q.yaw, q.thm + a), d); s.jaw(q.O, .05, .25); s.wait(.1); s.attach(q.O, 'needle', this.loc(a)); this.la = a; this.hold = q.O; s.jaw(q.H, .7, .2); s.par(() => s.move(q.H, q.at.clone().add(V(q.g * 2, 1.6, .5)), .6), () => s.roll(q.H, 0, .6)); return this; }
  /* thread follows the needle through the tissue */
  through(lead, d = 1.4) { const s = this.s, q = this.q, E = this.E = this.loc3(q, q.dx, .03), X = this.X = this.loc3(q, -q.dx, .03), arc = [E, this.loc3(q, q.dx * .55, -.42), this.loc3(q, -q.dx * .55, -.42), X]; this.turn(q.O, q.thm, q.thm + (deg(62) - q.x + deg(14)), this.la, d); this.setAt(s.t - d * s.k * .5, [...(lead || []), ...arc], .25); this.arc = arc; return this; }
  pull(to, base, d = 1.6) { const s = this.s; if (base) this.set(base, d); s.move(this.hold, to, d); return this; }
  /* whole stitch in one go */
  bite(p, lead, to, tight) { this.aim(p).enter().drive().receive().through(lead); return this.pull(to || V(...p.at).add(V(-this.q.g * 2.6, 2.8, .5)), tight, 1.2); }
  /* short tail left beside the entry, ready to tie */
  split(tip) { this.tip = tip; const E = this.E, X = this.X; this.s.t += .02; this.s.shape('tl', () => [E.clone(), mid(E, tip, .22), tip.clone()], .01); this.set([X], .01); this.first = true; return this; }
  give(to, K) { const s = this.s, f = this.hold; if (f === to) return this; const x = f === 'L' ? -1 : 1, a = this.la > 1 ? deg(40) : deg(130); s.par(() => s.turn('needle', [0, 0, this.near(deg(f === 'L' ? 150 : 30))], .9), () => s.move(f, [K.x + x * .8, K.y + 3.2, K.z + .4], .9), () => { s.jaw(to, .7); s.move(to, [K.x - x * 1.7, K.y + 3.4, K.z + .5], .8); }); s.move(to, this.gp(a), .45); s.jaw(to, .06, .25); s.wait(.08); s.attach(to, 'needle', this.loc(a)); this.la = a; this.hold = to; s.jaw(f, .7, .2); s.move(f, [K.x + x * 2, K.y + 2.2, K.z + .4], .5); return this; }
  /* one throw: the holding hand H wraps the thread round the empty instrument, which then takes the tail */
  throw_(K, turns, sg = 1, close) {
    const s = this.s, H = this.hold, W = other(H), x = H === 'R' ? 1 : -1, f = this.first, sw = this.sw, A = f ? this.X.clone() : K.clone(), D = f ? this.E.clone() : K.clone(), dir = -x * sg, a0 = H === 'R' ? .1 : PI - .1, r = (a, b, c) => [K.x + a, K.y + b, K.z + c];
    s.num('w', 0); s.val('w', 0, .01); s.jaw(W, 0, .2); s.par(() => s.move(W, r(-x * .2, 1.2, .1), .8), () => s.move(H, r(x * 1.9, 2.3, .8), .8));
    s.shape('th', c => { const w = c.v('w'), P = [A.clone(), A.clone().add(V(-x * .12, .5, .08))], n = Math.max(2, Math.ceil(w * 10)); if (w > .04) for (let i = 0; i <= n; i++) P.push(c.tool[W].around(1 - .35 * i / n * w / turns, a0 + dir * 2 * PI * w * i / n, .36)); else P.push(A.clone().add(V(x * .5, 1.5, .4))); P.push(sw(c)); return P; }, .4);
    s.par(() => s.orbit(H, W, turns * dir, a0, 1.4, .9, .6, 1.4 * turns + .3), () => { s.wait(.5); s.val('w', turns, 1.4 * turns - .2, true); });
    const tl = this.tip.clone(); s.par(() => { s.jaw(W, .5, .25); s.move(W, tl.clone().add(V(0, .05, 0)), .8); s.jaw(W, .05, .25); }, () => s.move(H, r(x * 1.7, 1.8, .5), .8));
    s.shape('tl', c => [D.clone(), mid(D, c[W], .18), c[W].clone()], .01); const EH = f ? (H === 'R' ? this.E : this.X) : K, EW = f ? (H === 'R' ? this.X : this.E) : K;
    s.shape('th', c => { const a = sw(c); return [EW.clone(), K.clone(), mid(K, a, .04), a]; }, .8); s.shape('tl', c => [EH.clone(), K.clone(), mid(K, c[W]), c[W].clone()], .8);
    s.num('knot', 0); const kn = s.num('knot').at(s.t); s.par(() => s.move(W, r(-x * 2.5, .8, .4), 1.2), () => s.move(H, r(x * 2.9, 1, .3), 1.2), () => { s.wait(.4); s.val('knot', f ? .8 : kn + .2, .7); }, () => { if (f && close) { s.wait(.3); close(); } }); s.wait(.3);
    this.first = false; this.tip = V(K.x - x * 1.4, K.y + .06, K.z + .5); const nt = this.tip.clone(); s.shape('tl', () => [K.clone(), mid(K, nt, .2), nt.clone()], .4); s.jaw(W, .6, .2); s.move(W, r(-x * 2, 2, .5), .45); return this;
  }
  knotAt(K) { const s = this.s, k = ball(.16, mat(SILK), [K.x, K.y, K.z], s.root); s.num('knot', 0); s.ticks.push(c => { const v = c.v('knot'); k.visible = v > .02; k.scale.set(1.1 * v, .8 * v, v); }); return this; }
  tie(K, throws = [2, 1, 1], close) { throws.forEach((n, i) => { this.give(i === 0 ? (this.X.x <= this.E.x ? 'R' : 'L') : other(this.hold), K); this.throw_(K, n, 1, close); }); return this; }
  /* swap one hand for scissors and cut both ends */
  cut(K) { const s = this.s, H = this.hold, W = other(H), x = W === 'L' ? -1 : 1, silk = this.sw; s.move(H, [K.x - x * 2.4, K.y + 1.7, K.z + .4], .5); s.swap(W, null); s.enter(W, 'scissors', [K.x + x * 2, K.y + 1.7, K.z + .6], 1); s.jaw(W, .7, .2); s.move(W, [K.x + x * .6, K.y + .28, K.z + .24], .6); s.jaw(W, 0, .2); s.shape('tl', () => [K.clone(), K.clone().add(V(x * .3, .15, .1)), K.clone().add(V(x * .55, .2, .2))], .15); s.jaw(W, .7, .2); s.move(W, [K.x - x * .2, K.y + 1, K.z + .4], .4); const q = K.clone().add(V(-x * .5, .4, .1)); s.move(W, q, .4); s.jaw(W, 0, .2); s.shape('th', () => [K.clone(), K.clone().add(V(-x * .25, .22, .05)), q.clone()], .1); s.shape('off', c => { const a = silk(c); return [q.clone().lerp(a, .55).add(V(0, -.4, .2)), q.clone().lerp(a, .8), a]; }, .01); s.par(() => s.move(H, [K.x - x * 4, K.y + 4, K.z + 2], 1.2), () => s.move(W, [K.x + x * 2.4, K.y + 2.4, K.z + 1], 1)); return this; }
  /* a finished stitch that simply appears */
  mark(p, on = false) { const q = this.pose(p), g = new THREE.Group(), m = mat(SILK); g.add(tubeOf([V(q.dx, -.1, 0), V(q.dx, .05, 0), V(0, .09, 0), V(-q.dx, .05, 0), V(-q.dx, -.1, 0)], .05, m)); ball(.14, m, [0, .13, 0], g); g.add(tubeOf([V(0, .14, 0), V(.2, .3, .1), V(.34, .34, .28)], .05, m)); g.add(tubeOf([V(0, .14, 0), V(-.2, .3, .1), V(-.3, .34, .28)], .05, m)); const o = this.s.obj('mk' + this.marks++, g, p.at, [0, p.yaw || 0, 0]); o.v.k[0].v = on; return o.name; }
}
/* open wound: dark leaf shape that closes as channel n goes 1 -> 0 */
function wound(s, at, len, w, yaw = 0, n = 'slit') { const g = new THREE.Shape(); g.moveTo(0, -len / 2); g.quadraticCurveTo(w, 0, 0, len / 2); g.quadraticCurveTo(-w, 0, 0, -len / 2); const G = grp(); const m = mesh(new THREE.ShapeGeometry(g, 24), flat(0x8c2320), [0, 0, 0], G); m.rotation.x = -PI / 2; m.castShadow = false; G.position.set(...at); G.rotation.y = yaw; s.root.add(G); s.num(n, 1); s.ticks.push(c => { m.scale.x = Math.max(.05, c.v(n)); }); }
