// Session 55 probe (HANDOFF session 54: "at play size the two figures stand touching at the blow (roots 0.65 m apart); not swept for body clipping").
// Body touch in the ring, the class of session 46's touch probe (F52) moved to the act scene: the surfaces of two bodies as drawn (skinned, posed)
// sampled every 0.02 m into 0.025 m cells; a cell holding both bodies is the two meshes touching or passing into each other.
// Each act with a partner, played on game time like probe_s54_trade/drill (CI, software GL, desk): tit-for-tat (nights 2 and 5) and the drill (night 5).
// Phases: the partner follows him outside the light; he walks into the light; the press and the blow (or the bark); he walks at the partner for 2 s.
// Also the band leader (the stagehand) and the whiteface's own place: the clown at the play area's edge nearest each, facing it.
// Every 3rd frame (every frame in the blow) the shared cells are counted. FAIL when any frame shares a cell. Ends with RESULT s55 acttouch n of m pass.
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
const RUN = async (id) => {
  const N = window.__night, NS = N.NS, S = N.S, N1 = N.N1, THREE = await import('three');
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  NS.touch = false; N.startAct(id);
  for (let i = 0; i < 600 && !(NS.A && NS.A.phase === 'fall'); i++) N.stepFrame(1 / 60);
  const A = NS.A, F = A.F, wf = N.chars.whiteface, c = N.chars.clown, sh = N.cast.stagehand, btn = document.getElementById('fallBtn');
  const CELL = 0.025, STEP = 0.02, v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q = new THREE.Vector3();
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const cells = (root) => { root.updateMatrixWorld(true); const set = new Set();
    root.traverse((m) => { if (!m.isMesh || !shown(m) || !m.geometry.attributes.position) return;
      if (m.material && m.material.side === THREE.BackSide) return;
      const g = m.geometry, idx = g.index, n = idx ? idx.count : g.attributes.position.count;
      const P = (i, out) => { m.getVertexPosition(idx ? idx.getX(i) : i, out); return out.applyMatrix4(m.matrixWorld); };
      for (let t = 0; t + 2 < n; t += 3) { P(t, v0); P(t + 1, v1); P(t + 2, v2);
        const k = Math.min(12, Math.max(1, Math.ceil(Math.max(v0.distanceTo(v1), v1.distanceTo(v2), v2.distanceTo(v0)) / STEP)));
        for (let a = 0; a <= k; a++) for (let b = 0; a + b <= k; b++) { const cc = k - a - b;
          q.set(0, 0, 0).addScaledVector(v0, a / k).addScaledVector(v1, b / k).addScaledVector(v2, cc / k);
          set.add(Math.floor(q.x / CELL) + ',' + Math.floor(q.y / CELL) + ',' + Math.floor(q.z / CELL)); } } });
    return set; };
  const rows = {};
  const sample = (phase, other, who) => {
    if (!shown(other)) return;
    const a = cells(c.root), b = cells(other); let shared = 0, cy = 0;
    for (const k of a) if (b.has(k)) { shared++; cy += +k.split(',')[1]; }
    const r = rows[phase + ' ' + who] || (rows[phase + ' ' + who] = { frames: 0, hits: 0, worst: 0, at: null });
    r.frames++;
    const roots = +Math.hypot(other.position.x - c.root.position.x, other.position.z - c.root.position.z).toFixed(2);
    if (shared) { r.hits++; if (shared > r.worst) r.worst = shared, r.at = { t: +F.t.toFixed(2), stage: F.stage, roots, y: +(cy / shared * CELL).toFixed(2) }; }
    r.minRoots = Math.min(r.minRoots ?? 9, roots);
  };
  const partner = wf.root.parent === N.scenes.act;
  // 1. follow: outside the light, on the far side of the pool from the whiteface
  for (let i = 0; i < 120 && F.stage === 'settle'; i++) N.stepFrame(1 / 60);
  const side = wf.root.position.x >= F.px ? 1 : -1;
  A.x = Math.max(-3.6, Math.min(3.6, F.px - side * (F.N.pool + 1.0))); A.z = F.pz;
  for (let i = 0; i < 180; i++) { N.stepFrame(1 / 60); if (i % 3 === 0 && partner) sample('follow', wf.root, 'whiteface'); }
  // 2. into the light at his walk speed until the button lights
  for (let i = 0; i < 600 && !(F.stage === 'roll' && !F.on && btn.classList.contains('lit')); i++) {
    const s = N1.fallWalk / 60, dx = F.px - A.x; A.x += Math.abs(dx) <= s ? dx : Math.sign(dx) * s; A.z = F.pz;
    N.stepFrame(1 / 60); if (i % 3 === 0 && partner) sample('walk in', wf.root, 'whiteface');
  }
  // 3. the press and the blow, every frame
  N.fallPress(0);
  for (let i = 0; i < 90; i++) { N.stepFrame(1 / 60); if (partner) sample('press', wf.root, 'whiteface'); }
  for (let i = 0; i < 60; i++) N.stepFrame(1 / 60);
  // 4. he walks straight at the partner for 2 s (a player testing him)
  for (let i = 0; i < 120; i++) {
    const p = wf.root.position, dx = p.x - A.x, dz = p.z - A.z, d = Math.hypot(dx, dz) || 1, s = N1.fallWalk / 60;
    A.x = Math.max(-N1.fallArea[0], Math.min(N1.fallArea[0], A.x + dx / d * s)); A.z = Math.max(-N1.fallArea[1], Math.min(N1.fallArea[1], A.z + dz / d * s));
    N.stepFrame(1 / 60); if (i % 3 === 0 && partner) sample('walk at him', wf.root, 'whiteface');
  }
  // 5. the play area's edge nearest the band leader (and the whiteface's own place when he is not the partner), facing it, 1 s
  const edges = [['edge', sh, 'stagehand']];
  if (!partner && shown(wf.root)) edges.push(['edge', wf.root, 'whiteface']);
  for (const [ph, o, who] of edges) {
    if (!o || o.parent !== N.scenes.act) continue;
    for (let i = 0; i < 60; i++) {
      A.x = Math.max(-N1.fallArea[0], Math.min(N1.fallArea[0], o.position.x)); A.z = Math.max(-N1.fallArea[1], Math.min(N1.fallArea[1], o.position.z));
      N.stepFrame(1 / 60); if (i % 3 === 0) sample(ph, o, who);
    }
  }
  return { partner, rows, reach: N1.tradeReach, drillMin: N1.drillMin };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const errs = [];
  for (const [name, hash, id] of [['night 5 tit-for-tat', '#n=5&m=1&s=0', 'trade'], ['night 2 tit-for-tat', '#n=2&m=1&s=0', 'trade'], ['night 5 drill', '#n=5&m=1&s=0', 'drill'], ['night 5 the fall', '#n=5&m=1&s=0', 'fall']]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    try {
      await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); await pg.reload();
      await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
      const r = await pg.evaluate(RUN, id);
      if (!Object.keys(r.rows).length) report(false, `${name}: something sampled`, r);
      for (const [k, row] of Object.entries(r.rows)) report(row.hits === 0, `${name}, ${k}: the clown does not pass into him`, { ...row, reach: r.reach, drillMin: r.drillMin });
    } catch (x) { report(false, `${name}: run`, String(x).slice(0, 300)); }
    await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s55 acttouch ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
