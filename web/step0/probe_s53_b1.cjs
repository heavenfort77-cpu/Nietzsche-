// Session 53 batch 1 probe (owner 29 Nov 12:40 items 3 and 4). Runs on CI (tools/probe_ci.sh), software GL, logic and computed style only.
// Item 3: "the prop girl and strongman dialogue box different from whiteface, make white face dialogue box same as them": the whiteface's speech
//   box has the crew label's look (background, text colour, corners, font size, no tail) and reads "Whiteface: ..." like "Strongman: ..."; his
//   thought keeps the cream thought bubble.
// Item 4: "the old man at the corridor, let him just say 'you can do it.' every night": the stagehand's label is "Stagehand: You can do it." on
//   nights 1 to 7.
// MUT=old serves night1.html with both changes put back (old line, old cream speech box): every item step must FAIL.
// Ends with RESULT s53 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
// the mutation: the page source with the two changes reversed
function mutate(src) {
  const swaps = [
    ["line: 'You can do it.' },", "line: 'Evening. Full house tonight.', lines: { 3: 'Good evening.' } },"],
    ['box-sizing: border-box; background: #1e1714f0; color: #f3ead9; padding: 3px 9px; border-radius: 4px;', 'box-sizing: border-box; background: #f3ead9; color: #1e1714; padding: 9px 14px 10px; border-radius: 14px;'],
  ];
  for (const [a, b] of swaps) { if (src.indexOf(a) < 0) throw new Error('MUT anchor not found: ' + a.slice(0, 40)); src = src.replace(a, b); }
  return src;
}
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  if (MUT === 'old' && path.basename(f) === PAGE) body = mutate(body.toString());
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
async function toCorridor(pg) {
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.offsetParent), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.offsetParent).click(), re.source); await pg.waitForTimeout(400); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.offsetParent); if (b) b.click(); }); await pg.waitForTimeout(500); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.offsetParent))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); }
  await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^(The fall)$/);
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
  await pg.waitForFunction(() => !window.__night.S.room && window.__night.S.y > 1, null, { timeout: 120000 });
  await pg.waitForTimeout(1000);
}
// steps him 0.05 m a frame past the rope until the whiteface stops him
const walk = ([y0, y1]) => new Promise((res) => {
  const N = window.__night, S = N.S;
  N.NS.verbs.fall = true; S.x = -0.3; S.y = y0; N.NS.wfPrevY = undefined;
  let k = 0;
  const f = () => { if (N.NS.scene !== 'walk' || S.y >= y1 || k > 200) return res({ scene: N.NS.scene }); S.y += 0.05; k++; requestAnimationFrame(f); };
  requestAnimationFrame(requestAnimationFrame.bind(null, f));
});
// the computed look of a box: the parts the owner sees
const look = (sel) => {
  const b = typeof sel === 'string' ? document.querySelector(sel) : sel, cs = getComputedStyle(b), af = getComputedStyle(b, '::after');
  return { bg: cs.backgroundColor, color: cs.color, radius: cs.borderTopLeftRadius, font: cs.fontSize, tail: af.content !== 'none' && af.content !== '' && af.content !== 'normal', text: b.innerText };
};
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
  const errs = [];
  // item 4: every night's label for the stagehand
  const said = {};
  for (let n = 1; n <= 7; n++) {
    const { ctx, pg, errs: e } = await open(b, n === 1 ? '' : `#n=${n}&m=0&s=0&b=&t=&lo=0`);
    try { said[n] = await pg.evaluate(() => { const N = window.__night, m = N.crew.find((c) => c.cd.id === 'stagehand'); return { night: N.N1.night, text: m.lineText }; }); }
    catch (x) { said[n] = { err: String(x).slice(0, 120) }; }
    errs.push(...e); await ctx.close();
  }
  for (let n = 1; n <= 7; n++) report(said[n].night === n && said[n].text === 'Stagehand: You can do it.', `old man (stagehand) in the hall says "You can do it." on night ${n}`, said[n]);
  // item 3: the whiteface's box against a crew label, on night 1
  const { ctx, pg, errs: e } = await open(b, '');
  try {
    await toCorridor(pg);
    // session 56: the stop moved into the corridor (N1.wfLine); 'cable' is kept 0.9 m short of the line so the walk below still crosses it
    const cable = await pg.evaluate(() => window.__night.N1.wfLine - 0.9);
    const w = await pg.evaluate(walk, [cable + 0.3, cable + 2.2]);
    if (w.scene !== 'wf') throw new Error('whiteface did not stop him: ' + w.scene);
    await pg.waitForFunction(() => window.__night.NS.wf && window.__night.NS.wf.phase === 'say', null, { timeout: 15000 });
    const r = await pg.evaluate((src) => {
      const look = eval(src), lab = window.__night.crew.find((c) => c.cd.id === 'strongman').lab;
      return { wf: look('#wfBub'), crew: look(lab), think: document.getElementById('wfBub').classList.contains('think') };
    }, '(' + look.toString() + ')');
    const same = r.wf.bg === r.crew.bg && r.wf.color === r.crew.color && r.wf.radius === r.crew.radius && r.wf.font === r.crew.font && !r.wf.tail && !r.think;
    report(same, 'whiteface: its speech box has the crew label look (background, text, corners, font, no tail)', r);
    report(/^Whiteface: /.test(r.wf.text), 'whiteface: its line reads "Whiteface: ..." like "Strongman: ..."', r.wf.text.slice(0, 60));
    await pg.click('#wfBub #wfNext');
    const t = await pg.evaluate((src) => ({ look: eval(src)('#wfBub'), think: document.getElementById('wfBub').classList.contains('think') }), '(' + look.toString() + ')');
    report(t.think && t.look.bg === 'rgb(243, 234, 217)' && t.look.tail && /clown for others\?/.test(t.look.text), 'his thought keeps the cream thought bubble with its dots', t);
  } catch (x) { report(false, 'whiteface run', String(x).slice(0, 200)); }
  errs.push(...e); await ctx.close();
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s53 b1 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
