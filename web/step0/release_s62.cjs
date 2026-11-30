// Session 62 batch 2, the release (owner 30 Nov 20:23 "update keep and run release for itch"). Tests the shipped thing, not the work tree:
// 1. builds the itch zip (index.html = tools/bundle_single.py), prints its size and sha256, unzips it and serves ONLY the unzipped folder;
// 2. the file says testMark false and no longer true; the game starts inside a 1280x720 iframe on a host page (as itch embeds it), with no page
//    error and no failed request;
// 3. takes the store pictures from that exact file: title, dressing room with the Dazai card, the act board (1280x720), the cover (630x500, the
//    title), and from the landscape journey of part 4 the corridor with the child and the fall in the ring (844x390). Each comes back in the log as BEGIN FILE name bytes ... END FILE;
// 4. plays the journeys on the shipped file (the smokes serve the page with their own switches: mwEscape and lastNoExit off, as always): the night-1 smoke (phone, landscape: the live act the player gets) and the nights smoke, each a copy run in a folder that holds nothing but the
//    shipped file under the page's name (night1.html, same bytes as index.html). SMOKES=0 skips this part.
// Ends with RESULT s62 release n of m pass.
const path = require('path'), http = require('http'), fs = require('fs'), cp = require('child_process'), crypto = require('crypto');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const REL = '/tmp/rel', SITE = path.join(REL, 'site'), ZIP = path.join(REL, 'mirror_itch.zip');
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const shots = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.rmSync(REL, { recursive: true, force: true }); fs.mkdirSync(path.join(REL, 'build'), { recursive: true }); fs.mkdirSync(SITE, { recursive: true });
cp.execFileSync('python3', [path.join(__dirname, '..', '..', 'tools', 'bundle_single.py'), path.join(REL, 'build', 'index.html')], { stdio: 'ignore' });
cp.execFileSync('python3', ['-c', 'import sys, zipfile\nz = zipfile.ZipFile(sys.argv[2], "w", zipfile.ZIP_DEFLATED, compresslevel=9); z.write(sys.argv[1], "index.html"); z.close()\nzipfile.ZipFile(sys.argv[2]).extractall(sys.argv[3])', path.join(REL, 'build', 'index.html'), ZIP, SITE]);
const html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'), files = fs.readdirSync(SITE);
console.log(`INFO zip ${fs.statSync(ZIP).size} bytes, sha256 ${crypto.createHash('sha256').update(fs.readFileSync(ZIP)).digest('hex')}; index.html ${fs.statSync(path.join(SITE, 'index.html')).size} bytes, sha256 ${crypto.createHash('sha256').update(fs.readFileSync(path.join(SITE, 'index.html'))).digest('hex')}`);
report(files.length === 1 && files[0] === 'index.html', 'the zip holds index.html and nothing else', { files });
report(html.split('testMark: false,').length === 2 && html.indexOf('testMark: true') < 0, 'the shipped file has the tester marker off', { off: html.split('testMark: false,').length - 1, on: html.split('testMark: true').length - 1 });
report(html.indexOf('The Mirror has nothing to drink') > 0 && html.indexOf('<h1>Mirror</h1>') > 0, 'the shipped file is this build (the owner\'s intro line, the title Mirror)', {});
fs.writeFileSync(path.join(SITE, 'host.html'), '<!doctype html><meta charset="utf-8"><body style="margin:0;background:#222"><iframe id="g" src="index.html" width="1280" height="720" style="border:0;display:block" allow="autoplay; fullscreen" allowfullscreen></iframe>');
const HASH5 = '#n=5&m=6&s=30&b=sweep.scale&t=sweep.scale&lo=1';
fs.writeFileSync(path.join(SITE, 'host5.html'), fs.readFileSync(path.join(SITE, 'host.html'), 'utf8').replace('src="index.html"', `src="index.html${HASH5}"`));
const TYPES = { '.html': 'text/html', '.zip': 'application/zip' };
const srv = http.createServer((q, r) => {
  const f = path.join(SITE, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(SITE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
// in the game: into the Mirror World with `laughs`, at route leg `leg` (-1 = the last, the ring)
const ENTER = ([laughs, leg]) => {
  const N = window.__night, NS = N.NS;
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 2, goods: 1, misses: 0, actLaughs: laughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
  const M = NS.mw;
  if (leg !== 0) { if (M.bag) M.bag.length = 0; M.brk = null; N.mwLeaveLeg(); M.leg = leg < 0 ? M.route.length - 1 : Math.min(leg, M.route.length - 2); N.mwEnterLeg(M); }
  return { route: M.route.map((l) => l.style), space: M.space, t0: M.t };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const base = `http://127.0.0.1:${srv.address().port}/`;
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [], failed = [];
  const shot = async (pg, name, type) => { const d = await pg.screenshot({ type: type || 'jpeg', quality: type ? undefined : 88, timeout: 150000 }); shots.push([name, d]); return d.length; };
  const embed = async (host) => {
    const pg = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); pg.on('requestfailed', (q) => failed.push(q.url().slice(0, 120)));
    await pg.goto(base + host);
    let fr = null; for (let i = 0; i < 100 && !fr; i++) { fr = pg.frames().find((f) => f !== pg.mainFrame() && f.url().indexOf('index.html') >= 0); if (!fr) await sleep(200); }
    await fr.waitForFunction(() => window.__night && window.__night.S.ready && !document.getElementById('start').disabled, null, { timeout: 300000 });
    return { pg, fr };
  };
  const inMW = async (fr, laughs, leg, secs) => {
    const e = await fr.evaluate(ENTER, [laughs, leg]);
    await fr.waitForFunction((t) => window.__night.NS.mw && window.__night.NS.mw.t >= t, e.t0 + secs, { timeout: 300000 });
    return Object.assign(e, await fr.evaluate(() => { const M = window.__night.NS.mw; return { at: M.space, over: M.over, laughs: Math.ceil(M.laughs), figures: window.__night.foes.length }; }));
  };
  try {
    const { pg, fr } = await embed('host.html');
    const box = await fr.evaluate(() => { const c = document.querySelector('canvas'), q = c.getBoundingClientRect(); return { w: Math.round(q.width), h: Math.round(q.height), iw: innerWidth, ih: innerHeight, top: window.top !== window }; });
    report(box.top && box.iw === 1280 && box.ih === 720 && box.w > 600, 'the game starts inside a 1280x720 iframe served from the unzipped folder', box);
    await sleep(3400);
    const sizes = { title: await shot(pg, 'mirror-1-title.jpg') };
    await fr.click('#start'); await sleep(1500);
    await pg.mouse.click(640, 240); await fr.waitForSelector('#card_dazai', { timeout: 180000 }); await sleep(600);
    sizes.room = await shot(pg, 'mirror-2-dressing-room.jpg');
    await fr.click('#goOut');
    await fr.waitForFunction(() => window.__night.S.roomView === 'board' && !document.getElementById('boardActs').classList.contains('hidden'), null, { timeout: 180000 }); await sleep(600);
    sizes.board = await shot(pg, 'mirror-3-act-board.jpg');
    const m1 = await inMW(fr, 40, -1, 1.2);
    report(m1.at === 'ring' && m1.over === '' && m1.figures >= 2, 'night 1: the Mirror World\'s ring runs in the shipped file (figures up, the night going on)', m1);
    await pg.close();
    const n5 = await embed('host5.html');
    const night = await n5.fr.evaluate(() => window.__night.NS.night !== undefined ? window.__night.NS.night : document.getElementById('nightLabel').textContent);
    const m5 = await inMW(n5.fr, 60, 2, 1.2);
    report(String(night).indexOf('5') >= 0 && m5.over === '' && m5.route.length >= 6, 'night 5 starts from its run hash and its Mirror route runs in the shipped file', { night, m5 });
    await n5.pg.close();
    const cv = await b.newPage({ viewport: { width: 630, height: 500 }, deviceScaleFactor: 1 });
    cv.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await cv.goto(base + 'index.html');
    await cv.waitForFunction(() => window.__night && window.__night.S.ready && !document.getElementById('start').disabled, null, { timeout: 300000 }); await sleep(3400);
    sizes.cover = await shot(cv, 'mirror-cover-630x500.png', 'png');
    const plaque = await cv.evaluate(() => { const q = document.querySelector('.plaque h1').getBoundingClientRect(); return { l: Math.round(q.left), r: Math.round(q.right), t: Math.round(q.top), b: Math.round(q.bottom) }; });
    report(plaque.l >= 0 && plaque.r <= 630 && plaque.t >= 0 && plaque.b <= 500, 'cover 630x500: the title Mirror is whole inside the picture', plaque);
    await cv.close();
    report(Object.values(sizes).every((n) => n > 12000), 'title, dressing room, act board and cover taken from the shipped file, none near-empty by size', sizes);
  } catch (e) { report(false, 'release probe crashed', String(e && e.stack || e).slice(0, 400)); }
  report(errs.length === 0 && failed.length === 0, 'no page error and no failed request in the shipped file', { errs: errs.slice(0, 3), failed: failed.slice(0, 3) });
  await b.close(); srv.close();
  if (process.env.SMOKES !== '0') {
    const dir = path.join(REL, 'web', 'step0'); fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(path.join(SITE, 'index.html'), path.join(dir, 'night1.html'));
    for (const f of ['smoke_nights.cjs', 'probe_nav.cjs']) fs.copyFileSync(path.join(__dirname, f), path.join(dir, f));
    // the smoke finds the cue page's frame by its address; the single file shows that page through srcdoc (address about:srcdoc), so the copy
    // looks for either (probe run 234: three cue steps threw "Cannot read properties of undefined" on the shipped file for this reason)
    { const src = fs.readFileSync(path.join(__dirname, 'smoke_night1.cjs'), 'utf8'), a = "/cue_model/.test(f.url())", n = src.split(a).length - 1;
      if (n < 1) { console.log('FAIL the smoke copy: frame finder not found'); process.exit(1); }
      fs.writeFileSync(path.join(dir, 'smoke_night1.cjs'), src.split(a).join("(/cue_model/.test(f.url()) || f.url() === 'about:srcdoc')")); }
    fs.symlinkSync(path.join(__dirname, '..', 'node_modules'), path.join(REL, 'web', 'node_modules'));
    // phone and land play the act the player gets; the smoke's desk pass asks for ?cuepath=1 and is served the page with fallLive off (the old cue
    // page, session 52), which is not what ships, so it is not run here (probe run 235: its one FAIL on the shipped file was on that cue page)
    for (const [f, env] of [['smoke_night1.cjs', { ONLY: 'phone' }], ['smoke_night1.cjs', { ONLY: 'land' }], ['smoke_nights.cjs', {}]]) {
      const out = path.join(REL, 'shots_' + (env.ONLY || 'nights')); fs.mkdirSync(out, { recursive: true });
      const r = cp.spawnSync('node', [path.join(dir, f), out], { env: Object.assign({}, process.env, env), encoding: 'utf8', maxBuffer: 1 << 28, timeout: 40 * 60000 });
      const lines = String(r.stdout || '').split('\n').filter((l) => /^RESULT|FAIL/.test(l)).map((l) => l.slice(0, 300));
      for (const l of lines) console.log(`  shipped ${f}: ${l}`);
      // the corridor and the ring act as the landscape journey really played them in the shipped file (these two scenes do not depend on
      // the smoke's Mirror World switches); no Mirror World picture: one made by a jump carried the board's line, and the smoke's is the fight
      if (env.ONLY === 'land') for (const [from, to] of [['land_child.png', 'mirror-4-corridor-the-child-844x390.png'], ['land_liveact.png', 'mirror-5-ring-the-fall-844x390.png']]) {
        const pth = path.join(out, from); const ok = fs.existsSync(pth) && fs.statSync(pth).size > 12000; if (ok) shots.push([to, fs.readFileSync(pth)]);
        report(ok, `picture from the landscape journey in the shipped file: ${to}`, { size: fs.existsSync(pth) ? fs.statSync(pth).size : 0 });
      }
      report(r.status === 0, `the shipped file plays ${f}${env.ONLY ? ' (' + env.ONLY + ')' : ''} to the end`, { exit: r.status, result: lines.filter((l) => /^RESULT/.test(l)), err: String(r.stderr || '').slice(0, 200) });
    }
  }
  // ZIPOUT=1: the zip itself comes back in the log, so the file that is uploaded is the one this run built and tested
  if (process.env.ZIPOUT === '1') shots.push(['mirror_itch.zip', fs.readFileSync(ZIP)]);
  for (const [n, d] of shots) { console.log(`BEGIN FILE ${n} ${d.length}`); console.log(d.toString('base64').replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s62 release ${pass} of ${all} pass`);
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
