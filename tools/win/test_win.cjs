// Tests the shipped Windows build: launches Mirror.exe from the unzipped download, plays the opening, enters the Mirror World, and checks saves survive a relaunch.
// usage: node test_win.cjs <path to Mirror.exe> <folder for pictures>
const fs = require('fs');
const path = require('path');
const { _electron } = require('playwright-core');

const EXE = process.argv[2], OUT = process.argv[3];
let pass = 0, total = 0;
const report = (ok, name, info) => { total++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${info === undefined ? '' : ' | ' + JSON.stringify(info).slice(0, 300)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// in the game: into the Mirror World with `laughs`, at the last route leg (the ring), as release_s62.cjs does
const ENTER = (laughs) => {
  const N = window.__night, NS = N.NS;
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 2, goods: 1, misses: 0, actLaughs: laughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
  const M = NS.mw;
  if (M.bag) M.bag.length = 0; M.brk = null; N.mwLeaveLeg(); M.leg = M.route.length - 1; N.mwEnterLeg(M);
  return { t0: M.t };
};

// the runner's desktop has no one at it: Windows window-occlusion tracking can mark the window hidden and stop its frames, so the test turns that off (the shipped app is unchanged)
const launch = async () => {
  const app = await _electron.launch({ executablePath: EXE, timeout: 300000, args: ['--disable-features=CalculateNativeWinOcclusion'] });
  const pg = await app.firstWindow({ timeout: 300000 });
  return { app, pg };
};

// the shipped index.html is a host page: the game runs in its iframe #nightFrame (srcdoc), which is rebuilt each night
const gameFrame = async (pg, ms) => {
  const end = Date.now() + ms;
  for (;;) {
    for (const f of pg.frames()) if (f !== pg.mainFrame() && await f.evaluate(() => !!(window.__night && window.__night.S)).catch(() => false)) return f;
    if (Date.now() > end) return null;
    await sleep(500);
  }
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const errs = [], outside = [];
  try {
    let { app, pg } = await launch();
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    pg.on('console', (c) => { if (c.type() === 'error' || c.type() === 'warning') console.log('INFO console ' + c.type() + ': ' + c.text().slice(0, 200)); });
    pg.on('request', (q) => { const u = q.url(); if (!/^(app:\/\/mirror\/|blob:|data:)/.test(u)) outside.push(u.slice(0, 120)); });
    let fr = await gameFrame(pg, 300000);
    const up = fr && await fr.waitForFunction(() => window.__night && window.__night.S.ready && !document.getElementById('start').disabled, null, { timeout: 300000 }).then(() => true, () => false);
    if (!up) {
      const st = await (fr || pg).evaluate(() => { const s = document.getElementById('start'); return { night: !!window.__night, ready: !!(window.__night && window.__night.S && window.__night.S.ready), start: s ? (s.disabled ? 'disabled' : 'enabled') : 'none', vis: document.visibilityState, text: document.body ? document.body.innerText.slice(0, 200) : '', frames: window.__night && window.__night.S ? window.__night.S.frame : null }; }).catch((x) => String(x));
      await pg.screenshot({ path: path.join(OUT, 'win-0-stuck.png') }).catch(() => {});
      throw new Error('title not ready in 300 s: ' + JSON.stringify(st));
    }
    const top = await pg.evaluate(() => location.href);
    const info = await fr.evaluate(() => {
      const c = document.createElement('canvas').getContext('webgl2'), d = c && c.getExtension('WEBGL_debug_renderer_info');
      return { url: location.href, w: innerWidth, h: innerHeight, title: document.title, webgl2: !!c, gpu: d ? c.getParameter(d.UNMASKED_RENDERER_WEBGL) : '' };
    });
    const win = await app.evaluate(({ BrowserWindow, screen }) => { const w = BrowserWindow.getAllWindows()[0], b = w.getBounds(), a = screen.getPrimaryDisplay().workArea; return { title: w.getTitle(), menu: w.isMenuBarVisible(), n: BrowserWindow.getAllWindows().length, content: w.getContentSize(), outer: [b.width, b.height], work: [a.width, a.height] }; });
    // 1280x720 when the screen has room, else the largest 16:9 that fits (main.js launchSize)
    const want = Math.min(720, win.work[1] - 48, Math.floor((win.work[0] - 16) * 9 / 16));
    report(top === 'app://mirror/index.html' && win.content[1] === want && Math.abs(win.content[0] - Math.round(want * 16 / 9)) <= 1 && win.outer[0] <= win.work[0] && win.outer[1] <= win.work[1] && info.webgl2, 'Mirror.exe opens one 16:9 window on app://mirror (1280x720, or the largest that fits the screen) with WebGL2, title screen ready', { top, info, win, want });
    report(win.n === 1 && win.title === 'Mirror' && !win.menu, 'window titled Mirror, no menu bar', win);
    await sleep(3400);
    await pg.screenshot({ path: path.join(OUT, 'win-1-title.png') });
    await fr.click('#start'); await sleep(1500);
    await pg.mouse.click(640, 240);
    await fr.waitForSelector('#card_dazai', { timeout: 180000 }); await sleep(600);
    await pg.screenshot({ path: path.join(OUT, 'win-2-dressing-room.png') });
    report(true, 'Start leads into the dressing room with the Dazai card');
    await fr.click('#goOut');
    await fr.waitForFunction(() => window.__night.S.roomView === 'board' && !document.getElementById('boardActs').classList.contains('hidden'), null, { timeout: 180000 });
    report(true, 'out of the room to the act board');
    const e = await fr.evaluate(ENTER, 40);
    await fr.waitForFunction((t) => window.__night.NS.mw && window.__night.NS.mw.t >= t, e.t0 + 1.2, { timeout: 300000 });
    const m = await fr.evaluate(() => { const M = window.__night.NS.mw; return { at: M.space, over: M.over, figures: window.__night.foes.length }; });
    await pg.screenshot({ path: path.join(OUT, 'win-3-mirror-ring.png') });
    report(m.at === 'ring' && m.over === '' && m.figures >= 2, 'the Mirror World ring runs (figures up, night going on)', m);
    const seen = await pg.evaluate(() => { try { localStorage.setItem('winProbe', 'kept'); return localStorage.getItem('n1ActSeen'); } catch (x) { return 'error ' + x; } });
    await app.close();
    ({ app, pg } = await launch());
    pg.on('pageerror', (x) => errs.push(String(x).slice(0, 200)));
    fr = await gameFrame(pg, 300000);
    await fr.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 300000 });
    const kept = await pg.evaluate(() => { try { return localStorage.getItem('winProbe'); } catch (x) { return 'error ' + x; } });
    report(kept === 'kept', 'saved data survives closing and reopening Mirror.exe (fixed origin)', { kept, actSeenBefore: seen });
    await pg.evaluate(() => { try { localStorage.removeItem('winProbe'); } catch (x) { /* storage off */ } });
    await app.close();
  } catch (x) { report(false, 'windows test crashed', String(x && x.stack || x).slice(0, 400)); }
  report(errs.length === 0, 'no page error', errs.slice(0, 3));
  report(outside.length === 0, 'no request leaves the app (offline)', outside.slice(0, 3));
  console.log(`RESULT windows build ${pass} of ${total} pass`);
  process.exit(pass === total ? 0 : 1);
})();
