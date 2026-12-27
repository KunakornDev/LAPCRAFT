/* LAPCRAFT: the box on the home page, a real model that can be turned. Decoration only.
   The model and its light come from js/cover-model.js (made by cover/model.py). Until that has loaded, or without WebGL, the picture stays. */
'use strict';
const Cover = {
  P: [0, 16.2, -17], TH: .576, PH: .25, FOV: 30, R: 147,           // turning point, first view, lens, distance
  load() { return this.wait || (this.wait = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/cover-model.js' + (document.querySelector('script[src*="js/cover.js"]')?.src.match(/\?.*/)?.[0] || ''); s.onload = () => window.COVER_MODEL ? ok(window.COVER_MODEL) : no(); s.onerror = no; document.head.append(s); })); },
  async build(M) {
    const r = this.r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(0, 0); r.domElement.className = 'cgl';
    const s = this.s = new THREE.Scene(), pic = async u => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy()); return t; }, [light, screen, open] = await Promise.all([pic(M.light), pic(M.pic), pic(M.open)]); open.colorSpace = THREE.NoColorSpace;
    const plainRoom = this.room(r, false), litRoom = this.room(r, true);
    const raw = atob(M.bin), b = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) b[i] = raw.charCodeAt(i);
    const at = (T, o, n, k, norm) => new THREE.BufferAttribute(new T(b.buffer, o, n * k), k, norm);
    /* stored light + live reflections: the base colour is black, so only the gloss is worked out here.
       Flat glossy sheets mirror the window lights at their true place, so the reflection slides over the lid as it turns. */
    const W = this.LAMPS.slice(0, 4).map(([x, y, z, w, h, k, t]) => { const c = new THREE.Vector3(x, y, z), n = new THREE.Vector3(0, 15, -14).sub(c).normalize(), u = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), n).normalize(), v = new THREE.Vector3().crossVectors(n, u); return { c, n, u: u.divideScalar(w / 2), v: v.divideScalar(h / 2), l: new THREE.Color(t).multiplyScalar(k) }; }), pick = k => ({ value: W.map(q => q[k]) });
    const lit = ({ free, ...o }, flat) => {
      const m = new THREE.MeshStandardMaterial(Object.assign({ color: 0, emissive: 0xffffff, emissiveMap: light, roughness: .3, envMap: flat ? plainRoom : litRoom }, o)), vc = o.vertexColors;
      m.onBeforeCompile = q => {
        Object.assign(q.uniforms, { opn: { value: open }, lc: pick('c'), ln: pick('n'), lu: pick('u'), lv: pick('v'), ll: pick('l') });
        q.vertexShader = q.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp, wn;').replace('#include <project_vertex>', '#include <project_vertex>\nwp = (modelMatrix * vec4(transformed, 1.)).xyz; wn = normalize(mat3(modelMatrix) * objectNormal);');
        q.fragmentShader = q.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 wp, wn; uniform sampler2D opn; uniform vec3 lc[4], ln[4], lu[4], lv[4], ll[4];
vec3 lamps(float rough) { vec3 n = normalize(wn), v = normalize(cameraPosition - wp), r = reflect(-v, n), s = vec3(0.); float f = .04 + .96 * pow(1. - max(dot(n, v), 0.), 5.); for (int i = 0; i < 4; i++) { float d = dot(r, ln[i]); if (d > -.02) continue; float t = dot(lc[i] - wp, ln[i]) / d; if (t < 0.) continue; vec3 h = wp + r * t - lc[i]; float a = rough * t * .5, x = dot(h, lu[i]), y = dot(h, lv[i]), ex = a * length(lu[i]), ey = a * length(lv[i]); s += ll[i] * smoothstep(1. + ex, 1. - ex, abs(x)) * smoothstep(1. + ey, 1. - ey, abs(y)) / ((1. + ex) * (1. + ey)); } return s * f; }`)
          .replace('#include <emissivemap_fragment>', vc ? 'totalEmissiveRadiance = vec3(0.); vec3 kept = pow(max(vColor.rgb, 0.), vec3(2.2)); float free = vColor.a;' : 'totalEmissiveRadiance = vec3(0.); vec3 kept = texture2D(emissiveMap, vEmissiveMapUv).rgb; float free = ' + (free ?? 'texture2D(opn, vEmissiveMapUv).r') + ';')
          .replace('#include <opaque_fragment>', `free = max(smoothstep(.35, .85, free), ${vc ? '.75 * step(max(kept.r, max(kept.g, kept.b)), .035)' : '0.'}); vec3 gl = (outgoingLight${flat ? ' + lamps(roughnessFactor)' : ''}) * free; outgoingLight = 1. - (1. - min(kept, 1.)) * exp(-gl);\n#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => [flat, vc, free].join(); return m;
    };
    const mats = { gloss: lit({ roughness: .13 }, 1), satin: lit({ roughness: .34, envMapIntensity: .8 }, 1), skin: lit({ roughness: .38 }, 1), metal: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: .24, envMap: litRoom, envMapIntensity: 1 }), plain: lit({ emissiveMap: null, vertexColors: true, roughness: .32, envMapIntensity: 1.5 }) };
    for (const g of M.g) {
      const e = new THREE.BufferGeometry(); e.setAttribute('position', at(Int16Array, g.p, g.v, 4, true)); e.setAttribute('normal', at(Int8Array, g.q, g.v, 4, true)); if (g.kind === 'uv') e.setAttribute('uv', at(Uint16Array, g.e, g.v, 2, true)); else e.setAttribute('color', at(Uint8Array, g.e, g.v, 4, true)); e.setIndex(at(g.w === 2 ? Uint16Array : Uint32Array, g.x, g.i, 1));
      const m = new THREE.Mesh(e, mats[g.n]); m.scale.setScalar(M.k); m.frustumCulled = false; s.add(m);
    }
    const q = new THREE.BufferGeometry(), c = M.screen; q.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); q.setIndex([0, 1, 2, 0, 2, 3]); q.computeVertexNormals(); s.add(new THREE.Mesh(q, lit({ emissiveMap: screen, roughness: .16, free: '1.' }, 1)));
    this.cam = new THREE.PerspectiveCamera(this.FOV, 1, 10, 600); this.ro = new ResizeObserver(() => this.size()); this.bind(); this.ready = true; M.bin = M.light = M.pic = M.open = '';
  },
  /* the studio the gloss mirrors: blue room, window lights where they stood when the light was stored */
  LAMPS: [[-52, 104, -42, 26, 44, 22, 0xfffaf2], [-26, 100, -74, 12, 44, 20, 0xe6f5ff], [-70, 58, 44, 22, 22, 26, 0xfff6e8], [84, 44, -34, 12, 80, 34, 0x80bdff], [40, 30, 130, 90, 40, 1, 0xb3d9ff]],
  room(r, lamps) {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(300, 32, 24), n = g.attributes.position, col = new Float32Array(n.count * 3), A = new THREE.Color(0x07162e), B = new THREE.Color(0x2d5f9e), C = new THREE.Color(0xd9e8ff), c = new THREE.Color();
    for (let i = 0; i < n.count; i++) { const u = clamp((n.getY(i) / 300 + .3) / 1.3, 0, 1); u < .45 ? c.lerpColors(A, B, u / .45) : c.lerpColors(B, C, (u - .45) / .55); c.multiplyScalar(.5).toArray(col, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    if (lamps) for (const [x, y, z, w, h, k, t] of this.LAMPS) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(t).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y - 15, z + 14); m.lookAt(0, 0, 0); s.add(m); }
    const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .004, 1, 1000).texture; p.dispose(); return t;
  },
  mount(el, calm) {
    this.stop(); this.host = el; this.calm = calm; const go = () => { if (this.host !== el) return; el.prepend(this.r.domElement); this.th = this.TH; this.ph = this.PH; this.v = 0; this.mid = null; this.clock = 0; this.idle = 9; this.ro.observe(el); this.size(); this.draw(); el.classList.add('live'); this.last = 0; this.raf = requestAnimationFrame(t => this.loop(t)); };
    if (this.ready) return go(); this.load().then(M => this.ready || this.busy || (this.busy = this.build(M))).then(() => this.busy).then(go).catch(e => { console.warn('cover stays a picture', e); });
  },
  stop() { cancelAnimationFrame(this.raf); if (this.ro) this.ro.disconnect(); this.host = null; this.down = null; },
  size() { const e = this.host; if (!e || !e.clientWidth) return; const w = e.clientWidth, h = e.clientHeight; this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = this.FOV; this.cam.updateProjectionMatrix(); this.draw(); },
  draw() { const { cam, P, th, ph } = this, R = this.R * (1 + .3 * Math.max(0, ph - this.PH)); cam.position.set(P[0] + R * Math.cos(ph) * Math.sin(th), P[1] + R * Math.sin(ph), P[2] + R * Math.cos(ph) * Math.cos(th)); cam.lookAt(...P); this.r.render(this.s, cam); },
  /* sways gently until you take hold of it, then follows the finger and runs out softly */
  loop(now) {
    this.raf = requestAnimationFrame(t => this.loop(t)); const e = this.host; if (!e || !e.isConnected) return this.stop(); const b = e.getBoundingClientRect(); if (document.hidden || b.bottom < 0 || b.top > innerHeight) { this.last = 0; return; }
    const dt = this.last ? Math.min(.05, (now - this.last) / 1000) : 0; this.last = now; if (this.down || !dt) return; this.idle += dt;
    if (Math.abs(this.v) > .02) { this.th += this.v * dt; this.v *= Math.exp(-3.2 * dt); this.mid = null; this.idle = 0; this.draw(); }
    else if (!this.calm && this.idle > 4) { if (this.mid === null) { this.mid = this.th; this.clock = 0; } this.clock += dt; this.th = this.mid + Math.sin(this.clock * .5) * .34 * Math.min(1, this.clock / 3); this.draw(); }
  },
  bind() {
    const c = this.r.domElement, end = q => { if (this.down && this.down[2] === q.pointerId) { if (performance.now() - this.down[3] > 90 || this.calm) this.v = 0; this.down = null; this.idle = 0; } };
    c.addEventListener('pointerdown', q => { if (this.down) return; this.down = [q.clientX, q.clientY, q.pointerId, performance.now()]; this.v = 0; this.mid = null; try { c.setPointerCapture(q.pointerId); } catch (x) { } });
    c.addEventListener('pointermove', q => { const d = this.down; if (!d || d[2] !== q.pointerId) return; const t = performance.now(), dx = q.clientX - d[0], k = 4.4 / c.clientWidth, dt = Math.max(8, t - d[3]) / 1000; this.th -= dx * k; this.v = clamp(.6 * this.v - .4 * dx * k / dt, -6, 6); if (q.pointerType === 'mouse') this.ph = clamp(this.ph + (q.clientY - d[1]) * .005, .06, .95); this.down = [q.clientX, q.clientY, d[2], t]; this.host?.classList.add('used'); this.draw(); });
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('webglcontextlost', () => { this.host?.classList.remove('live'); this.stop(); });   // back to the picture
  },
  key(k) { const d = { ArrowLeft: -.2, ArrowRight: .2 }[k]; if (!d || !this.ready || !this.host) return false; this.v = 0; this.mid = null; this.idle = 0; this.th += d; this.draw(); return true; }
};
