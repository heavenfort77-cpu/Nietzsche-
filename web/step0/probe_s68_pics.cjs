// Session 68 batch 3 probe (owner 10 Dec 10:03: "the slap , fall and pie use picture instead of word in mirror world"). Runs on CI (tools/probe_ci.sh).
// On a phone (390x844), a phone on its side (844x390) and a desktop (1280x720), in the Mirror World: each of the three tricks shows its picture, loaded
// and drawn, with its Laughs cost and no word; the touch pads stay at least 44 px, apart, on the screen, clear of the hint; with empty hands they are locked.
// Pictures between BEGIN FILE and END FILE. MUT=nopic serves the page with a wrong picture folder (must FAIL). Ends with RESULT s68 pics n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT === 'nopic' && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), a = "trickPics: 'icons/'"; if (t.split(a).length !== 2) throw new Error('text not found once'); r.end(t.replace(a, "trickPics: 'none/'")); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const ENTER = (touch) => {
  const N = window.__night, NS = N.NS, S = N.S;
  NS.touch = touch; NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 1, goods: 2, misses: 0, actLaughs: 40, mask: 2 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = ['photo']; NS.pies = 2; NS.laughs = 40; NS.mwPaged = 2;
  // session 69: the dash bought, so its pad shows
  if (NS.bought.indexOf('dash') < 0) NS.bought.push('dash');
  N.enterMW(); S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0;
  for (let i = 0; i < 20; i++) { N.M.laughs = 40; N.stepFrame(1 / 60); }
  window.__walkTest.renderFrame();
};
const READ = (empty) => {
  const N = window.__night, M = N.M, box = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map((x) => Math.round(x)); };
  M.laughs = empty ? 0 : 40; M.over = ''; N.mwHud(M, 0.01);
  const pic = (i) => i && { ok: i.complete && i.naturalWidth > 0, box: box(i), src: i.src.split('/').pop() };
  return { pads: ['padSlap', 'padPie', 'padFall', 'padDash'].map((id) => { const b = document.getElementById(id); return { id, box: box(b), text: b.textContent, pic: pic(b.querySelector('img')), off: b.disabled, label: b.getAttribute('aria-label'), inside: [...b.children].every((c) => { const a = c.getBoundingClientRect(), p = b.getBoundingClientRect(); return a.left >= p.left - 1 && a.right <= p.right + 1 && a.top >= p.top - 3 && a.bottom <= p.bottom + 1; }) }; }),
    padsOn: !document.getElementById('pads').classList.contains('hidden'), hint: { text: document.getElementById('hint').textContent, box: box(document.getElementById('hint')), pics: [...document.querySelectorAll('#hint img')].map(pic) },
    cost: [N.N1.slap.cost, N.N1.pie.cost, N.N1.fall.cost, N.N1.dash.cost], lock: N.N1.bareLock, w: innerWidth, h: innerHeight };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const shots = [], WORD = /slap|pie|drop|fall|dodge|dash/i;
  for (const sc of [{ n: 'phone', w: 390, h: 844, t: true }, { n: 'land', w: 844, h: 390, t: true }, { n: 'desk', w: 1280, h: 720, t: false }]) {
    const ctx = await b.newContext({ viewport: { width: sc.w, height: sc.h }, hasTouch: sc.t, deviceScaleFactor: sc.t ? 2 : 1 }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
    await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 60000 });
    await pg.evaluate(() => { const s = document.getElementById('start'); if (s) s.click(); });
    await pg.waitForTimeout(1500);
    await pg.evaluate(ENTER, sc.t);
    const r = await pg.evaluate(READ, false), hit = (x, y) => x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3];
    if (sc.t) {
      report(r.padsOn && r.pads.every((p, i) => p.pic && p.pic.ok && p.pic.src === ['slap', 'pie', 'fall', 'dash'][i] + '.webp'), `${sc.n}: each pad shows its own picture`, r.pads.map((p) => p.pic));
      report(r.pads.every((p, i) => p.text === '-' + r.cost[i] && !WORD.test(p.text)), `${sc.n}: the pads show the cost and no word`, r.pads.map((p) => p.text));
      report(r.pads.every((p) => p.box[2] - p.box[0] >= 44 && p.box[3] - p.box[1] >= 44 && p.box[0] >= 0 && p.box[1] >= 0 && p.box[2] <= r.w && p.box[3] <= r.h && p.inside) && !r.pads.some((p, i) => r.pads.some((q, j) => j > i && hit(p.box, q.box))) && !r.pads.some((p) => hit(p.box, r.hint.box)), `${sc.n}: pads at least 44 px, on the screen, apart, clear of the hint, picture and cost inside`, { pads: r.pads.map((p) => [p.box, p.inside]), hint: r.hint.box });
      report(r.pads.every((p) => p.label), `${sc.n}: each pad keeps a name for screen readers`, r.pads.map((p) => p.label));
      const e = await pg.evaluate(READ, true);
      report(e.pads.every((p) => p.off && p.text === e.lock && p.pic && p.inside), `${sc.n}: with empty hands the pads are locked`, e.pads.map((p) => [p.off, p.text, p.inside]));
      await pg.evaluate(READ, false);
    } else {
      report(!r.padsOn && r.hint.pics.length === 4 && r.hint.pics.every((p, i) => p.ok && p.box[2] - p.box[0] >= 24 && p.src === ['slap', 'pie', 'fall', 'dash'][i] + '.webp'), `${sc.n}: the key line shows the four pictures`, r.hint.pics);
      report(!WORD.test(r.hint.text) && r.cost.every((c) => r.hint.text.indexOf('-' + c) >= 0) && /Laughs/.test(r.hint.text) && /Stand still and they bite/.test(r.hint.text), `${sc.n}: the key line names the keys and costs, not the tricks`, r.hint.text);
      report(r.hint.box[0] >= 0 && r.hint.box[2] <= r.w && r.hint.box[3] <= r.h, `${sc.n}: the key line is on the screen`, r.hint.box);
    }
    // session 69: the Shame's hint tells him to press the fall's picture; the prop's line keeps its word; a plain hint after it has no picture left in it
    const tp = await pg.evaluate(() => {
      const N = window.__night, M = N.M, e = document.getElementById('mwTip'), at = () => { const b = e.getBoundingClientRect(); return { text: e.textContent, pics: [...e.querySelectorAll('img')].map((i) => [i.src.split('/').pop(), i.complete && i.naturalWidth > 0, i.alt]), box: [b.left, b.top, b.right, b.bottom].map(Math.round) }; };
      M.over = ''; M.laughs = 40; M.tips.length = 0; M.tip = ''; M.tipT = 0; M.t = 99;
      M.face = { kind: 'stare', alive: true }; N.mwHud(M, 0.01); const a = at();
      M.face = { kind: 'shame', alive: true }; N.mwHud(M, 0.01); const b = at();
      return { a, b, hud: document.getElementById('mwHud').textContent, press: N.N1.trickPress };
    });
    report(tp.b.pics.length === 1 && tp.b.pics[0][0] === 'fall.webp' && tp.b.pics[0][1] && tp.b.pics[0][2] && tp.b.text.startsWith(tp.press + ' ') && /to shake it off/.test(tp.b.text) && !/\{|Drop/.test(tp.b.text) && (sc.t || /Space/.test(tp.b.text)), `${sc.n}: the Shame's hint says to press, with the fall's picture`, tp.b);
    report(tp.b.box[0] >= 0 && tp.b.box[2] <= r.w && tp.b.box[3] - tp.b.box[1] < 60, `${sc.n}: that hint is on the screen, on one line`, tp.b.box);
    report(tp.a.pics.length === 0 && tp.a.text.length > 0, `${sc.n}: a hint with no picture stays words`, tp.a);
    report(/Drop leaves the/.test(tp.hud), `${sc.n}: the prop's line keeps its word`, tp.hud);
    report(!errs.length, `${sc.n}: no page errors`, errs.slice(0, 3));
    shots.push([sc.n, (await pg.screenshot({ type: 'jpeg', quality: 85, timeout: 120000 })).toString('base64')]);
    await ctx.close();
  }
  for (const [n, b64] of shots) { console.log(`BEGIN FILE s68-pics-${n}.jpg ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s68 pics ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
