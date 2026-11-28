// Session 47 batch 3 probe (owner 28 Nov 21:32 items 2, 8, 9, 10, and 21:39 "the words have no contrast"). Runs on CI (tools/probe_ci.sh), software GL, logic only.
// 2: walking across the line before the whiteface (0.05 m a frame) stops him: the whiteface card with tonight's line (night 2's differs from night 1's),
//    Next shows his thought, Keep walking returns to the walk with the loop running. A test placing him past it in one jump does not stop.
// 8: night 1, going into the mirror shows the pages (titles in order) and Go starts the Mirror World; night 2 shows none.
// 9: the card after the Mirror World says what the wipe means (win) and that no paint comes off (loss).
// Contrast: card text over the picture and the overlay lines have a backing at least 85% opaque and text against it at 7:1 or more.
// MUT=old: wfStop, mwPages off, the why lines and the contrast rules removed: every item step must FAIL. Ends with RESULT s47 b3 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT === 'old' && path.basename(f) === PAGE) {
    let t = fs.readFileSync(f, 'utf8');
    for (const [a, b] of [['wfStop: true,', 'wfStop: false,'], ['mwPages: true,', 'mwPages: false,'], ["winWhy: ['", "winWhy: [], winWhyOld: ['"], ["loseWhy: ['", "loseWhy: [], loseWhyOld: ['"],
      ['.card.see .quote, .card.see > p, .card.see > h2, .card.see .wfSay, .card.see .pageTxt { background: #0c0809e8;', '.card.see .noq { background: #0c0809e8;'],
      ['#goal, #verbCap, #mwTip, #thought, #hint { background: #0c0809d9;', '#noq { background: #0c0809d9;']]) { if (t.split(a).length !== 2) throw new Error('not found once: ' + a); t = t.replace(a, b); }
    r.end(t); return;
  }
  r.end(fs.readFileSync(f));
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
  // the room fades into the corridor first (it places him at the corridor's start)
  await pg.waitForFunction(() => !window.__night.S.room && window.__night.S.y > 1, null, { timeout: 120000 });
  await pg.waitForTimeout(1000);
}
// walk him across the whiteface's line, 0.05 m a frame; or jump him past it at once (jump = true)
const cross = (jump) => new Promise((res) => {
  const N = window.__night, S = N.S, line = S.data.performers.find((p) => p.name === 'whiteface').at[1] - N.N1.wfStopAhead;
  // night 1: the rope blocks the corridor until his fall over it (a player falls over it before he reaches the whiteface)
  N.NS.verbs.fall = true; S.x = -0.3; S.y = line - 0.4;
  if (jump) { requestAnimationFrame(() => { S.y = line + 1.0; setTimeout(() => res({ scene: N.NS.scene, card: !!document.getElementById('card_wf') }), 1500); }); return; }
  let k = 0;
  const tr = [];
  const f = () => { if (k % 6 === 0) tr.push([+S.y.toFixed(2), N.NS.wfPrevY === undefined ? null : +N.NS.wfPrevY.toFixed(2), S.mode, !!S.room, N.NS.wfStopped || 0, S.back, S.ended]); if (N.NS.scene !== 'walk' || k > 30) return res({ scene: N.NS.scene, card: !!document.getElementById('card_wf'), running: S.running, text: (document.getElementById('card_wf') || {}).innerText || '', line: +line.toFixed(2), tr: (document.getElementById('card_wf') ? [] : tr) }); S.y += 0.05; k++; requestAnimationFrame(f); };
  requestAnimationFrame(f);
});
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  return { ctx, pg, errs };
}
const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number); const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return { L: 0.2126 * f(m[0]) + 0.7152 * f(m[1]) + 0.0722 * f(m[2]), a: m.length > 3 ? m[3] : 1 }; };
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  const lines = [];
  for (const [n, hash] of [[1, ''], [2, '#n=2&m=0&s=0&b=&t=&lo=0']]) {
    const { ctx, pg, errs: e } = await open(b, hash);
    try {
      await toCorridor(pg);
      if (n === 2) { const j = await pg.evaluate(cross, true); report(j.scene === 'walk' && !j.card, 'item 2: a test jump past the line does not stop him', j); await pg.evaluate(() => { window.__night.NS.wfPrevY = undefined; }); }
      const w = await pg.evaluate(cross, false);
      const want = await pg.evaluate((n) => { const L = window.__night.N1.wfNights || []; return (L[Math.min(n, L.length) - 1] || [''])[0]; }, n);
      lines.push(w.text.split('\n').filter(Boolean).slice(1).join(' '));
      report(w.scene === 'wf' && w.card && !w.running && !!want && w.text.indexOf(want) >= 0, `item 2: night ${n}, walking past, the whiteface stops him with tonight's line`, w);
      let th = '';
      if (w.card) { await pg.click('#wfNext'); th = await pg.evaluate(() => document.getElementById('card_wf').innerText); }
      report(/kill my "self"\?/.test(th) && /clown for others\?/.test(th), `item 2: night ${n}, his thought follows`, th);
      if (th) await pg.click('#wfGo');
      const back = await pg.evaluate(() => ({ scene: window.__night.NS.scene, running: window.__night.S.running, card: !!window.__night.NS.card }));
      report(back.scene === 'walk' && back.running && !back.card, `item 2: night ${n}, Keep walking returns to the walk`, back);
      // item 8: into the mirror
      await pg.evaluate(() => window.__night.fogIn());
      await pg.waitForFunction(() => window.__night.NS.scene === 'mw' || window.__night.NS.scene === 'mwpage', null, { timeout: 60000 }).catch(() => {});
      const titles = [];
      for (let i = 0; i < 8 && (await pg.evaluate(() => !!document.getElementById('card_mwpage'))); i++) { titles.push(await pg.evaluate(() => document.querySelector('#card_mwpage h2').innerText)); await pg.click('#pageNext'); }
      const after = await pg.evaluate(() => ({ scene: window.__night.NS.scene, running: window.__night.S.running }));
      const wantT = await pg.evaluate(() => (window.__night.N1.mwPageList || []).map((p) => p[0]));
      if (n === 1) report(titles.length === 5 && titles.join('|') === wantT.join('|') && after.scene === 'mw' && after.running, 'item 8: night 1, the Mirror World pages in order, then Go starts it', { titles, after });
      else report(titles.length === 0 && after.scene === 'mw', 'item 8: night 2 shows no pages', { titles, after });
      // item 9 (night 1 only)
      if (n === 1) {
        const why = await pg.evaluate(() => { const N = window.__night, out = {}; for (const r of ['win', 'lose']) { N.NS.result = r; N.smallWinCard(); out[r] = (document.getElementById('card_small') || {}).innerText || ''; } return out; });
        report(/real you/.test(why.win) && /No paint comes off/.test(why.lose), 'item 9: the card after the mirror says what the wipe means (win) and that no paint comes off (loss)', why);
      }
    } catch (x) { report(false, `night ${n}: run`, String(x).slice(0, 200)); }
    errs.push(...e); await ctx.close();
  }
  report(lines.length === 2 && lines[0] !== lines[1], 'item 2: night 2\'s whiteface line differs from night 1\'s', lines);
  // contrast, from the page's own styles
  const { ctx, pg, errs: e } = await open(b, '');
  const c = await pg.evaluate(() => {
    const out = [], mk = (html) => { const d = document.createElement('div'); d.innerHTML = html; document.body.appendChild(d.firstChild); return document.body.lastChild; };
    const card = mk('<div class="card see"><div class="quote">"Q"<small>s</small></div><p>p</p></div>');
    for (const el of [card.querySelector('.quote'), card.querySelector('.quote small'), card.querySelector('p')]) { const s = getComputedStyle(el), bg = el.tagName === 'SMALL' ? getComputedStyle(el.parentElement).backgroundColor : s.backgroundColor; out.push({ el: el.className || el.tagName, color: s.color, bg }); }
    card.remove();
    for (const id of ['hint', 'goal', 'thought', 'mwTip', 'verbCap']) { const el = document.getElementById(id); if (!el) continue; const s = getComputedStyle(el); out.push({ el: '#' + id, color: s.color, bg: s.backgroundColor }); }
    return out;
  });
  const bad = c.filter((x) => { const t = lum(x.color), g = lum(x.bg); const ratio = (Math.max(t.L, g.L) + 0.05) / (Math.min(t.L, g.L) + 0.05); x.ratio = +ratio.toFixed(1); x.alpha = g.a; return g.a < 0.85 || ratio < 7; });
  report(bad.length === 0, 'contrast: card text and overlay lines on a backing at least 85% opaque, 7:1 or more', { bad, n: c.length });
  errs.push(...e); await ctx.close();
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s47 b3 ${pass} of ${all} pass`);
  await b.close(); srv.close();
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
