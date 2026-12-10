// Session 69 probe: the landscape smoke's intermittent line "wings: child is seen (1 px) but hidden" (runs 212, 234, 280, 281). The child's place and her
// idle loop at 40 moments, per screen: how many of the wings shot's pixels she changes, at her place and at places near it (AT=dx/dy pairs tried in the log).
// Gate: at her place she changes none at any moment, on all three screens, and she is still seen in the entrance shot. Ends with RESULT s69 wings n of m pass.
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
  await pg.waitForFunction(() => !!window.__night, null, { timeout: 180000 });
  const click = async (re) => { await pg.waitForFunction((s) => [...document.querySelectorAll('button')].some((b) => new RegExp(s).test(b.innerText) && b.getClientRects().length > 0), re.source, { timeout: 120000 }); await pg.evaluate((s) => [...document.querySelectorAll('button')].find((b) => new RegExp(s).test(b.innerText) && b.getClientRects().length > 0).click(), re.source); };
  for (let i = 0; i < 60 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'paint'; i++) { await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText === 'Start' && x.getClientRects().length > 0); if (b) b.click(); }); await pg.waitForTimeout(2000); }
  for (let i = 0; i < 150 && !(await pg.evaluate(() => window.__night.NS.scene === 'boardwall' || [...document.querySelectorAll('button')].some((b) => /act board/.test(b.innerText) && b.getClientRects().length > 0))); i++) { await pg.keyboard.press('Space'); await pg.waitForTimeout(800); if (process.env.DEBUG && i % 10 === 0) console.log('route', i, await pg.evaluate(() => window.__night.NS.scene + ' ' + [...document.querySelectorAll('button')].filter((b) => b.getClientRects().length > 0).map((b) => b.innerText).join('|'))); }
  if ((await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall') await click(/act board/);
  for (let i = 0; i < 40 && (await pg.evaluate(() => window.__night.NS.scene)) !== 'boardwall'; i++) { await pg.keyboard.down('KeyW'); await pg.waitForTimeout(400); await pg.keyboard.up('KeyW'); }
  await click(/^The fall$/);
  await click(/^(Perform it|Do it)$/);
  await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.running, null, { timeout: 120000 });
}
function measure(arg) {
  const N = window.__night, W = window.__walkTest, R = W.renderer, gl = R.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  const read = () => { W.renderFrame(); const b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; };
  N.S.running = false; if (N.S.raf) { cancelAnimationFrame(N.S.raf); N.S.raf = 0; }
  window.__keepFreed = true;
  const was = N.S.shot, m = N.crew.find((c) => c.cd.id === 'child'), u = m.root.userData, out = [];
  let dur = 0; for (const a of u.mixer._actions || []) if (a.isRunning()) dur = Math.max(dur, a.getClip().duration);
  N.S.shot = ''; W.cutTo(arg.shot);
  for (const c of N.crew) c.root.visible = c === m;
  m.root.visible = false; const bare = read(); m.root.visible = true;
  const px0 = m.root.position.x, pz0 = m.root.position.z;
  for (const [dx, dy] of arg.places) {
    m.root.position.x = px0 + dx; m.root.position.z = pz0 - dy;
    const ns = []; let where = null;
    for (let k = 0; k < arg.times; k++) {
      u.mixer.setTime((dur || 2) * k / arg.times);
      const b = read(); let n = 0;
      for (let i = 0; i < b.length; i += 4) if (b[i] !== bare[i] || b[i + 1] !== bare[i + 1] || b[i + 2] !== bare[i + 2]) { n++; if (!where) { const p = i / 4; where = [p % w, h - 1 - (p - p % w) / w]; } }
      ns.push(n);
    }
    out.push({ place: [dx, dy], most: Math.max(...ns), moments: ns.filter((n) => n > 0).length, where });
  }
  m.root.position.x = px0; m.root.position.z = pz0;
  N.S.shot = ''; W.cutTo(was);
  return { dur: +dur.toFixed(2), w, h, out };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  for (const sc of [{ n: 'land', w: 844, h: 390, t: true }, { n: 'phone', w: 390, h: 844, t: true }, { n: 'desk', w: 1280, h: 720, t: false }]) {
    const ctx = await b.newContext({ viewport: { width: sc.w, height: sc.h }, isMobile: sc.t, hasTouch: sc.t }), pg = await ctx.newPage();
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await toCorridor(pg);
    const places = sc.n === 'land' ? [[0, 0], [-0.03, 0], [-0.06, 0], [0.03, 0], [0.06, 0], [0, 0.04], [0, 0.08], [0, -0.04], [0, -0.08]] : [[0, 0]];
    const r = await pg.evaluate(measure, { shot: 'wings', places, times: 40 });
    for (const o of r.out) console.log(`PLACE ${sc.n} ${o.place.join('/')}: most ${o.most} px, at ${o.moments} of 40 moments, first at ${o.where} of ${r.w}x${r.h} (loop ${r.dur} s)`);
    report(r.out[0].most === 0, `${sc.n}: the child is on no pixel of the wings shot at any moment of her idle`, r.out[0]);
    const e = await pg.evaluate(measure, { shot: 'entrance', places: [[0, 0]], times: 2 });
    report(e.out[0].most > 100, `${sc.n}: she is seen in the entrance shot`, e.out[0]);
    await ctx.close();
  }
  console.log(`RESULT s69 wings ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
