// Session 57 batch 1 probe. Runs on CI (tools/probe_ci.sh), software GL: logic and DOM only.
// Owner 29 Nov (session 57): "B: keep the loop with no cap, but say so on screen with a count of his falls" and "his thought to the white face
// should be in same vein but change every night".
// A  fault F63 (panel 29 Nov, code read): the loss card says "You keep half your glass", but "Try the last night again" began night 7 from the run
//    as it entered night 7, so the glass kept and anything bought after the loss were dropped. Probe: a lost night 7 with glass and a buy, then
//    Try the last night again: the run carries them. Sweep, same class (what the next night carries after a loss): Go on from a lost night 3;
//    Start again from night 1 clears the run.
// B  the loop named on the end card of a lost night 7, with the count of his falls (N1.loopOn, N1.loopLines): Falls 1, then 2 after a retry,
//    kept over a reload of the page (the run's f), never on nights 1-6, cleared by Start again from night 1. No cap: the retry button stays.
//    Session 57 batch 2 (owner 29 Nov 22:48 "must read as quit job"): the sentence names the job; this check follows it (rule 18).
// C  his thought after the whiteface's lines changes every night (N1.wfMindNights, 7 different pairs; night 1 is the owner's words): nights 1, 2, 7
//    played to the corridor stop, the thought bubble shows that night's pair.
// MUT=retry puts the old retry back (nightGo(runNow)); MUT=noloop sets loopOn false; MUT=onemind shows night 1's thought every night.
// Ends with RESULT s57 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2' };
const MUTS = {
  retry: [['  if (N1.nightInPage) { runWrite(h); nightGo(h); return; }\n  // F63', '  if (N1.nightInPage) { nightGo(runNow); return; }\n  // F63']],
  noloop: [['  loopOn: true,', '  loopOn: false,']],
  onemind: [['const mind = N1.wfMindNights[Math.min(NS.night, N1.wfMindNights.length) - 1];', 'const mind = N1.wfMindNights[0];']],
};
const MUT = process.env.MUT || '';
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if (MUT && u === '/' + PAGE) {
    let s = fs.readFileSync(f, 'utf8');
    for (const [a, b] of MUTS[MUT]) { if (s.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a.slice(0, 60)); process.exit(1); } s = s.replace(a, b); }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(s); return;
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 700)}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(pg, fn, arg, ms) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { try { if (await pg.evaluate(fn, arg)) return true; } catch (e) { /* navigating */ } await sleep(150); }
  return false;
}
const readyNight = ([k, c0]) => { const N = window.__night; return !!(N && N.S.ready && N.NS.night === k && N.NS.scene === 'title' && (c0 < 0 || (window.__nightCount || 0) > c0)); };
async function press(pg, sel) { await pg.waitForSelector(sel, { timeout: 60000 }); await pg.evaluate((s) => document.querySelector(s).click(), sel); }
// a press that begins another night: waits for that night's title (in the page, or after a load on the reload route)
async function change(pg, sel, k) {
  const c0 = await pg.evaluate(() => window.__nightCount || 0);
  await press(pg, sel);
  return until(pg, readyNight, [k, c0], 300000) || until(pg, readyNight, [k, -1], 60000);
}
// the night lost in the Mirror World with glass kept and one buy after it, then the end card; returns the card's text and the run
const loseNight = ([s, buy]) => {
  const N = window.__night, NS = N.NS;
  NS.result = 'lose'; NS.shards = s; NS.mwKept = 2;
  if (buy && NS.bought.indexOf(buy) < 0) NS.bought.push(buy);
  N.endCard();
  const c = document.getElementById('card_end');
  return { text: c ? c.innerText : '', retry: !!document.getElementById('retryNight'), next: !!document.getElementById('nextNight') };
};
const run = () => { const R = window.__night.RUN; return { n: R.n, m: R.m, s: R.s, b: R.b, f: R.f, hash: location.hash }; };
async function open(b, hash, vp) {
  const ctx = await b.newContext({ viewport: vp || { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  return { ctx, pg, errs };
}
async function toCorridor(pg) {
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^(The fall)$/);
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
  await pg.waitForFunction(() => !window.__night.S.room && window.__night.S.y > 1, null, { timeout: 120000 });
  await pg.waitForTimeout(1000);
}
const walkUp = ([x, y0, y1]) => new Promise((res) => {
  const N = window.__night, S = N.S;
  N.NS.verbs.fall = false; S.x = x; S.y = y0; N.NS.wfPrevY = undefined;
  let k = 0;
  const f = () => { if (N.NS.scene !== 'walk' || S.y >= y1 || k > 200) return res({ scene: N.NS.scene, y: +S.y.toFixed(2) }); S.y += 0.05; k++; requestAnimationFrame(f); };
  requestAnimationFrame(requestAnimationFrame.bind(null, f));
});
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  // A and B: night 7 lost, again and again
  {
    const { ctx, pg, errs: e } = await open(b, '#n=7&m=1&s=3&b=&t=&lo=0&sp=');
    try {
      const cfg = await pg.evaluate(() => { const N1 = window.__night.N1; return { buy: N1.shop[0].id, lines: N1.loopLines || null, on: !!N1.loopOn }; });
      const sentence = 'The choice is his: find the strength to quit the job, or silently go on.';
      const c1 = await pg.evaluate(loseNight, [5, cfg.buy]);
      report(c1.retry, 'lost night 7: the end card keeps "Try the last night again" (no cap)', c1);
      report(/Falls: 1\b/.test(c1.text) && c1.text.includes(sentence) && c1.text.includes('The last night will come again.'), 'lost night 7: the end card names the loop, Falls: 1 and the owner\'s sentence', { text: c1.text.slice(0, 300) });
      const ok1 = await change(pg, '#retryNight', 7);
      const r1 = await pg.evaluate(run);
      report(ok1 && r1.s === 5 && r1.b.indexOf(cfg.buy) >= 0 && r1.m === 1, 'F63: Try the last night again carries the glass kept and what he bought after the loss', { ok1, r1, want: { s: 5, b: cfg.buy, m: 1 } });
      report(ok1 && r1.f === 1 && /(^#|&)f=1(&|$)/.test(r1.hash), 'the fall is counted in the run (f=1, on the address)', r1);
      const c2 = await pg.evaluate(loseNight, [6, null]);
      report(/Falls: 2\b/.test(c2.text) && c2.retry, 'second lost night 7: Falls: 2, the retry still there', { text: c2.text.slice(0, 200) });
      const ok2 = await change(pg, '#retryNight', 7);
      await pg.reload();
      const okL = await until(pg, readyNight, [7, -1], 240000);
      const r2 = await pg.evaluate(run);
      report(ok2 && okL && r2.f === 2 && r2.s === 6, 'the count and the glass survive a reload of the page', { ok2, okL, r2 });
      const c3 = await pg.evaluate(loseNight, [6, null]);
      report(/Falls: 3\b/.test(c3.text), 'after the reload the next loss shows Falls: 3', { text: c3.text.slice(0, 120) });
      const ok3 = await change(pg, '#again1', 1);
      const r3 = await pg.evaluate(run);
      report(ok3 && r3.n === 1 && r3.f === 0 && r3.s === 0 && !r3.b.length, 'Start again from night 1 clears the run and the count', { ok3, r3 });
    } catch (x) { report(false, 'night 7 run', String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  // A sweep: a lost night 3 goes on to night 4 with its glass and buys; no loop line before the last night
  {
    const { ctx, pg, errs: e } = await open(b, '#n=3&m=1&s=3&b=&t=&lo=0&sp=');
    try {
      const buy = await pg.evaluate(() => window.__night.N1.shop[0].id);
      const c = await pg.evaluate(loseNight, [5, buy]);
      report(c.next && !c.retry && !/Falls:/.test(c.text) && !/come again/.test(c.text), 'lost night 3: Go on to night 4, no loop line, no count', { text: c.text.slice(0, 160) });
      const ok = await change(pg, '#nextNight', 4);
      const r = await pg.evaluate(run);
      report(ok && r.n === 4 && r.s === 5 && r.b.indexOf(buy) >= 0 && !r.f, 'sweep: Go on from a lost night 3 carries the glass and the buy, no count', { ok, r });
    } catch (x) { report(false, 'night 3 run', String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  // C: his thought by night
  {
    const { ctx, pg, errs: e } = await open(b, '');
    const cfg = await pg.evaluate(() => { const a = window.__night.N1.wfMindNights; return a ? a.map((p) => p.join(' ')) : null; });
    const owner = 'Putting on a mask to be a clown for others? To kill my "self"?';
    report(!!cfg && cfg.length === 7 && new Set(cfg).size === 7 && cfg[0] === owner, 'his thought: 7 different pairs, night 1 the owner\'s words', cfg);
    await ctx.close(); errs.push(...e);
    for (const [n, hash] of [[1, ''], [2, '#n=2&m=0&s=0&b=&t=&lo=0'], [7, '#n=7&m=0&s=0&b=&t=&lo=0']]) {
      const o = await open(b, hash);
      try {
        await toCorridor(o.pg);
        const w = await o.pg.evaluate(walkUp, [-0.3, 2.0, 7.9]);
        if (w.scene !== 'wf') throw new Error('not stopped in the corridor ' + JSON.stringify(w));
        await o.pg.waitForFunction(() => window.__night.NS.wf && window.__night.NS.wf.phase === 'say', null, { timeout: 15000 }).catch(() => {});
        await o.pg.waitForTimeout(300);
        await o.pg.evaluate(() => document.querySelector('#wfBub #wfNext').click()); await o.pg.waitForTimeout(300);
        const t = await o.pg.evaluate(() => document.getElementById('wfBub').innerText.replace(/\s+/g, ' '));
        const want = cfg ? cfg[n - 1] : '?';
        report(!!cfg && t.includes(want.split('? ')[0]) && t.includes(want.slice(-12)), `night ${n}: his thought is that night's pair`, { shown: t.slice(0, 160), want });
      } catch (x) { report(false, `night ${n} thought run`, String(x).slice(0, 200)); }
      errs.push(...o.errs); await o.ctx.close();
    }
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s57 b1 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
