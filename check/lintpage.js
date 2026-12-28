/* injected into check/harness.html: realism lints for one show. Everything is measured from the built scene, so it holds for every lesson. */
function lintShow(id, dt = 0.12) {
  Stage.init(); const s = new Show(SHOWS[id]); usePorts(s.def.ports); Stage.scene.add(s.root); const tools = Stage.tools;
  const rc = new THREE.Raycaster(), ropeM = new Set(s.ropes.map(r => r.tube.mesh)), tops = s.root.children, MR = THREE.Mesh.prototype.raycast;
  const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const inOuter = o => { if (!s.outer) return false; for (let p = o; p; p = p.parent) if (p === s.outer) return true; return false; };
  const own = new Map(), owner = o => { if (own.has(o)) return own.get(o); let n = null; for (let p = o; p && p !== s.root; p = p.parent) { for (const k in s.objs) if (s.objs[k].m === p) { n = k; break; } if (n) break; if (p.parent === s.root) n = '#' + tops.indexOf(p); } own.set(o, n); return n; };
  const all = []; s.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !ropeM.has(o) && o.raycast === MR && o.geometry && o.geometry.attributes.position && !inOuter(o)) { const m = Array.isArray(o.material) ? o.material[0] : o.material; if (m && m.transparent && m.opacity < .8) return; if (m && m.depthTest === false) return; all.push(o); } });
  for (const o of all) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) m.side = THREE.DoubleSide;
  const col = o => { const m = Array.isArray(o.material) ? o.material[0] : o.material; return m && m.color ? m.color.getHexString() : ''; };
  const DIRS = [V(0, 1, 0), V(0, -1, 0), V(1, 0, 0), V(-1, 0, 0)], nm = new THREE.Matrix3();
  /* which closed meshes is the point p inside? Map mesh -> [least distance to its surface along the four rays, distance straight up] */
  function inside(p, cand) {
    let res = null;
    for (let d = 0; d < 4; d++) {
      rc.set(p, DIRS[d]); rc.far = 40; const hits = rc.intersectObjects(cand, false), cur = new Map(), seen = new Set();
      for (const h of hits) { if (seen.has(h.object)) continue; seen.add(h.object); if (!h.face) continue; nm.getNormalMatrix(h.object.matrixWorld); if (h.face.normal.clone().applyMatrix3(nm).normalize().dot(DIRS[d]) > .05) cur.set(h.object, h.distance); }
      if (d === 0) { res = new Map(); for (const [m, x] of cur) res.set(m, [x, x]); } else for (const [m, v] of res) { if (!cur.has(m)) res.delete(m); else v[0] = Math.min(v[0], cur.get(m)); }
      if (!res.size) return null;
    }
    return res;
  }
  const jawPts = T => { const K = KIND[T.kind], k = T.kinds[T.kind], out = []; if (!K.L) return out;
    for (const j of k.jaws) for (const f of [.3, .6, .9]) { const u = K.L * f, loc = K.blade ? V(j.side * K.hs(u) * .5, j.side * .04 + K.cy(u), -u) : V(j.side * K.t(u) * .55, K.cy(u), -u); out.push([loc.applyMatrix4(j.matrixWorld), 'jaw']); }
    for (const z of [K.L + .6, K.L + 2.5, K.L + 5, K.L + 8]) out.push([V(0, 0, z).applyMatrix4(T.spin.matrixWorld), 'shaft']); return out; };
  const ptsOf = new Map(), objPts = o => { if (ptsOf.has(o)) return ptsOf.get(o); let P = []; o.m.traverse(m => { if (m.isMesh && all.includes(m)) { const a = m.geometry.attributes.position, n = a.count, st = Math.max(1, Math.floor(n / 30)); for (let i = 0; i < n; i += st) P.push([m, new THREE.Vector3().fromBufferAttribute(a, i)]); } }); if (P.length > 70) { const k = Math.ceil(P.length / 70); P = P.filter((_, i) => i % k === 0); } ptsOf.set(o, P); return P; };
  const ownMesh = new Map(), meshesOf = o => { if (!ownMesh.has(o)) { const S = new Set(); o.m.traverse(m => S.add(m)); ownMesh.set(o, S); } return ownMesh.get(o); };
  const F = new Map(), flag = (type, step, a, b, depth, t, add = dt) => { const k = [type, step, a, b].join('|'), r = F.get(k) || { type, step, a, b, max: 0, at: 0, dur: 0 }; if (depth > r.max) { r.max = depth; r.at = t; } r.dur += add; F.set(k, r); };
  const segD = (p, a, b) => { const ab = b.clone().sub(a), u = clamp(p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1e-9), 0, 1); return a.clone().addScaledVector(ab, u).distanceTo(p); };
  const steps = s.steps.map(st => ({ title: st.title, t0: st.t0, t1: st.t1, active: 0, needle: 0, nAt: 0, nIn: '', entry: [] }));
  let prev = null, fi = 0; const box3 = new THREE.Box3(), needle = s.objs.needle && s.objs.needle.m.children.length ? s.objs.needle : null; let tipIn = false;
  for (let t = 0; t < s.dur; t += dt, fi++) {
    const k = Math.max(0, s.stepAt ? s.stepAt(t) : steps.findIndex(x => t < x.t1)), st = steps[k] || steps[steps.length - 1]; s.apply(t, tools); s.root.updateMatrixWorld(true);
    const cand = all.filter(vis), c = s.ctx, now = { tips: {}, obj: {}, rope: {}, misc: [s.ch.cam.at(t), s.ch.fov.at(t), s.ch.dep.at(t), ...s.ch.out.at(t), ...Object.values(s.nums).map(n => n.at(t))].flat().join() };
    /* instruments */
    for (const h of ['L', 'R']) { const T = tools[h]; now.tips[h] = [c[h].clone(), s.ch[h + 'j'].at(t), T.spin.rotation.z, T.g.visible, T.kind]; if (!T.g.visible) continue;
      for (const [p, what] of jawPts(T)) { if (p.y < -.03) flag(what + ' under floor', k, h, '', -p.y, t); const r = inside(p, cand); if (!r) continue; for (const [m, v] of r) { if (v[0] < .035) continue; const ow = owner(m), o = s.objs[ow], heldBy = o ? s.holdAt(o, t).by : null; if (what === 'jaw' && T.kind === 'scissors') { flag('blade in', k, h, ow + ':' + col(m), v[0], t); continue; } flag(what + (heldBy === h ? ' INTO HELD' : ' in'), k, h + ':' + T.kind, ow + ':' + col(m), v[0], t); } } }
    /* objects */
    for (const n in s.objs) { const o = s.objs[n]; if (!o.m.visible) { now.obj[n] = null; continue; } const hb = s.holdAt(o, t).by; now.obj[n] = [o.m.position.clone(), o.m.quaternion.clone(), hb];
      if (o === needle || /^mk\d/.test(n) || !objPts(o).length) continue; const mine = meshesOf(o), pv = prev && prev.obj[n], still = pv && pv[0].distanceTo(now.obj[n][0]) < 1e-4 && pv[1].angleTo(now.obj[n][1]) < 1e-4;
      if (hb || !still || fi % 6 === 0) { const cd = cand.filter(m => !mine.has(m)); for (const [m, v] of objPts(o)) { if (!vis(m)) continue; const p = v.clone().applyMatrix4(m.matrixWorld); if (p.y < -.04) flag('object under floor', k, n, '', -p.y, t, (hb || !still) ? dt : dt * 6); const r = inside(p, cd); if (!r) continue; for (const [m2, d] of r) if (d[0] > .06) flag('object in object', k, n + (hb ? '(held ' + hb + ')' : ''), owner(m2) + ':' + col(m2), d[0], t, (hb || !still) ? dt : dt * 6); } }
      if (!hb && still) { box3.setFromObject(o.m); if (box3.min.y > .15 && isFinite(box3.min.y)) { const cx = (box3.min.x + box3.max.x) / 2, cz = (box3.min.z + box3.max.z) / 2, ex = (box3.max.x - box3.min.x) * .3, ez = (box3.max.z - box3.min.z) * .3; let sup = false, gap = 9;
          for (const [dx, dz] of [[0, 0], [ex, 0], [-ex, 0], [0, ez], [0, -ez], [ex, ez], [-ex, -ez]]) { rc.set(V(cx + dx, box3.min.y + .06, cz + dz), DIRS[1]); rc.far = 3; const hs = rc.intersectObjects(cand, false).filter(x => !mine.has(x.object)); if (hs.length) { gap = Math.min(gap, hs[0].distance - .06); if (hs[0].distance < .3) sup = true; } else gap = Math.min(gap, box3.min.y); }
          if (!sup) flag('floating', k, n, '', gap, t); } }
      if (pv) { const d = pv[0].distanceTo(now.obj[n][0]), a = pv[1].angleTo(now.obj[n][1]); if (d / dt > 45 && !(now.obj[n][0].y < pv[0].y - .7 * d)) flag(pv[2] !== hb ? 'snap on grab/release' : 'object too fast', k, n, '', d, t); else if (pv[2] !== hb && d > .6 && !(now.obj[n][0].y < pv[0].y - .7 * d)) flag('snap on grab/release', k, n, '', d, t); if (a > 1.6) flag('object flips in one frame', k, n, '', a * 57.3, t); }
      else if (prev && fi > 0 && prev.obj[n] === null) flag('pops in', k, n, '', 1, t, 0); }
    if (prev) for (const n in prev.obj) if (prev.obj[n] && now.obj[n] === null) flag('pops out', k, n, '', 1, t, 0);
    /* threads */
    for (const o of s.ropes) { const P = o.tube.mesh.visible ? s.ropeAt(o, c) : null; now.rope[o.name] = P; if (!P) continue; const pv = prev && prev.rope[o.name];
      let L = 0; for (let i = 1; i < P.length; i++) L += P[i].distanceTo(P[i - 1]); now.rope[o.name + '#L'] = L;
      if (pv) { let md = 0; for (let i = 0; i < P.length; i += 3) md = Math.max(md, P[i].distanceTo(pv[i])); if (md / dt > 38) flag('thread jumps', k, o.name, '', md, t); }
      for (let i = 0; i < P.length; i += 5) { const p = P[i]; if (p.y < -.03) flag('thread under floor', k, o.name, '', -p.y, t);
        for (const h of ['L', 'R']) { const T = tools[h]; if (!T.g.visible) continue; const K = KIND[T.kind], a = V(0, 0, (K.L || 0) + 1.2).applyMatrix4(T.spin.matrixWorld), b = PORT[h]; const d = segD(p, a, b); if (d < .16) flag('thread through shaft', k, o.name, h, .25 - d, t); }
        const r = inside(p, cand); if (r) for (const [m, v] of r) if (v[0] > .05) flag('thread in', k, o.name, owner(m) + ':' + col(m), v[0], t); } }
    { const SU = ['th', 'tl', 'off']; let L = 0, n = 0; for (const o of s.ropes) if (SU.includes(o.name) && now.rope[o.name]) { L += now.rope[o.name + '#L']; n++; } now.sutL = n ? L : null; if (prev && prev.sutL != null && now.sutL != null && Math.abs(now.sutL - prev.sutL) > 1.2) flag('SUTURE length jumps', k, prev.sutL.toFixed(1) + '->' + now.sutL.toFixed(1), '', Math.abs(now.sutL - prev.sutL), t); }
    /* needle in tissue */
    if (needle && needle.m.visible) { let deep = 0, dIn = ''; const q = needle.m.quaternion, pos = needle.m.position, cd = cand.filter(m => !meshesOf(needle).has(m));
      for (let a = 4; a <= 176; a += 14) { const p = nPt(a * Math.PI / 180).applyQuaternion(q).add(pos), r = inside(p, cd); if (!r) { if (a === 4 && tipIn) tipIn = false; continue; } let d = 0, w = ''; for (const [m, v] of r) if (v[1] > d) { d = v[1]; w = owner(m) + ':' + col(m); }
        if (a === 4 && !tipIn && d > .01) { tipIn = true; const tg = V(-Math.sin(a * Math.PI / 180), Math.cos(a * Math.PI / 180), 0).applyQuaternion(q); st.entry.push(Math.round(Math.asin(Math.min(1, Math.abs(tg.y))) * 57.3) + '@' + t.toFixed(1)); }
        if (d > deep) { deep = d; dIn = w; } }
      if (deep > st.needle) { st.needle = deep; st.nAt = t; st.nIn = dIn; } }
    /* is anything happening? */
    if (prev) { let moved = prev.misc !== now.misc; for (const h of ['L', 'R']) { const a = prev.tips[h], b = now.tips[h]; if (a[0].distanceTo(b[0]) > .004 || Math.abs(a[1] - b[1]) > .004 || Math.abs(a[2] - b[2]) > .004 || a[3] !== b[3] || a[4] !== b[4]) moved = true; }
      for (const n in now.obj) { const a = prev.obj[n], b = now.obj[n]; if (!a !== !b || (a && (a[0].distanceTo(b[0]) > .004 || a[1].angleTo(b[1]) > .004))) moved = true; }
      for (const o of s.ropes) { const a = prev.rope[o.name], b = now.rope[o.name]; if (!a !== !b) moved = true; else if (a) for (let i = 0; i < a.length; i += 6) if (a[i].distanceTo(b[i]) > .006) { moved = true; break; } }
      if (moved) st.active += dt; }
    prev = now;
  }
  Stage.scene.remove(s.root);
  return { id, dur: s.dur, steps: steps.map(x => ({ title: x.title, dur: +(x.t1 - x.t0).toFixed(1), active: +x.active.toFixed(1), needle: +x.needle.toFixed(2), nAt: +x.nAt.toFixed(1), nIn: x.nIn, entry: x.entry })), flags: [...F.values()].map(r => ({ ...r, max: +r.max.toFixed(2), at: +r.at.toFixed(1), dur: +r.dur.toFixed(1) })) };
}
