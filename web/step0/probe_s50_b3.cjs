// Session 50 batch 3 probe (owner 28 Nov 21:32 item 6: "the first mirror world is ok for first night but the subsequent night the mirror world must
// shake and sway to signify breakdown"). Runs on CI (tools/probe_ci.sh), software GL, desktop 1280x720, game time only (stepFrame at 1/60 s).
// Nights 1, 2, 4 and 7, the Mirror World's ring and a box room (the scale room is left out: it rolls by itself), 20 s each with nobody up:
//   night 1 the camera is still (its aim exactly the look point, no roll); from night 2 it sways and shakes in tremors, more each night (peak roll, tremors);
//   the camera never moves from its spot (turns only), so a fixed shot keeps its framing.
// Fairness: with a figure showing its tell the whole time, no tremor starts; it starts once the tell is over.
// MUT=off serves N1.mwBreak false (the night 2-7 steps must FAIL); MUT=tells without the tell guard (the fairness step must FAIL).
// Ends with RESULT s50 b3 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const SUB = { off: ['  mwBreak: true,', '  mwBreak: false,'], tells: ['&& !M.cutting && !mwTellOn()) {', '&& !M.cutting) {'] };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SUB[MUT] && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), [a, b] = SUB[MUT]; if (t.split(a).length !== 2) throw new Error('mutation anchor not found once'); r.end(t.replace(a, b)); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
// 20 s in a space with nobody up: peak roll and off-aim angle of the camera against a camera that only aims (degrees), tremors started, how far it moved
const RUN = (space) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, S = N.S, cam = N.mwCam;
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  NS.act = space === 'parade' ? 'drill' : 'fall'; NS.actInfo = { scene: 'results', perfects: 0, goods: 2, misses: 0, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = space === 'ring' ? [] : [space]; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 300; M.cutting = false;
  M.bag && (M.bag.length = 0); for (const f of N.foes) f.alive = false;
  N.mwLeaveLeg(); M.leg = M.route.findIndex((l) => l.style === space); N.mwEnterLeg(M); M.t = 0;
  for (const f of N.foes) f.alive = false;
  N.input.tx = 0; N.input.ty = 0; N.input.kx = 0; N.input.ky = 0;
  const p0 = cam.position.clone(), ref = cam.clone(), up = new (cam.up.constructor)(), fw = new (cam.up.constructor)(), rf = new (cam.up.constructor)();
  let roll = 0, off = 0, moved = 0;
  const t0 = M.trems;
  for (let i = 0; i < 20 * 60; i++) {
    N.stepFrame(1 / 60);
    ref.position.copy(cam.position); ref.up.set(0, 1, 0); ref.lookAt(N.mwTmp.look);
    cam.getWorldDirection(fw); ref.getWorldDirection(rf);
    off = Math.max(off, fw.angleTo(rf) * 180 / Math.PI);
    up.set(0, 1, 0).applyQuaternion(cam.quaternion); const ru = new (cam.up.constructor)(0, 1, 0).applyQuaternion(ref.quaternion);
    roll = Math.max(roll, up.angleTo(ru) * 180 / Math.PI);
    moved = Math.max(moved, cam.position.distanceTo(p0));
  }
  return { space: M.space, night: NS.night, roll: +roll.toFixed(3), off: +off.toFixed(3), trems: M.trems - t0, moved: +moved.toFixed(4) };
};
// a figure showing its tell the whole time: no tremor starts; once the tell is over, one does
const TELL = () => {
  const N = window.__night, NS = N.NS, M = NS.mw;
  N.addFoe('weigher'); const f = N.foes[N.foes.length - 1]; f.x = M.x + 5; f.z = M.z - 5;
  M.tremOn = 0; M.tremT = 0; const t0 = M.trems;
  for (let i = 0; i < 10 * 60; i++) { f.alive = true; f.ph = 1; f.phT = 0; f.escT = 0; N.stepFrame(1 / 60); }
  const during = M.trems - t0;
  f.alive = false; f.ph = 0;
  for (let i = 0; i < 2 * 60; i++) N.stepFrame(1 / 60);
  return { during, after: M.trems - t0 - during };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const res = {};
  for (const n of [1, 2, 4, 7]) {
    const { ctx, pg, errs } = await open(b, n === 1 ? '' : `#n=${n}&m=1&s=0`);
    for (const sp of ['ring', 'parade']) {
      const r = await pg.evaluate(RUN, sp);
      res[n + sp] = r;
      if (n === 1) report(r.roll < 0.01 && r.off < 0.01 && r.trems === 0, `night 1, ${sp}: the camera is still (no sway, no tremor)`, r);
      else report(r.roll > 0.5 * [0, 1.0, 1.5, 2.0, 2.5, 3.0, 3.5][n - 1] && r.off > 0.1 && r.trems >= 2, `night ${n}, ${sp}: the camera sways and shakes in tremors`, r);
      report(r.moved < 0.001, `night ${n}, ${sp}: the camera turns only, never leaves its spot`, { moved: r.moved });
    }
    if (n === 4) { const t = await pg.evaluate(TELL); report(t.during === 0 && t.after >= 1, 'night 4: no tremor starts while a figure shows its tell; one starts after', t); }
    report(!errs.length, `night ${n}: no page errors`, errs.slice(0, 3));
    await ctx.close();
  }
  for (const sp of ['ring', 'parade']) {
    const a = res['2' + sp], c = res['4' + sp], d = res['7' + sp];
    report(a.roll < c.roll && c.roll < d.roll && a.trems <= c.trems && c.trems <= d.trems && a.trems < d.trems, `${sp}: more sway and more tremors each night (2, 4, 7)`, { roll: [a.roll, c.roll, d.roll], trems: [a.trems, c.trems, d.trems] });
  }
  console.log(`RESULT s50 b3 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
