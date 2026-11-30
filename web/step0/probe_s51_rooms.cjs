// Session 51 capture (owner 29 Nov 08:30: "get panel to run through especially on each mirror room. the theme is utmost importance").
// Not a gate: pictures and on-screen text of every Mirror room for the stranger cold read and the panel. Runs on CI (tools/probe_ci.sh),
// software GL, desktop 1280x720 (desktop is master, rule 13), game time only (stepFrame at 1/60 s).
// Night 1: its own route (corridor, one room, the ring with the Light). Night 7 (the last night): every room in a fixed order, then the ring,
// where the Performer comes once the ring's figures are down. Each space: a page picture 1.0 s after entry (the room's tip) and 3.5 s
// after entry (the figures closing in, the clown standing still), with the page's visible text. Laughs topped up to 60 at each entry so the
// pictures are not cut short by the toll; nothing else changed. Pictures between BEGIN FILE and END FILE (base64 jpeg).
// Ends with RESULT s51 rooms n of m pass (a picture taken and no page error per space).
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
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
const start = (order) => {
  const N = window.__night, NS = N.NS;
  for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 };
  NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = order; NS.laughs = 60;
  N.enterMW();
  return { night: NS.night, route: NS.mw.route.map((l) => l.style + ':' + (l.group || []).join('+')) };
};
const leg = (i) => {
  const N = window.__night, M = N.NS.mw;
  // the earlier space's queued tips are dropped, so the picture shows this space's own lines (a jump between spaces skips the time they take)
  if (i > 0) { N.mwLeaveLeg(); M.leg = i; M.tips.length = 0; M.tip = ''; M.tipT = 0; N.mwEnterLeg(M); }
  M.t = 0; M.laughs = 60;
  N.input.tx = 0; N.input.ty = 0; N.input.kx = 0; N.input.ky = 0;
  return M.space;
};
const run = (secs) => { const N = window.__night; for (let i = 0; i < Math.round(secs * 60); i++) N.stepFrame(1 / 60); return N.NS.mw.space; };
const text = () => {
  const out = [];
  for (const id of ['mwHud', 'mwTip', 'hint', 'thought', 'goal', 'prompt', 'verb', 'gains', 'shotName']) {
    const e = document.getElementById(id);
    if (e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.classList.contains('hidden')) { const t = (e.innerText || '').replace(/\s+/g, ' ').trim(); if (t) out.push(`${id}: ${t}`); }
  }
  const N = window.__night, M = N.NS.mw;
  if (M.tips.length) out.push(`tips queued next: ${M.tips.join(' / ')}`);
  out.push(`figures: ${N.foes.filter((f) => f.alive).map((f) => f.kind).join(', ')}`);
  return out;
};
// the last night: he walks through the ring's door, which leads back into the ring where the Performer waits (the fade between runs on the page clock)
const toDoor = () => { const N = window.__night, NS = N.NS, M = NS.mw; M.x = NS.escDoorX; M.z = NS.escDoorZ + 0.3; N.stepFrame(1 / 60); return M.cutting; };
const perfIn = () => { const N = window.__night, M = N.NS.mw; for (let i = 0; i < 15; i++) N.stepFrame(1 / 60); return !M.cutting && N.foes.some((f) => f.kind === 'performer'); };
const shots = [];
async function snap(pg, name, errs) {
  const jpg = await pg.screenshot({ type: 'jpeg', quality: 80, timeout: 150000 });
  const t = await pg.evaluate(text);
  shots.push([name, jpg.toString('base64')]);
  console.log(`TEXT ${name} | ${t.join(' || ')}`);
  report(jpg.length > 20000 && !errs.length, `${name}: picture taken, no page error`, { bytes: jpg.length, errs: errs.slice(0, 2) });
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  for (const [n, hash, order] of [[1, '', null], [7, '#n=7&m=1&s=0&sp=photo.void.parade.tilt.house.theatre', ['photo', 'void', 'parade', 'tilt', 'house', 'theatre']]]) {
    const { ctx, pg, errs } = await open(b, hash);
    const r = await pg.evaluate(start, order);
    console.log(`ROUTE night ${r.night} | ${r.route.join(' > ')}`);
    for (let i = 0; i < r.route.length; i++) {
      const sp = await pg.evaluate(leg, i);
      const tag = `n${n}-${String(i).padStart(2, '0')}-${sp}`;
      await pg.evaluate(run, 1.0); await snap(pg, `${tag}-a.jpg`, errs);
      await pg.evaluate(run, 2.5); await snap(pg, `${tag}-b.jpg`, errs);
      if (n === 7 && sp === 'ring') {
        await pg.evaluate(toDoor); let met = false;
        for (let k = 0; k < 40 && !met; k++) { met = await pg.evaluate(perfIn); if (!met) await pg.waitForTimeout(250); }
        report(met, 'night 7: through the ring door, back into the ring with the Performer', { met });
        await pg.evaluate(run, 2.0); await snap(pg, `${tag}-c-performer.jpg`, errs);
      }
    }
    await ctx.close();
  }
  for (const [name, b64] of shots) { console.log(`BEGIN FILE ${name} ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s51 rooms ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe crashed | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
