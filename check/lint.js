/* LAPCRAFT realism check. Needs Chrome and `npm i puppeteer-core` (set CHROME=/path/to/chrome if it is not in the usual place).
   node check/lint.js [lesson,lesson|all] [out.json]
   Everything is measured on the built 3D scene of every lesson, every 0.12 s (see lintpage.js). One block per lesson, a line for each thing that cannot be:
   jaws or a shaft inside a solid thing, a held thing pushed into another, a thing that hangs in the air or jumps, a thread that jumps, goes through a shaft or under the floor,
   how deep and how steeply the needle goes into tissue, and steps in which nothing moves. Soft things (a glove, a foam pad) may be dented by a millimetre or two: read the numbers. */
const puppeteer = require('puppeteer-core'), http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.join(__dirname, '..'), [which = 'all', outFile = path.join(require('os').tmpdir(), 'lapcraft-lint.json')] = process.argv.slice(2);
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); const f = u === '/harness.html' ? path.join(REPO, 'check/harness.html') : path.join(REPO, u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': mime[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const QUIET = new Set(['pops in', 'pops out']);
(async () => {
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const port = srv.address().port;
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', protocolTimeout: 900000, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1300,560'] });
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 520 }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto(`http://127.0.0.1:${port}/harness.html`, { waitUntil: 'load' }); await p.addScriptTag({ path: path.join(__dirname, 'lintpage.js') });
  const ids = which === 'all' ? await p.evaluate(() => Object.keys(SHOWS)) : which.split(','); const all = {};
  for (const id of ids) {
    const t0 = Date.now(); let r; try { r = await p.evaluate(i => lintShow(i), id); } catch (e) { console.log(`!! ${id} ${String(e).slice(0, 300)}`); continue; } all[id] = r;
    const lines = []; r.steps.forEach((s, i) => { const bits = []; if (s.active < Math.min(1.5, s.dur * .3)) bits.push(`STILL: moves ${s.active}s of ${s.dur}s`); if (s.needle > 0) bits.push(`needle ${s.needle}cm deep in ${s.nIn} t=${s.nAt}` + (s.entry.length ? ` entry ${s.entry.join(' ')}` : '')); if (bits.length) lines.push(`   step ${i + 1} "${s.title}": ${bits.join('; ')}`); });
    for (const f of r.flags.sort((a, b) => a.step - b.step || b.max - a.max)) { if (QUIET.has(f.type)) continue; lines.push(`   step ${f.step + 1} ${f.type}: ${f.a} ${f.b}  max ${f.max} t=${f.at} for ${f.dur}s`); }
    const pops = r.flags.filter(f => QUIET.has(f.type)); if (pops.length) lines.push('   pops: ' + pops.map(f => `${f.type === 'pops in' ? '+' : '-'}${f.a}@${f.at}`).join(' '));
    console.log(`== ${id} (${r.dur.toFixed(0)}s, ${((Date.now() - t0) / 1000).toFixed(0)}s to check)\n` + lines.join('\n')); fs.writeFileSync(outFile, JSON.stringify(all));
  }
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.slice(0, 6).join('\n')); await b.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
