// Session 48 batch 2 probe (owner 28 Nov 22:20). Runs on CI (tools/probe_ci.sh), software GL, logic only.
// Whiteface: "stops him every night in the corridor once he's past the rope. He can't walk around it", lines by night, then his thought,
//   "this should be in speech bubble not an entire page". Before the rope nothing stops him; past it (a line across the whole wings) he is held,
//   the whiteface walks into his way without touching him and speaks in a bubble over itself (no page, the picture running); Next puts his
//   thought in a bubble over him; Keep walking lets him walk and the whiteface goes back to its place. Night 2's line differs. A test jump past
//   the line does not stop him.
// Mirror: "turn to mirror and sit? there is no sitting motion": no line tells him to sit; "Face the mirror" to flash: the button pulses.
// Replaces probe_s47_b3.cjs item 2 (its card steps). Ends with RESULT s48 b2 n of m pass.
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
// steps him 0.05 m a frame from y0 toward y1 (or one jump), past the rope (his fall over it done); stops at a scene change
const walk = ([y0, y1, jump]) => new Promise((res) => {
  const N = window.__night, S = N.S;
  N.NS.verbs.fall = true; S.x = -0.3; S.y = y0; N.NS.wfPrevY = undefined;
  // from the stop on: the nearest the whiteface comes to him, page-side every frame
  window.__s48 = { minD: 9, on: false };
  const watch = () => { const W = N.NS.wf; if (W) { window.__s48.on = true; window.__s48.minD = Math.min(window.__s48.minD, Math.hypot(W.p.x - S.x, W.p.y - S.y)); } if (window.__s48.on && !W) return; requestAnimationFrame(watch); };
  requestAnimationFrame(watch);
  if (jump) { requestAnimationFrame(() => requestAnimationFrame(() => { S.y = y1; setTimeout(() => res({ scene: N.NS.scene, stopped: N.NS.wfStopped || 0, y: S.y }), 1500); })); return; }
  let k = 0;
  const f = () => { if (N.NS.scene !== 'walk' || S.y >= y1 || k > 200) return res({ scene: N.NS.scene, stopped: N.NS.wfStopped || 0, y: +S.y.toFixed(2), card: !!N.NS.card, running: S.running }); S.y += 0.05; k++; requestAnimationFrame(f); };
  requestAnimationFrame(requestAnimationFrame.bind(null, f));
});
const bub = () => { const b = document.getElementById('wfBub'), c = document.getElementById('gl'); if (!b) return { shown: false };
  const r = b.getBoundingClientRect(), q = c.getBoundingClientRect();
  return { shown: !b.classList.contains('hidden') && r.width > 0, think: b.classList.contains('think'), text: b.innerText, inside: r.left >= q.left - 1 && r.right <= q.right + 1 && r.top >= q.top - 1 && r.bottom <= q.bottom + 1, cx: (r.left + r.right) / 2 - q.left }; };
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  return { ctx, pg, errs };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [], lines = [];
  for (const [n, hash] of [[1, ''], [2, '#n=2&m=0&s=0&b=&t=&lo=0']]) {
    const { ctx, pg, errs: e } = await open(b, hash);
    try {
      if (n === 1) {
        // mirror wording and the button, from the page itself
        const m = await pg.evaluate(() => {
          const N = window.__night, W = window.__walkTest, bar = document.getElementById('roomBar'), sit = document.getElementById('sit');
          const sitLines = (JSON.stringify(N.N1).match(/"[^"]*mirror[^"]*"/gi) || []).filter((s) => /\bsit\b/i.test(s));
          const label = W.CONFIG.binds.sit.label;
          const was = [bar.className, sit.className]; bar.classList.remove('hidden'); sit.classList.remove('hidden');
          const cs = getComputedStyle(sit), ring = getComputedStyle(sit, '::after'), box0 = sit.getBoundingClientRect();
          const out = { sitLines, label, anim: ring.animationName, running: sit.getAnimations({ subtree: true }).length, still: cs.animationName === 'none', bg: cs.backgroundColor };
          bar.className = was[0]; sit.className = was[1];
          return out;
        });
        report(m.sitLines.length === 0 && !/\bsit\b/i.test(m.label), 'mirror: no line tells him to sit (he does not sit there)', m);
        report(m.anim === 'sitPulse' && m.running > 0 && m.still, 'mirror: "Face the mirror" pulses (a ring round it; the button stays still to tap)', m);
      }
      await toCorridor(pg);
      // session 56: the stop moved into the corridor (N1.wfLine, owner 29 Nov 17:19 item 3); 'cable' is kept 0.9 m short of the line so every offset below holds
      const cable = await pg.evaluate(() => window.__night.N1.wfLine - 0.9);
      if (n === 1) {
        const pre = await pg.evaluate(walk, [2.0, cable + 0.8, false]);
        report(pre.scene === 'walk' && !pre.stopped, 'whiteface: before its line nothing stops him', pre);
      } else {
        const j = await pg.evaluate(walk, [cable + 0.3, cable + 2.0, true]);
        report(j.scene === 'walk' && !j.stopped, 'whiteface: a test jump past the line does not stop him', j);
      }
      const w = await pg.evaluate(walk, [cable + 0.3, cable + 2.2, false]);
      report(w.scene === 'wf' && !w.card && w.running, `whiteface: night ${n}, past its line in the corridor he is stopped, no page over the picture`, w);
      if (w.scene !== 'wf') throw new Error('not stopped');
      const y0 = await pg.evaluate(() => [window.__night.S.x, window.__night.S.y]);
      await pg.keyboard.down('KeyW'); await pg.waitForTimeout(1000); await pg.keyboard.up('KeyW');
      const y1 = await pg.evaluate(() => [window.__night.S.x, window.__night.S.y]);
      report(Math.hypot(y1[0] - y0[0], y1[1] - y0[1]) < 0.05, `whiteface: night ${n}, he is held while it speaks`, { y0, y1 });
      await pg.waitForFunction(() => window.__night.NS.wf && window.__night.NS.wf.phase === 'say', null, { timeout: 15000 }).catch(() => {});
      const s = await pg.evaluate(() => { const N = window.__night, W = N.NS.wf, R = N.CONFIG ? 0 : 0; return { phase: W && W.phase, ahead: W ? +(W.p.y - N.S.y).toFixed(2) : null, side: W ? +(W.p.x - N.S.x).toFixed(2) : null, minD: +window.__s48.minD.toFixed(2), need: +(window.__walkTest.CONFIG.clownR + window.__walkTest.CONFIG.performerR).toFixed(2), want: (N.N1.wfNights[Math.min(N.NS.night, N.N1.wfNights.length) - 1] || [''])[0], card: !!N.NS.card }; });
      const b1 = await pg.evaluate(bub);
      lines.push(b1.text || '');
      report(s.phase === 'say' && s.ahead > 0.6 && Math.abs(s.side) <= 1.0 && s.minD >= s.need && !s.card, `whiteface: night ${n}, it walks into his way without touching him`, s);
      report(b1.shown && !b1.think && b1.inside && b1.text.indexOf(s.want) >= 0 && /Whiteface/.test(b1.text), `whiteface: night ${n}, tonight's line in a bubble over it, inside the picture`, b1);
      await pg.click('#wfBub #wfNext');
      const b2 = await pg.evaluate(bub);
      const cx = await pg.evaluate(() => { const N = window.__night, v = N.chars.clown.root.position.clone().project(window.__walkTest.camera); return (v.x + 1) / 2 * N.S.w; });
      // session 60: the thought is tonight's own (N1.wfMindNights, owner 29 Nov "change every night"; the check had night 1's words for every night)
      const mind = await pg.evaluate(() => { const L = window.__night.N1.wfMindNights, n = window.__night.NS.night; return { want: L[Math.min(n, L.length) - 1], first: L[0] }; });
      const own = mind.want.length > 0 && mind.want.every((l) => b2.text.indexOf(l) >= 0) && (n === 1 || mind.want.join('|') !== mind.first.join('|'));
      report(b2.shown && b2.think && b2.inside && own && Math.abs(b2.cx - cx) < 160, `whiteface: night ${n}, his thought in a bubble over him`, { b2, cx, want: mind.want });
      await pg.click('#wfBub #wfGo');
      const back = await pg.evaluate(() => ({ scene: window.__night.NS.scene, running: window.__night.S.running, hold: window.__night.NS.wfHold, bub: !document.getElementById('wfBub').classList.contains('hidden') }));
      await pg.waitForFunction(() => !window.__night.NS.wf, null, { timeout: 15000 }).catch(() => {});
      const home = await pg.evaluate(() => { const N = window.__night, p = N.S.data.performers.find((q) => q.name === 'whiteface'), at = N.N1.wfAt || p.at, c = N.chars.whiteface.root.position; return { gone: !N.NS.wf, off: +Math.hypot(c.x - at[0], -c.z - at[1]).toFixed(2), minD: +window.__s48.minD.toFixed(2) }; });
      report(back.scene === 'walk' && back.running && !back.hold && !back.bub && home.gone && home.off < 0.1 && home.minD >= s.need, `whiteface: night ${n}, Keep walking: he walks on, it goes back to its place without touching him`, { back, home });
    } catch (x) { report(false, `night ${n}: run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  report(lines.length === 2 && !!lines[0] && lines[0] !== lines[1], 'whiteface: night 2\'s line differs from night 1\'s', lines);
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s48 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
