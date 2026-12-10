// session 65 (owner 3 Dec 18:00): the OpenGame folder. Builds it (index.html = tools/bundle_single.py, the same single file as the itch zip,
// plus release/opengame/opengame.json beside it), checks OpenGame's limits and the json, serves ONLY that folder from a local server under a
// sub-path (/g/mirror/, so any root-absolute path would miss), and plays it with real clicks and keys: title, Start, the dressing room, the act
// board, the fall act picked, out to the corridor; then into the Mirror World (state hook, as release_s62) where W A S D moves him and J slaps.
// Every request is logged; one outside the folder or one that fails is a FAIL. Also loads it inside an iframe on another path.
const path = require('path'), http = require('http'), fs = require('fs'), cp = require('child_process'), crypto = require('crypto');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = '/tmp/og', DIR = path.join(ROOT, 'mirror');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info === undefined ? {} : info).slice(0, 400)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
fs.rmSync(ROOT, { recursive: true, force: true }); fs.mkdirSync(DIR, { recursive: true });
// session 69: plain static files (OpenGame's own check refuses the single file), and the zip that is sent: ZIPOUT=1 prints it as BEGIN FILE ... END FILE
cp.execFileSync('python3', [path.join(__dirname, '..', '..', 'tools', 'opengame_folder.py'), DIR], { stdio: 'inherit' });

