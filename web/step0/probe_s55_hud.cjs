// Session 55 probe (F23's class, "HUD caches reset instead of mirroring what the DOM shows", swept into night1.html, which has the same
// enterRoom() reset as walk.html). CI, software GL, game time, desk. The room HUD (#laughsN, #maskN, #carry) is watched from load
// (MutationObserver, as smoke_walk's room case); night 1's act is played (every lit button pressed), Walk back, then game time runs until he
// is in the room and 4 s more (the count-up). FAIL when any write repeats the text already shown. Ends with RESULT s55 hud n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const WATCH = () => {
  const W = window.__hudWatch = { writes: 0, repeats: 0, last: {}, what: [] };
  for (const id of ['laughsN', 'maskN', 'carry']) {
    const n = document.getElementById(id); W.last[id] = n.textContent;
    new MutationObserver(() => { W.writes++; if (n.textContent === W.last[id]) { W.repeats++; if (W.what.length < 4) W.what.push(`${id} '${n.textContent}'`); } W.last[id] = n.textContent; })
      .observe(n, { childList: true, characterData: true, subtree: true });
  }
};
const VISIT = async (id) => {
  const N = window.__night, NS = N.NS, S = N.S, btn = document.getElementById('fallBtn');
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  NS.touch = false; N.startAct(id);
  for (let i = 0; i < 60 * 120 && !document.getElementById('walkBack'); i++) {
    const A = NS.A, F = A && A.F;
    if (F && A.phase === 'fall') { if (!F.on && F.up <= 0 && F.stage !== 'result') { A.x = F.px; A.z = F.pz; } if (F.stage === 'roll' && !F.on && btn && btn.classList.contains('lit')) N.fallPress(0); }
    N.stepFrame(1 / 60);
  }
  const wb = document.getElementById('walkBack'); if (!wb) return { walkBack: false };
  wb.click();
  // as smoke_night1's walk-back step: let the page start the walk back on its own clock, then walk him up the wings on game time
  await new Promise((r) => setTimeout(r, 1500));
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  const mode = S.mode || '';
  S.x = 0; S.y = 8.7;
  // in chunks with a real-time pause between them, so the page's own timers (the cut into the room) can run
  let i = 0; for (; i < 60 * 120 && !S.room; i++) { N.input.ty = -1; N.stepFrame(1 / 60); if (i % 30 === 29) await new Promise((r) => setTimeout(r, 30)); }
  N.input.ty = 0;
  for (let k = 0; k < 240; k++) { N.stepFrame(1 / 60); if (k % 30 === 29) await new Promise((r) => setTimeout(r, 30)); }
  return { walkBack: true, mode, room: !!S.room, frames: i, laughs: document.getElementById('laughsN').textContent, watch: window.__hudWatch };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=1&m=1&s=0`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.evaluate(WATCH);
  const r = await pg.evaluate(VISIT, 'fall');
  report(r.walkBack && r.room, 'night 1: the act played, Walk back, he reaches the room', { walkBack: r.walkBack, mode: r.mode, room: r.room, frames: r.frames });
  report(r.watch.writes > 0 && r.watch.repeats === 0, `night 1: room HUD written only on change (${r.watch.writes} writes, ${r.watch.repeats} repeats ${r.watch.what.join(', ')})`, { laughs: r.laughs });
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s55 hud ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
