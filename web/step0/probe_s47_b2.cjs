// Session 47 batch 2 probe (owner 28 Nov 21:32 items 1, 3, 4, 7). Runs on CI (tools/probe_ci.sh), software GL, logic only.
// 1: the logo goes at once on night 2 and after about 2.8 s on night 1. 3: night 1's board has the fall only, as a paper note. 4: a shard count is one
// symbol and "x" and the number. 7: the child's button says Press FALL.
// MUT=old serves the page with the four switches back (logoFirstOnly, boardOnlyFall1, shardCount false, verb Trip): every step must FAIL. Ends with RESULT s47 b2 n of m pass.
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
    for (const [a, b] of [['logoFirstOnly: true,', 'logoFirstOnly: false,'], ['boardOnlyFall1: true,', 'boardOnlyFall1: false,'], ['shardCount: true,', 'shardCount: false,'], ["verbText: 'Press FALL'", "verbText: 'Trip'"]]) { if (t.split(a).length !== 2) throw new Error('not found once: ' + a); t = t.replace(a, b); }
    r.end(t); return;
  }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  // when the logo gets its hidden class, ms since the page started loading
  await pg.addInitScript(() => { window.__logoAt = -1; const w = () => { const l = document.getElementById('logo'); if (!l) return setTimeout(w, 5); new MutationObserver(() => { if (window.__logoAt < 0 && l.classList.contains('hidden')) window.__logoAt = Math.round(performance.now()); }).observe(l, { attributes: true }); }; w(); });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  // night 1
  let o = await open(b, '');
  const n1 = await o.pg.evaluate(() => { const N = window.__night; return { logoAt: window.__logoAt, acts: N.NS.acts.map((a) => a.id), child: N.N1.crew.find((c) => c.id === 'child').verbText, btns: [...document.querySelectorAll('#boardActs button')].map((x) => x.className) }; });
  const sh = await o.pg.evaluate(() => { const N = window.__night; N.NS.shards = 7; N.shopCard(); const s = document.getElementById('shards'); return { icons: s.querySelectorAll('.shard').length, text: s.textContent.replace(/\s+/g, ' ').trim() }; });
  errs.push(...o.errs); await o.ctx.close();
  // night 2
  o = await open(b, '#n=2&m=0&s=0&b=&t=&lo=0');
  const n2 = await o.pg.evaluate(() => ({ logoAt: window.__logoAt, acts: window.__night.NS.acts.map((a) => a.id) }));
  errs.push(...o.errs); await o.ctx.close();
  report(n1.logoAt - n2.logoAt > 2000, 'item 1: the logo goes at once on night 2, after about 2.8 s on night 1', { night1Ms: n1.logoAt, night2Ms: n2.logoAt });
  report(n1.acts.length === 1 && n1.acts[0] === 'fall', 'item 3: night 1 board has the fall only', n1.acts);
  report(n1.btns.length === 1 && /paper/.test(n1.btns[0]), 'item 3: night 1 shows one paper note covering the baked cards', n1.btns);
  report(n2.acts.length >= 2 && n2.acts[0] === 'fall', 'item 3: night 2 board still has the fall and tonight\'s tryout', n2.acts);
  report(sh.icons === 1 && /×7/.test(sh.text), 'item 4: seven shards show as one symbol and x7', sh);
  report(n1.child === 'Press FALL', 'item 7: the child\'s button says Press FALL', n1.child);
  report(errs.length === 0, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s47 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close();
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
