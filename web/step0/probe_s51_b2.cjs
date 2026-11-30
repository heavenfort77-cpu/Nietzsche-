// Session 51 batch 2 probe (owner 29 Nov 09:32, panel V1 answered: "keep the oval with the pencil line. add in [a bit] to subtle nudge player to walk that they
// will form a smile, the pale door can shift position"; panel V2: the oldest strokes rubbed out). Runs on CI (tools/probe_ci.sh), software GL, desktop 1280x720,
// game time only. Night 3, the white room first on the route, the figures put down and the toll off for the path measurements:
// he starts at the smile's corner; the drawn door stands at the next spot and moves on each time he comes within reach (gone for a short gap), never letting
// him out at an early spot; at the far corner it leads on; the pencil line he leaves bends into a smile (its middle nearer the camera than both ends);
// the mirrored layout starts at the other corner; the escape's guard stands by the way on; the rub-out uniform follows the strokes written.
// Prints a play-size picture of the smile (page, 1280x720) between BEGIN FILE and END FILE. MUT=off serves voidSmile false (the smile steps must FAIL).
// Ends with RESULT s51 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const SUB = { off: ['  voidSmile: true,', '  voidSmile: false,'] };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (SUB[MUT] && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), [a, b] = SUB[MUT]; if (t.split(a).length !== 2) throw new Error('mutation anchor not found once'); r.end(t.replace(a, b)); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// into the white room (route fixed to it), layout v; figures put down unless keep
const into = ([v, keep]) => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 }; NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 };
  NS.routeOrder = ['void']; NS.laughs = 300; N.enterMW();
  const M = NS.mw; M.tollRate = 0; N1.gnaw.on = false; M.laughs = 300;
  N.mwLeaveLeg(); M.leg = M.route.findIndex((l) => l.style === 'void'); M.route[M.leg].v = v; N.mwEnterLeg(M); M.t = 0;
  if (!keep) for (const f of N.foes) f.alive = false;
  // the guard: the standing figure nearest the way on
  const V = N1.voidRoom, ex = M.smile ? M.smile.spots[M.smile.spots.length - 1] : [0, 0];
  const g = N.foes.filter((f) => f.alive && f.kind !== 'light').sort((a, b) => Math.hypot(a.x - V.at[0] - ex[0], a.z - V.at[1] - ex[1]) - Math.hypot(b.x - V.at[0] - ex[0], b.z - V.at[1] - ex[1]))[0];
  return { space: M.space, x: +(M.x - V.at[0]).toFixed(2), z: +(M.z - V.at[1]).toFixed(2), smile: !!M.smile, spots: M.smile ? M.smile.spots : null,
    door: [+(NS.voidDoorG.position.x - V.at[0]).toFixed(2), +(NS.voidDoorG.position.z - V.at[1]).toFixed(2)], guard: g ? [+(g.x - V.at[0]).toFixed(2), +(g.z - V.at[1]).toFixed(2)] : null };
};
// he walks (1.6 m/s, game time) to a point (offset from the room's middle); returns door spots seen and whether he got out
const walkTo = ([tx, tz, stopShort]) => {
  const N = window.__night, NS = N.NS, M = NS.mw, V = N.N1.voidRoom, seen = [];
  for (let i = 0; i < 900; i++) {
    const dx = V.at[0] + tx - M.x, dz = V.at[1] + tz - M.z, d = Math.hypot(dx, dz);
    if (d < (stopShort || 0.05) || M.cutting) break;
    const st = Math.min(d, 1.6 / 60); M.x += dx / d * st; M.z += dz / d * st;
    N.stepFrame(1 / 60);
    const k = M.smile ? M.smile.i + ':' + (NS.voidDoorG.visible ? 'shown' : 'gone') : 'none';
    if (seen[seen.length - 1] !== k) seen.push(k);
  }
  return { seen, cut: !!M.cutting, at: [+(M.x - V.at[0]).toFixed(2), +(M.z - V.at[1]).toFixed(2)] };
};
const line = () => {
  const N = window.__night, NS = N.NS, V = N.N1.voidRoom, m = new (NS.voidLine.matrixWorld.constructor)(), pts = [];
  const e = m.elements;
  for (let i = 0; i < NS.voidLine.count; i++) { NS.voidLine.getMatrixAt(i, m); pts.push([e[12] - V.at[0], e[14] - V.at[1]]); }
  return pts;
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=3&m=1&s=0&sp=photo.void.parade.tilt`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });

  const e0 = await pg.evaluate(into, [0, false]);
  report(e0.space === 'void' && e0.smile && Math.abs(e0.x + 3.6) < 0.05 && Math.abs(e0.z + 2.2) < 0.05, 'the white: he starts at the smile\'s left corner', e0);
  const sp = e0.spots || [[0, -5.2], [0, -5.2], [0, -5.2], [0, -5.2]];
  report(e0.door && Math.abs(e0.door[0] - sp[0][0]) < 0.01 && Math.abs(e0.door[1] - sp[0][1]) < 0.01 && sp.length === 4, 'the white: the door is drawn at the first spot along the smile', { door: e0.door, spots: sp });
  // early spot: stand in the first door spot, no way out there
  const w1 = await pg.evaluate(walkTo, [sp[0][0], sp[0][1] + 0.3]);
  report(!w1.cut && w1.seen.join(' ').indexOf('1:gone') >= 0 && w1.seen.join(' ').indexOf('1:shown') >= 0, 'the white: in reach of the first spot the door is rubbed out and drawn again at the next; no way out there', w1);
  const w2 = await pg.evaluate(walkTo, [sp[1][0], sp[1][1] + 0.3]);
  const w3 = await pg.evaluate(walkTo, [sp[2][0], sp[2][1] + 0.3]);
  report(!w2.cut && !w3.cut && w3.seen.join(' ').indexOf('3:shown') >= 0, 'the white: it moves on at the second and third spots too, never out early', { w2, w3 });
  const w4 = await pg.evaluate(walkTo, [sp[3][0], sp[3][1] + 0.6, 0.05]);
  const pts = await pg.evaluate(line);
  const xs = pts.map((p) => p[0]), minX = Math.min(...xs), maxX = Math.max(...xs);
  const zAt = (x0) => { const near = pts.filter((p) => Math.abs(p[0] - x0) < 0.4); return near.length ? near.reduce((a, p) => a + p[1], 0) / near.length : null; };
  const zl = zAt(minX + 0.3), zm = zAt((minX + maxX) / 2), zr = zAt(maxX - 0.3);
  report(maxX - minX > 6 && zm !== null && zm - zl > 2 && zm - zr > 2, 'the white: the pencil line he left is a smile (its middle at least 2 m nearer the camera than both ends)', { strokes: pts.length, minX: +minX.toFixed(2), maxX: +maxX.toFixed(2), zl: zl && +zl.toFixed(2), zm: zm && +zm.toFixed(2), zr: zr && +zr.toFixed(2) });
  const w5 = await pg.evaluate(walkTo, [sp[3][0], sp[3][1] + 0.45]);
  // the smile's beat at the way on: the camera rises and frames the whole line, no game time passes for the room, then the cut
  const bt = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw, t0 = M.t; for (let i = 0; i < 90; i++) N.stepFrame(1 / 60); return { reveal: +(M.reveal || 0).toFixed(2), camY: +N.mwCam.position.y.toFixed(2), fov: +N.mwCam.fov.toFixed(1), tMoved: +(M.t - t0).toFixed(3), cut: !!M.cutting }; });
  const shot = (await pg.screenshot({ type: 'jpeg', quality: 80, timeout: 150000 })).toString('base64');
  const bt2 = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < 60; i++) N.stepFrame(1 / 60); return { cut: !!M.cutting, space: M.space }; });
  report(bt.reveal > 0 && bt.camY > 10 && bt.tMoved === 0 && !bt.cut, 'the white: at the way on the smile is shown whole for a beat (camera up, no game time for the room)', { w5, bt });
  report(bt2.cut || bt2.space !== 'void', 'the white: after the beat the door leads on', { w4: w4.seen, bt2 });

  // the escape's guard by the way on
  const e1 = await pg.evaluate(into, [0, true]);
  const gd = e1.guard ? Math.hypot(e1.guard[0] - sp[3][0], e1.guard[1] - sp[3][1]) : null;
  report(gd !== null && Math.abs(gd - 1.6) < 0.2, 'the white: the escape\'s guard stands by the way on (the far corner), not by the first spot', { guard: e1.guard, dist: gd });
  // mirrored layout
  const e2 = await pg.evaluate(into, [1, false]);
  report(e2.smile && Math.abs(e2.x - 3.6) < 0.05 && e2.spots && e2.spots[3][0] < -3.5, 'the white, mirrored layout: he starts at the right corner and the way on is the left one', e2);
  // rub-out: a line past voidLine.n strokes
  const rb = await pg.evaluate(() => {
    const N = window.__night, NS = N.NS, M = NS.mw, V = N.N1.voidRoom;
    for (let i = 0; i < 480; i++) { const a = i * 0.21; M.x = V.at[0] + Math.cos(a) * 2.5; M.z = V.at[1] + Math.sin(a) * 2.5; N.stepFrame(1 / 60); }
    const u = N.voidU ? N.voidU.uHead.value : null;
    return { written: NS.voidN, count: NS.voidLine.count, n: N.N1.voidLine.n, uHead: u };
  });
  report(rb.written > rb.n && rb.count === rb.n && (rb.uHead === null || rb.uHead === rb.written), 'the white: past its length the line keeps its newest strokes and the rub-out follows the strokes written', rb);
  report(!errs.length, 'no page errors', errs.slice(0, 3));
  console.log(`BEGIN FILE s51-white-smile.jpg ${shot.length}`); console.log(shot.replace(/(.{1000})/g, '$1\n')); console.log('END FILE');
  console.log(`RESULT s51 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe crashed | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