// 1. the folder against OpenGame's limits (owner's list): index.html at the top, relative paths only, zipped <= 4 GB, unpacked <= 5 GB, <= 25,000 files, none over 1 GB
const files = []; const walk = (d) => { for (const n of fs.readdirSync(d)) { const f = path.join(d, n); if (fs.statSync(f).isDirectory()) walk(f); else files.push(f); } }; walk(DIR);
const sizes = files.map((f) => fs.statSync(f).size), total = sizes.reduce((a, b) => a + b, 0);
const ZIP = path.join(ROOT, 'mirror_opengame.zip');
cp.execFileSync('python3', ['-c', 'import os, sys, zipfile\nz = zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED, compresslevel=9)\nfor dp, ds, fs in sorted(os.walk(sys.argv[1])):\n  for n in sorted(fs):\n    p = os.path.join(dp, n); z.write(p, os.path.relpath(p, sys.argv[1]))\nz.close()', DIR, ZIP]);
const zipped = fs.statSync(ZIP).size;
console.log(`INFO ${files.length} files, ${total} bytes; index.html sha256 ${sha(path.join(DIR, 'index.html'))}; zip ${zipped} bytes`);
report(fs.existsSync(path.join(DIR, 'index.html')) && fs.existsSync(path.join(DIR, 'opengame.json')), 'index.html and opengame.json at the top of the folder', files.map((f) => path.relative(DIR, f)));
report(zipped <= 4 * 2 ** 30 && total <= 5 * 2 ** 30 && files.length <= 25000 && Math.max(...sizes) <= 2 ** 30, 'within OpenGame limits: zipped <= 4 GB, unpacked <= 5 GB, <= 25,000 files, none over 1 GB', { zipped, total, n: files.length, biggest: Math.max(...sizes) });
const html = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const abs = html.match(/(?:https?:)?\/\/[A-Za-z0-9.-]+\.[a-z]{2,}[^\s"'`)<>]*/g) || [];
const rootPaths = html.match(/(?:src|href)\s*=\s*["']\/[^/]|fetch\(\s*["']\/|url\(\s*["']?\/[^/]|import\s*\(\s*["']\//g) || [];
report(abs.length === 0 && rootPaths.length === 0, 'index.html names no web address and no root-absolute path (only relative ones)', { abs: abs.slice(0, 3), rootPaths: rootPaths.slice(0, 3) });
report(html.split('testMark: false,').length === 2 && html.indexOf('testMark: true') < 0, 'tester marker off', {});

// 2. opengame.json against the parts of https://opengame.io/schema/opengame.json it uses (no build section; the owner's title; the rest "auto")
let J = null; try { J = JSON.parse(fs.readFileSync(path.join(DIR, 'opengame.json'), 'utf8')); } catch (e) { J = null; }
const AUTO = /^\s*(?:[Aa][Uu][Tt][Oo])?\s*$/;
const TOP = ['$schema', 'owner', 'title', 'description', 'tagline', 'genre', 'kind', 'basedOn', 'controls', 'players', 'multiplayer', 'requires', 'page', 'leaderboards', 'achievements', 'sdk', 'runtimes', 'build', 'cover'];
report(!!J && J.$schema === 'https://opengame.io/schema/opengame.json' && Object.keys(J).every((k) => TOP.indexOf(k) >= 0) && !('build' in J), 'opengame.json parses, $schema is OpenGame\'s, only schema keys, no build section', J && Object.keys(J));
report(!!J && typeof J.title === 'string' && J.title.length >= 3 && J.title.length <= 40 && J.title === J.title.trim() && ['description', 'tagline', 'genre', 'controls', 'players'].every((k) => typeof J[k] === 'string' && AUTO.test(J[k]) && J[k].trim() !== ''), 'title "Mirror" (3-40, trimmed); description, tagline, genre, controls, players "auto"', J);

// 3. serve only the folder, under /g/mirror/
const seen = [], outside = [];
const TYPES = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
let block = null;
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); seen.push(u);
  // the browser's own favicon request goes to the site root whatever the page says; the host site answers it, not the game
  if (u === '/favicon.ico') { r.writeHead(404); r.end(); return; }
  if (u === '/host/') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end('<!doctype html><meta charset="utf-8"><body style="margin:0;background:#111"><iframe id="g" src="/g/mirror/index.html" width="1280" height="720" style="border:0;display:block" allow="autoplay; fullscreen; gamepad" allowfullscreen></iframe>'); return; }
  if (u.indexOf('/g/mirror/') !== 0) { outside.push(u); r.writeHead(404); r.end(); return; }
  const f = path.join(DIR, u.slice('/g/mirror/'.length) || 'index.html');
  if (block && block.test(u)) { r.writeHead(404); r.end(); return; }
  if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { outside.push(u); r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
// the single file is a host page whose game may run in its own iframe (srcdoc): find the frame that has the game
const gameFrame = async (pg, ms) => {
  const end = Date.now() + ms;
  for (;;) {
    for (const f of pg.frames()) if (await f.evaluate(() => !!(window.__night && window.__night.S && window.__night.S.ready)).catch(() => false)) return f;
    if (Date.now() > end) return null;
    await sleep(500);
  }
};
const ENTER = (laughs) => {
  const N = window.__night, NS = N.NS;
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 2, goods: 1, misses: 0, actLaughs: laughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
  return { t0: NS.mw.t };
};
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [], failed = [];
  try {
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('requestfailed', (q) => failed.push(q.url().slice(0, 120)));
    await pg.goto(base + '/g/mirror/index.html');
    let fr = await gameFrame(pg, 300000);
    report(!!fr, 'loads from the local server under /g/mirror/: the title screen is ready', { url: fr && fr.url() });
    await fr.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 300000 });
    await sleep(2000);
    await fr.click('#start'); await sleep(1500);
    await pg.mouse.click(640, 240);
    await fr.waitForSelector('#card_dazai', { timeout: 180000 });
    report(true, 'Start (click) leads into the dressing room with the Dazai card');
    await fr.click('#goOut');
    await fr.waitForFunction(() => window.__night.S.roomView === 'board' && !document.getElementById('boardActs').classList.contains('hidden'), null, { timeout: 180000 });
    await fr.click('#boardActs [data-act="fall"]'); await fr.waitForSelector('#card_note .parchment', { timeout: 30000 });
    await fr.click('#noteBack'); await fr.waitForFunction(() => window.__night.NS.scene === 'boardwall' && !document.getElementById('card_note'), null, { timeout: 30000 });
    await fr.click('#boardActs [data-act="fall"]'); await fr.waitForSelector('#perform', { timeout: 30000 }); await fr.click('#perform');
    const act = await fr.evaluate(() => window.__night.NS.act);
    report(act === 'fall', 'act board: the fall act picked by clicks (note, back, note, perform)', { act });
    const wall = await fr.evaluate(() => !!window.__night.N1.boardWall);
    if (!wall) await fr.click('#goOut');
    const cor = await fr.waitForFunction(() => window.__night.S.shot === 'corridor', null, { timeout: 180000 }).then(() => true, () => false);
    report(cor, 'out of the room into the corridor', { wall });
    const e = await fr.evaluate(ENTER, 40);
    await fr.waitForFunction((t) => window.__night.NS.mw && window.__night.NS.mw.t >= t, e.t0 + 1.5, { timeout: 300000 });
    const p0 = await fr.evaluate(() => { const M = window.__night.NS.mw; return { x: M.x, z: M.z, t: M.t, over: M.over, space: M.space }; });
    await fr.focus('body').catch(() => {});
    await pg.keyboard.down('KeyD'); await pg.keyboard.down('KeyW');
    await fr.waitForFunction((t) => window.__night.NS.mw.t >= t, p0.t + 1.0, { timeout: 120000 });
    await pg.keyboard.up('KeyD'); await pg.keyboard.up('KeyW');
    const p1 = await fr.evaluate(() => { const M = window.__night.NS.mw; return { x: M.x, z: M.z, t: M.t }; });
    const moved = Math.hypot(p1.x - p0.x, p1.z - p0.z);
    report(p0.over === '' && moved > 0.3, 'Mirror World: W and D held for 1 s of game time move him', { p0, p1, moved: +moved.toFixed(2) });
    await fr.waitForFunction(() => { const M = window.__night.NS.mw; return M.cd <= 0 && M.slapT <= 0 && !M.fall; }, null, { timeout: 60000 }).catch(() => {});
    const l0 = await fr.evaluate(() => window.__night.NS.mw.laughs);
    await pg.keyboard.press('KeyJ');
    const slap = await fr.waitForFunction((l) => { const M = window.__night.NS.mw; return M.slapT > 0 || M.laughs < l; }, l0, { timeout: 60000 }).then(() => true, () => false);
    report(slap, 'Mirror World: J slaps (the slap runs or its Laughs are spent)', { l0, l1: await fr.evaluate(() => window.__night.NS.mw.laughs) });
    await pg.close();
    const hp = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    hp.on('pageerror', (x) => errs.push(String(x).slice(0, 200))); hp.on('requestfailed', (q) => failed.push(q.url().slice(0, 120)));
    await hp.goto(base + '/host/');
    const fr2 = await gameFrame(hp, 300000);
    report(!!fr2, 'also loads to the title inside an iframe on another path (/host/ framing /g/mirror/index.html)', { url: fr2 && fr2.url() });
    await hp.close();
    // session 69: one file blocked: a picture or a tune missing does not stop the game; a model missing says so on the screen, never a blank page
    for (const [what, re, must] of [['a pad picture', /icons\/dash\.webp$/, 'ready'], ['the first tune', /music\/.*\.mp3$/, 'ready'], ['a model', /mw_rope\.glb$/, 'told']]) {
      block = re;
      const bp = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      await bp.goto(base + '/g/mirror/index.html');
      const got = await bp.waitForFunction(() => { if (window.__night && window.__night.S && window.__night.S.ready) return 'ready'; const m = document.body.innerText.match(/Failed to load[^\n]*/); return m ? m[0] : ''; }, null, { timeout: 240000 }).then((h) => h.jsonValue(), () => 'nothing');
      report(must === 'ready' ? got === 'ready' : got !== 'nothing', `${what} blocked: ${must === 'ready' ? 'the title still comes' : 'the title comes or the page says what failed'}`, { got });
      await bp.close();
    }
    block = null;
  } catch (x) { report(false, 'opengame probe crashed', String(x && x.stack || x).slice(0, 400)); }
  report(errs.length === 0 && failed.length === 0, 'no page error and no failed request', { errs: errs.slice(0, 3), failed: failed.slice(0, 3) });
  report(outside.length === 0, 'every request stayed inside the folder', { outside: outside.slice(0, 5), requests: seen.length });
  await b.close(); srv.close();
  if (process.env.ZIPOUT === '1') { console.log(`BEGIN FILE mirror_opengame.zip ${zipped}`); console.log(fs.readFileSync(ZIP).toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT opengame folder ${pass} of ${all} pass`);
  process.exit(pass === all ? 0 : 1);
})();
