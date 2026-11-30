// Session 48 batch 1 probe (fault rule, F54; owner 28 Nov 22:20, phone screenshot: after night 1 "Your file couldn't be accessed",
// ERR_FILE_NOT_FOUND, address content://media/external/file/1000073957#n=2&m=1&s=3&b=...). The single file opened from the phone's storage
// (content://) cannot be loaded again by the browser; runNext wrote the run into the hash and called location.reload().
// Runs the single-file build (tools/bundle_single.py) with ?frame=1, which makes it behave as it must on a file the browser cannot reload
// (content:, file:). Every way the game leaves a night must not reload the top page, and must carry the run:
//   night 1 -> Go on (runNext) -> night 2 with Mask and shards carried; -> night 3; Try the last night again (runRetry) -> night 3;
//   Start again (runRestart) -> night 1. A marker on the top window must survive each; one game frame at a time; Full screen offered.
// Guard: the same file over http without ?frame=1 runs at the top as before (itch.io path unchanged).
// Session 56 batch 2 (owner 29 Nov 16:43, N1.nightInPage): the next night begins inside the same game frame (no new frame); a night counts as begun when
// the frame is new, or the frame's own count of nights begun (window.__nightCount) went up.
// Ends with RESULT s48 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs'), cp = require('child_process');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = '_s48_bundle.html';
cp.execFileSync('python3', [path.join(ROOT, '..', '..', 'tools', 'bundle_single.py'), path.join(ROOT, PAGE)], { stdio: 'inherit' });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// the frame whose page has a booted night (the top page or a child frame); waits up to ms
async function gameFrame(pg, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    for (const f of pg.frames()) {
      try { if (await f.evaluate(() => !!(window.__night && window.__night.S.ready))) return f; } catch (e) { /* frame going away */ }
    }
    await pg.waitForTimeout(1000);
  }
  return null;
}
async function frameCount(pg) { let n = 0; for (const f of pg.frames()) { try { if (await f.evaluate(() => !!window.__night)) n++; } catch (e) { /* gone */ } } return n; }
// count: nights begun in this game page (session 56 batch 2, N1.nightInPage: the next night begins in the same frame, not a new one)
const state = (f) => f.evaluate(() => ({ night: window.__night.N1.night, m: window.__night.RUN.m, s: window.__night.RUN.s, top: window === window.top, count: window.__nightCount || 0, ready: !!window.__night.S.ready }));
const mark = (pg) => pg.evaluate(() => window.__s48mark || null);
// calls a run hook in the game frame; a reload of the top page during the call is not an error
async function call(f, name) { try { await f.evaluate((n) => { const h = window.__night[n]; if (!h) throw new Error('no hook ' + n); setTimeout(h, 0); }, name); return ''; } catch (e) { return String(e.message || e).slice(0, 120); } }
// after a call: the game frame that is not the old one, with the night wanted
async function next(pg, old, night, c0) {
  const t0 = Date.now();
  while (Date.now() - t0 < 300000) {
    const f = await gameFrame(pg, 5000);
    if (f) { try { const st = await state(f); if (st.night === night && st.ready && (f !== old || st.top || st.count > c0)) return f; } catch (e) { /* booting */ } }
    await pg.waitForTimeout(1000);
  }
  return null;
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const base = `http://127.0.0.1:${srv.address().port}/${PAGE}`;
  const errs = [];
  // guard: over http without the flag the game runs at the top, as on itch.io
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push('http: ' + String(e).slice(0, 160)));
    await pg.goto(base);
    const f = await gameFrame(pg, 300000);
    report(!!f && f === pg.mainFrame(), 'over http the game runs at the top (itch.io path unchanged)', { found: !!f, top: f === pg.mainFrame() });
    await ctx.close();
  }
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage();
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  await pg.goto(base + '?frame=1');
  let f = await gameFrame(pg, 300000);
  report(!!f, 'night 1 boots from the single file opened as a local file', { found: !!f });
  if (!f) { console.log(`RESULT s48 b1 ${pass} of ${all} pass`); process.exit(1); }
  const fsOn = await f.evaluate(() => { const e = document.getElementById('fsBtn'); return !!e && !e.classList.contains('hidden'); }).catch(() => false);
  report(fsOn, 'Full screen is offered', { fsOn });
  await pg.evaluate(() => { window.__s48mark = 'kept'; });
  await f.evaluate(() => { const N = window.__night.NS; N.mask = 2; N.shards = 5; });
  const steps = [['runNext', 2, 'Go on to night 2', { m: 2, s: 5 }], ['runNext', 3, 'Go on to night 3', { m: 2, s: 5 }], ['runRetry', 3, 'Try the last night again', { m: 2, s: 5 }], ['runRestart', 1, 'Start again from night 1', { m: 0, s: 0 }]];
  for (const [hook, night, name, want] of steps) {
    const c0 = await f.evaluate(() => window.__nightCount || 0).catch(() => 0);
    const e = await call(f, hook);
    const g = e ? null : await next(pg, f, night, c0);
    const st = g ? await state(g) : null, mk = await mark(pg).catch(() => null), n = await frameCount(pg);
    report(!e && !!g && mk === 'kept' && st && st.m === want.m && st.s === want.s && n === 1,
      `${name}: night ${night} starts without loading the file again, the run carried, one game at a time`, { err: e, st, mark: mk, games: n });
    if (!g) break;
    f = g;
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 4));
  console.log(`RESULT s48 b1 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
