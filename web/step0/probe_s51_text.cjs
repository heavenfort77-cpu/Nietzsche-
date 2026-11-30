// Session 51 fault probe (F55): text over a dark backing must stay readable in every Mirror space. Runs on CI (tools/probe_ci.sh),
// software GL, desktop 1280x720, game time only. Night 7 with every room in a fixed order: in each space, for every visible text line that
// has its own backing (#mwTip, #hint) and for the counters (#mwHud, over the scene), the computed text colour against its backing (or, with
// no backing, against the scene pixel under its middle) must reach a contrast ratio of 4.5. The backing's alpha is laid over both black
// and white and the worse case counts. Then the whole class, every scene: each text line drawn over the picture (shown or not, its
// text set for the read) must have its own backing and reach 4.5 against it, normally and over the paper, the counters also when low.
// Ends with RESULT s51 text n of m pass.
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
const ORDER = ['photo', 'void', 'parade', 'tilt', 'house', 'theatre'];
const read = () => {
  const N = window.__night, NS = N.NS, M = NS.mw;
  for (let i = 0; i < 90; i++) N.stepFrame(1 / 60);
  const rgba = (s) => { const m = s.match(/[\d.]+/g) || [0, 0, 0, 0]; return [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1]; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  // the scene under an element: one pixel of the canvas at the element's middle (drawn this task, so the buffer is current)
  const cv = document.getElementById('gl'), gl = cv.getContext('webgl2') || cv.getContext('webgl');
  const scenePx = (e) => {
    N.stepFrame(1 / 60);
    const r = e.getBoundingClientRect(), c = cv.getBoundingClientRect(), px = new Uint8Array(4);
    const x = Math.round((r.left + r.width / 2 - c.left) / c.width * gl.drawingBufferWidth), y = Math.round((1 - (r.top + r.height / 2 - c.top) / c.height) * gl.drawingBufferHeight);
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [px[0], px[1], px[2], 1];
  };
  const out = [];
  for (const id of ['mwTip', 'hint', 'mwHud']) {
    const e = document.getElementById(id);
    if (!e || !e.getClientRects().length || !(e.innerText || '').trim() || getComputedStyle(e).visibility === 'hidden') continue;
    const cs = getComputedStyle(e), fg = rgba(cs.color), bg = rgba(cs.backgroundColor);
    let worst;
    if (bg[3] > 0.05) worst = Math.min(ratio(over(fg, over(bg, [0, 0, 0])), over(bg, [0, 0, 0])), ratio(over(fg, over(bg, [255, 255, 255])), over(bg, [255, 255, 255])));
    else { const sp = scenePx(e); worst = ratio(over(fg, sp), sp); }
    out.push({ id, ratio: +worst.toFixed(2), fg: cs.color, bg: cs.backgroundColor, text: e.innerText.slice(0, 40) });
  }
  return { space: M.space, out };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=7&m=1&s=0&sp=${ORDER.join('.')}`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  const legs = await pg.evaluate((order) => {
    const N = window.__night, NS = N.NS;
    for (const id of ['curtain', 'logo', 'fog']) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); }
    NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 1, actLaughs: 40, mask: 1 };
    NS.hurt = { falls: 1, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = order; NS.laughs = 60;
    N.enterMW(); return NS.mw.route.length;
  }, ORDER);
  for (let i = 0; i < legs; i++) {
    await pg.evaluate((i) => { const N = window.__night, M = N.NS.mw; if (i > 0) { N.mwLeaveLeg(); M.leg = i; M.tips.length = 0; M.tip = ''; M.tipT = 0; N.mwEnterLeg(M); } M.laughs = 60; }, i);
    const r = await pg.evaluate(read);
    for (const o of r.out) report(o.ratio >= 4.5, `${r.space}: ${o.id} readable (contrast at least 4.5)`, o);
  }
  const st = await pg.evaluate(() => {
    const rgba = (s) => { const m = s.match(/[\d.]+/g) || [0, 0, 0, 0]; return [+m[0], +m[1], +m[2], m.length > 3 ? +m[3] : 1]; };
    const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    const over = (a, b) => [0, 1, 2].map((i) => a[i] * a[3] + b[i] * (1 - a[3]));
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const out = [];
    const ids = ['gains', 'prompt', 'mwHud', 'fallGoal', 'fallCap', 'fallCall', 'shotName', 'goal', 'verbCap', 'mwTip', 'thought', 'hint', 'fsBtn'];
    for (const paper of [false, true]) for (const low of [false, true]) {
      document.body.classList.toggle('paper', paper);
      for (const id of ids) {
        if (low && id !== 'mwHud') continue;
        const e = document.getElementById(id), keep = e.textContent; if (!keep) e.textContent = 'Text';
        e.classList.toggle('low', low && id === 'mwHud');
        const cs = getComputedStyle(e), fg = rgba(cs.color), bg = rgba(cs.backgroundColor);
        const worst = bg[3] < 0.5 ? 0 : Math.min(ratio(over(fg, over(bg, [0, 0, 0])), over(bg, [0, 0, 0])), ratio(over(fg, over(bg, [255, 255, 255])), over(bg, [255, 255, 255])));
        out.push({ id, paper, low, ratio: +worst.toFixed(2), fg: cs.color, bg: cs.backgroundColor });
        if (!keep) e.textContent = keep; e.classList.remove('low');
      }
    }
    document.body.classList.remove('paper');
    return out;
  });
  for (const o of st) report(o.ratio >= 4.5, `every scene: ${o.id}${o.paper ? ' over the paper' : ''}${o.low ? ' when low' : ''} has its own backing and reads at 4.5`, o);
  report(!errs.length, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s51 text ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe crashed | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
