/* LAPCRAFT picture check: does the tip that moves stay in the camera picture? Same needs as lint.js.
   node check/view.js [lesson lesson ...]        (no lesson = all)
   A line names every step at whose end a hand that moved stands outside the picture. Going out for another instrument, or carrying the needle out of the box, is meant to look like that. */
const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.join(__dirname, '..'), mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/harness.html' ? path.join(REPO, 'check/harness.html') : path.join(REPO, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const look = id => {
  if (mount(id) === 'nogl') return ['no WebGL']; Stage.r.render = () => {}; const s = cur, out = [];
  s.steps.forEach((st, k) => { if (st.view !== 'scope' || /^Change (to scissors|back)/.test(st.title)) return; const t = st.t1 - .02; Stage.t = t; Stage.force = 'scope'; Stage.draw(); const cam = Stage.scopeCam; cam.updateMatrixWorld();
    for (const h of ['L', 'R']) { if (!s.ch[h + 'v'].at(t) || s.tip(h, st.t0).distanceTo(s.tip(h, t)) < .2) continue; const q = s.tip(h, t).clone().project(cam); if (Math.max(Math.abs(q.x), Math.abs(q.y)) > 1.01) out.push(`   step ${k + 1} "${st.title}": ${h} is outside the picture (${q.x.toFixed(2)}, ${q.y.toFixed(2)}; the edge is 1)`); } });
  return out;
};
(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', e => console.log('PAGE ERROR ' + e)); await p.goto(`http://127.0.0.1:${srv.address().port}/harness.html`, { waitUntil: 'load' });
  await p.evaluate(() => { const d = document.getElementById('stage'); d.style.width = '736px'; d.style.height = '660px'; });
  const ids = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => Object.keys(SHOWS));
  for (const id of ids) { const r = await p.evaluate(look, id); console.log((r.length ? 'XX ' : 'ok ') + id); if (r.length) console.log(r.join('\n')); }
  await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
