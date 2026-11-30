// Session 58 diagnosis (owner 30 Nov 07:33 "rigger hair is also lost"; run 180's far picture shows the far bodies unposed): what each crew
// member's far body is bound to. Prints DIAG lines; CPU-skins one vertex of the near and the far body and compares them to the bind position.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  require('./probe_nav.cjs')(b);
  const pg = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage();
  pg.on('pageerror', (e) => console.log('DIAG pageerror ' + String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/night1.html`);
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  const out = await pg.evaluate(() => {
    const N = window.__night, rows = [];
    for (const id of Object.keys(N.cast)) {
      const o = N.cast[id]; let lod = null; o.traverse((m) => { if (m.isLOD) lod = m; });
      if (!lod) { rows.push({ id, lod: false }); continue; }
      const sk = [[], []]; lod.levels.forEach((L, i) => L.object.traverse((m) => { if (m.isSkinnedMesh && m.geometry.attributes.skinIndex && m.geometry.index && m.geometry.index.count > 3000) sk[i].push(m); }));
      const near = sk[0][0], far = sk[1][0];
      const info = (m) => { const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, p = g.attributes.position; let wsum = 0, wmax = 0, imax = 0; for (let i = 0; i < Math.min(si.count, 400); i++) { let s = 0; for (const c of ['getX', 'getY', 'getZ', 'getW']) { s += sw[c](i); imax = Math.max(imax, si[c](i)); } wsum += s; wmax = Math.max(wmax, s); }
        const v = new m.position.constructor(), bv = new m.position.constructor(); let moved = 0; for (let i = 0; i < p.count; i += Math.ceil(p.count / 60)) { bv.fromBufferAttribute(p, i); m.getVertexPosition(i, v); moved = Math.max(moved, v.distanceTo(bv)); }
        return { skinned: m.isSkinnedMesh, bones: m.skeleton.bones.length, wAvg: +(wsum / Math.min(si.count, 400)).toFixed(3), wMax: +wmax.toFixed(3), iMax: imax, wNorm: sw.normalized, wType: sw.array.constructor.name, iType: si.array.constructor.name, posType: p.array.constructor.name, posNorm: p.normalized, movedMax: +moved.toFixed(3), scale: m.scale.toArray().map((x) => +x.toFixed(5)), bindMode: m.bindMode }; };
      rows.push({ id, sameSkeleton: near.skeleton === far.skeleton, near: info(near), far: info(far) });
    }
    return rows;
  });
  for (const r of out) console.log('DIAG ' + JSON.stringify(r));
  console.log('RESULT s58 lod diag done');
  await b.close(); srv.close(); process.exit(0);
})().catch((x) => { console.log('FAIL ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
