// Session 68 batch 2 probe (owner 10 Dec 09:32 "yes": the broom, the pace stick and the bowler into the game). Runs on CI (tools/probe_ci.sh).
// In the ring: the sweep's broom and the drill's pace stick are the approved art in his hand, the box props' lengths kept (1.375 m, 1.1 m), not through
// the floor; the broom leaves his hands at the press. In the Mirror: each act lays its own prop, only that one, inside its floor ring.
// Pictures between BEGIN FILE and END FILE: s68-sweep.jpg (and its press), s68-drill.jpg and s68-mw.jpg (the five props in the Mirror hall).
// MUT=swap serves the page with the broom laid for the drill (the Mirror steps must FAIL). Ends with RESULT s68 props n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT === 'swap' && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), a = '    drill: NS.paceArt,'; if (t.split(a).length !== 2) throw new Error('text not found once'); r.end(t.replace(a, '    drill: NS.broomArt.clone(),')); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// part: 'sweep', 'drill' or 'mw', each on its own fresh page (the Mirror straight after an unfinished act would keep the act's prop in his hand, which play never does)
const RUN = async (part) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, S = N.S, c = N.chars.clown, THREE = await import('three');
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  // no audio: the drum roll runs on game time
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  NS.touch = false;
  const gl = document.getElementById('gl'), W = 320, H = 240, sheet = document.createElement('canvas'); sheet.width = 4 * W; sheet.height = part === 'mw' ? 2 * H : H;
  const sx = sheet.getContext('2d'); let n = 0;
  // the canvas cut round a world point, zoomed
  const pic = (cam, p, z) => { N.stepFrame(1 / 60); const v = new THREE.Vector3(p[0], p[1], p[2]).project(cam), w = gl.width / z, h = w * H / W;
    sx.drawImage(gl, (v.x + 1) / 2 * gl.width - w / 2, (1 - v.y) / 2 * gl.height - h / 2, w, h, (n % 4) * W, Math.floor(n / 4) * H, W, H); n++; };
  const out = { ring: {}, mw: {} }, box = new THREE.Box3(), size = new THREE.Vector3();
  const held = (o) => { const at = o.parent; o.updateWorldMatrix(true, true); box.setFromObject(o, true); const low = box.min.y; const q = new THREE.Group(); q.add(o.children[0].clone()); q.updateMatrixWorld(true); box.setFromObject(q, true); box.getSize(size);
    return { on: o.visible, hand: !!at && at.name === 'hand_R', m: size.toArray().map((x) => +x.toFixed(2)), low: +low.toFixed(2), mats: [...new Set(o.children[0] ? (() => { const a = []; o.traverse((m) => { if (m.isMesh) a.push(m.material.name); }); return a; })() : [])].sort() }; };
  for (const id of part === 'mw' ? [] : [part]) {
    N.startAct(id);
    const r = out.ring[id] = {}, o = id === 'sweep' ? N.actObj.broom : N.actObj.baton;
    let lows = [], shot = false;
    for (let i = 0; i < 60 * 40 && NS.A; i++) {
      const A = NS.A, F = A.F;
      if (F && A.phase === 'fall') {
        if (!F.on && F.up <= 0 && F.stage !== 'result') { A.x = F.px; A.z = F.pz; }
        if (F.stage === 'roll' && !F.on) {
          if (!shot) { for (let k = 0; k < 24; k++) { N.stepFrame(1 / 60); if (k % 6 === 0) lows.push(held(o).low); } r.held = held(o); pic(N.actCam, [A.x, 0.9, A.z], 8); shot = true; }
          if (document.getElementById('fallBtn').classList.contains('lit')) {
            N.fallPress(0); for (let k = 0; k < 30; k++) N.stepFrame(1 / 60);
            r.pressed = { inHand: N.actObj.broom.visible, out: N.actObj.broomOut.visible };
            if (id === 'sweep') pic(N.actCam, [A.x, 0.9, A.z], 8);
            break;
          }
        }
      }
      N.stepFrame(1 / 60);
    }
    r.low = Math.min(...lows);
    N.actObj.broomOut.visible = false;
  }
  for (const id of part === 'mw' ? ['fall', 'sweep', 'scale', 'drill', 'trade'] : []) {
    NS.act = id; NS.actInfo = { scene: 'results', perfects: 1, goods: 3, misses: 0, actLaughs: 40, mask: 2 };
    NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = ['photo'];
    N.enterMW(); S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
    const M = NS.mw; for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0;
    const st = (k) => { for (let i = 0; i < k; i++) { M.laughs = 900; M.over = ''; N.stepFrame(1 / 60); } };
    N.gpStop(c); st(20); M.cutting = false; M.propLay = true; st(1); M.x += 1.0; st(20);
    const group = N.scenes.mw.children.find((o) => o.children.some((k) => k.name === 'prop_' + id)), on = group ? group.children.filter((k) => /^prop_/.test(k.name) && k.visible).map((k) => k.name) : [];
    const o = group && group.children.find((k) => k.name === 'prop_' + id); let far = 0, low = 9, mats = new Set();
    if (o) { group.updateWorldMatrix(true, true); const v = new THREE.Vector3(); o.traverse((m) => { if (!m.isMesh) return; mats.add(m.material.name); const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); far = Math.max(far, Math.hypot(v.x - M.propX, v.z - M.propZ)); low = Math.min(low, v.y); } }); }
    out.mw[id] = { on, far: +far.toFixed(2), low: +low.toFixed(2), mats: [...mats].sort() };
    pic(N.mwCam, [(M.x + M.propX) / 2, 0.8, M.propZ], 2.2);
  }
  out.sheet = sheet.toDataURL('image/jpeg', 0.9).split(',')[1];
  return out;
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const pg = await b.newPage({ viewport: { width: 1280, height: 720 } }), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  const part = async (name) => {
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=5&m=1&s=0`); await pg.reload();
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
    await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 60000 });
    return pg.evaluate(RUN, name);
  };
  const sw = await part('sweep'), dr = await part('drill'), mw = await part('mw'), r = { ring: { ...sw.ring, ...dr.ring }, mw: mw.mw }, S = r.ring.sweep, D = r.ring.drill;
  report(S.held && S.held.on && S.held.hand && Math.abs(Math.max(...S.held.m) - 1.375) < 0.02 && S.held.mats.join() === 'CRIMSON,GOLD,OCHRE', 'the sweep: the approved broom in his right hand, 1.375 m', S.held);
  report(S.low > -0.15, 'the sweep: the broom stays above the floor, within 0.15 m', { low: S.low });
  report(S.pressed && !S.pressed.inHand && S.pressed.out, 'the sweep: the press sends the broom out of his hands', S.pressed);
  report(D.held && D.held.on && D.held.hand && Math.abs(Math.max(...D.held.m) - 1.1) < 0.02 && D.held.mats.join() === 'GOLD,SHOE', 'the drill: the approved pace stick in his right hand, 1.1 m', D.held);
  const want = { fall: 'CRIMSON,GOLD,OCHRE', sweep: 'CRIMSON,GOLD,OCHRE', drill: 'GOLD,SHOE', trade: 'CRIMSON,HAT' };
  for (const id of ['fall', 'sweep', 'scale', 'drill', 'trade']) { const m = r.mw[id]; report(m.on.join() === 'prop_' + id && m.far > 0.2 && m.far <= 0.56 && m.low > -0.03 && m.low < 0.05 && (!want[id] || m.mats.join() === want[id]), `the Mirror, ${id}: its own prop, alone, on the floor inside the ring`, m); }
  report(!errs.length, 'no page errors', errs.slice(0, 3));
  for (const [k, sh] of [['sweep', sw.sheet], ['drill', dr.sheet], ['mw', mw.sheet]]) { console.log(`BEGIN FILE s68-${k}.jpg ${sh.length}`); console.log(sh.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s68 props ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
