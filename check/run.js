/* LAPCRAFT motion check. Needs Chrome and `npm i puppeteer-core` (set CHROME=/path/to/chrome if it is not in the usual place).
   node check/run.js scan [lesson]                 two shafts against each other, every step of every lesson
   node check/run.js scan2 [lesson]                shaft through a prop, hand speed, depth in the box
   node check/run.js scan3 [lesson]                the jaws: how fast they roll, whether their faces lie on what they hold, how a held needle sits
   node check/run.js scan4 [lesson]                lessons with paper: a shaft through the sheet, paper under the board, stretched paper
   node check/run.js info <lesson> <t0> <t1> [n]   where both tips are between two times
   node check/run.js frames <lesson> <t0,t1,..|step:k:n|range:a:b:n> [outDir]   pictures of chosen moments
   A step is wrong when: the shafts are closer than their own thickness, a shaft goes more than 0.7 cm into a prop,
   a tip moves faster than 22 cm/s, a tip is deeper than the shaft is long, the jaws roll faster than 520 degrees a second,
   or the jaws are more than 25 degrees off the thing they hold for longer than a third of a second.
   scan3 also names (with ..) steps in which a held needle leans more than 60 degrees along the jaws: possible, but it cannot be driven like that. */
const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const [, , cmd, ...args] = process.argv;
const repoArg = args.find(a => a.startsWith('repo=')); const REPO = repoArg ? repoArg.slice(5) : path.join(__dirname, '..');
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/harness.html' ? path.join(__dirname, 'harness.html') : path.join(REPO, u);
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); });
});
(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const port = srv.address().port;
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1300,560'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 520 });
  const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(`http://127.0.0.1:${port}/harness.html`, { waitUntil: 'load' });
  if (cmd === 'scan') {
    const only = args.find(a => !a.includes('=')); const r = await p.evaluate(o => o ? [scan(o)] : scanAll(), only || null);
    const all = args.includes('all=1');
    for (const s of r) {
      if (s.err) { console.log(`!! ${s.id}: ${s.err}`); continue; }
      const bad = s.steps.filter(x => x.gap < 0);
      console.log(`${bad.length ? 'XX' : 'ok'} ${s.id.padEnd(8)} dur ${s.dur.toFixed(0).padStart(4)}s  steps ${s.steps.length}  colliding steps ${bad.length}`);
      for (const x of (all ? s.steps : bad)) console.log(`     step ${x.k + 1} "${x.title}"  gap ${x.gap} cm at t=${x.at} (L ${x.fromTipL} cm, R ${x.fromTipR} cm from tip)  ${(x.badFrac * 100).toFixed(1)}% of step  vmax L ${x.vL} R ${x.vR} cm/s`);
    }
    if (r.some(s => s.err || s.steps.some(x => x.gap < 0))) process.exitCode = 1;
  } else if (cmd === 'scan2') {
    const only = args.find(a => !a.includes('=')); const ids = only ? [only] : await p.evaluate(() => Object.keys(SHOWS));
    for (const id of ids) {
      const s = await p.evaluate(i => { try { return scan2(i); } catch (e) { return { id: i, err: String(e && e.stack || e) }; } }, id);
      if (s.err) { console.log(`!! ${id}: ${s.err}`); continue; }
      const bad = s.steps.filter(x => x.pen > .7 || x.vmax > 22 || x.deep > 31.5 || x.low < -.05);
      console.log(`${bad.length ? 'XX' : 'ok'} ${id}`); if (bad.length) process.exitCode = 1;
      for (const x of bad) console.log(`     step ${x.k + 1} "${x.title}"` + (x.pen > .7 ? `  THROUGH ${x.pen} cm ${x.penH} t=${x.penAt} ${x.penObj}` : '') + (x.vmax > 22 ? `  FAST ${x.vmax} cm/s ${x.vH} t=${x.vAt}` : '') + (x.deep > 31.5 ? `  DEEP ${x.deep}` : '') + (x.low < -.05 ? `  LOW y=${x.low} t=${x.lowAt}` : ''));
    }
  } else if (cmd === 'scan3') {
    const only = args.find(a => !a.includes('=')); const ids = only ? [only] : await p.evaluate(() => Object.keys(SHOWS));
    for (const id of ids) {
      const s = await p.evaluate(i => { try { return scan3(i); } catch (e) { return { id: i, err: String(e && e.stack || e) }; } }, id);
      if (s.err) { console.log(`!! ${id}: ${s.err}`); process.exitCode = 1; continue; }
      const bad = s.steps.filter(x => x.w > 520 || x.off > .34), lean = s.steps.filter(x => x.lean > 60);
      console.log(`${bad.length ? 'XX' : 'ok'} ${id}`); if (bad.length) process.exitCode = 1;
      for (const x of bad) console.log(`     step ${x.k + 1} "${x.title}"` + (x.w > 520 ? `  ROLL ${x.w} deg/s ${x.wH} t=${x.wAt}` : '') + (x.off > .34 ? `  JAWS OFF for ${x.off} s ${x.offH} t=${x.offAt}` : ''));
      for (const x of lean) console.log(`  .. step ${x.k + 1} "${x.title}"  needle leans ${x.lean} degrees along the jaws ${x.leanH} t=${x.leanAt}`);
    }
  } else if (cmd === 'scan4') {
    const only = args.find(a => !a.includes('=')); const ids = only ? [only] : await p.evaluate(() => Object.keys(SHOWS).filter(i => /^crane/.test(i)));
    for (const id of ids) { const s = await p.evaluate(i => { try { return scan4(i); } catch (e) { return { id: i, err: String(e && e.stack || e) }; } }, id); if (s.err) { console.log(`!! ${id}: ${s.err}`); process.exitCode = 1; continue; }
      const bad = s.steps.filter(x => x.thr > .9 || x.low < 9 || x.str > .25); console.log(`${bad.length ? 'XX' : 'ok'} ${id}`); if (bad.length) process.exitCode = 1;
      for (const x of bad) console.log(`     step ${x.k + 1} "${x.title}"` + (x.thr > .9 ? `  THROUGH PAPER ${x.thr} cm behind the tip, ${x.thrH}, t=${x.thrAt}, ${x.thrT} s in all` : '') + (x.low < 9 ? `  PAPER UNDER BOARD y=${x.low} t=${x.lowAt}` : '') + (x.str > .25 ? `  STRETCHED ${Math.round(x.str * 100)} % t=${x.strAt}` : '')); }
  } else if (cmd === 'info') {
    const [id, t0, t1, n = 8] = args.filter(a => !a.includes('='));
    const r = await p.evaluate((id, t0, t1, n) => { const s = new Show(SHOWS[id]); usePorts(s.def.ports); const o = []; for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / (n - 1), L = s.tip('L', t), R = s.tip('R', t); o.push(`t=${t.toFixed(2)} step ${s.stepAt(t) + 1}  L(${L.toArray().map(v => v.toFixed(2))}) j${s.ch.Lj.at(t).toFixed(2)} ${s.ch.Lk.at(t)}${s.ch.Lv.at(t) ? '' : ' hidden'}  R(${R.toArray().map(v => v.toFixed(2))}) j${s.ch.Rj.at(t).toFixed(2)} ${s.ch.Rk.at(t)}${s.ch.Rv.at(t) ? '' : ' hidden'}  d=${L.distanceTo(R).toFixed(2)}` + (s.objs.needle ? ` needle by ${s.holdAt(s.objs.needle, t).by}` : '')); } return o; }, id, +t0, +t1, +n);
    console.log(r.join('\n'));
  } else if (cmd === 'frames') {
    const [id, spec, out = 'frames'] = args.filter(a => !a.includes('='));
    const steps = await p.evaluate(i => mount(i), id); let ts;
    if (spec.startsWith('step:')) { const [, k, n] = spec.split(':'); const [, t0, t1] = steps[+k - 1]; ts = Array.from({ length: +n }, (_, i) => t0 + (t1 - t0) * (i + .5) / +n); }
    else if (spec.startsWith('range:')) { const [, a, c, n] = spec.split(':'); ts = Array.from({ length: +n }, (_, i) => +a + (+c - +a) * i / (+n - 1)); }
    else ts = spec.split(',').map(Number);
    fs.mkdirSync(out, { recursive: true }); const view = (args.find(a => a.startsWith('view=')) || 'view=scope').slice(5);
    for (let i = 0; i < ts.length; i++) { const d = await p.evaluate((t, v) => frame(t, v), ts[i], view); fs.writeFileSync(path.join(out, `f${String(i).padStart(3, '0')}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
    console.log(JSON.stringify({ steps: steps.map((s, i) => `${i + 1} ${s[0]} ${s[1].toFixed(1)}-${s[2].toFixed(1)}`), ts: ts.map(t => +t.toFixed(2)) }));
  }
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.slice(0, 8).join('\n'));
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
