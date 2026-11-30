// Session 55 probe (HANDOFF session 54: "at play size the two figures stand touching at the blow (roots 0.65 m apart); not swept for body clipping").
// Body touch in the ring, the class of session 46's touch probe (F52) moved to the act scene: the surfaces of two bodies as drawn (skinned, posed)
// sampled every 0.02 m into 0.025 m cells; a cell holding both bodies is the two meshes touching or passing into each other.
// Each act with a partner, played on game time like probe_s54_trade/drill (CI, software GL, desk): tit-for-tat (nights 2 and 5) and the drill (night 5).
// Phases: the partner follows him outside the light; he walks into the light; the press and the blow (or the bark); he walks at the partner for 2 s.
// Also the band leader (the stagehand) and the whiteface's own place: the clown at the play area's edge nearest each, facing it.
// Every 3rd frame (every frame in the blow) the shared cells are counted. FAIL when any frame shares a cell, except at tit-for-tat's blow the cells within
// 0.2 m of the whiteface's slapping hand or of the clown's hands (the two blows landing: counted as slapCells, not a FAIL). Ends with RESULT s55 acttouch n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  // REACH=<m> and DMIN=<m> serve the page with tradeReach / drillMin changed (to measure a value before it goes into the game)
  if (path.basename(f) === PAGE && (process.env.REACH || process.env.DMIN)) { let s = body.toString(); for (const [k, v] of [['tradeReach', process.env.REACH], ['drillMin', process.env.DMIN]]) if (v) { const re = new RegExp('\\b' + k + ': [0-9.]+'); if (!re.test(s)) throw new Error('anchor ' + k); s = s.replace(re, k + ': ' + v); } body = s; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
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
  // hand: at tit-for-tat's press, the whiteface's slapping hand and the clown's hands: cells within 0.2 m of them are the blows landing (the contact
  // the act wants), counted apart
  const sample = (phase, other, who, hand) => {
    if (!shown(other)) return;
    const a = cells(c.root), b = cells(other); let shared = 0, cy = 0, slap = 0;
    for (const k of a) if (b.has(k)) { const [i, j, l] = k.split(',').map(Number);
      if (hand && hand.some((h) => Math.hypot((i + 0.5) * CELL - h.x, (j + 0.5) * CELL - h.y, (l + 0.5) * CELL - h.z) < 0.2)) { slap++; continue; }
      shared++; cy += j; }
    if (hand) { const r0 = rows[phase + ' ' + who] || (rows[phase + ' ' + who] = { frames: 0, hits: 0, worst: 0, at: null }); r0.slapCells = (r0.slapCells || 0) + slap; }
    const r = rows[phase + ' ' + who] || (rows[phase + ' ' + who] = { frames: 0, hits: 0, worst: 0, at: null });
    r.frames++;
    const roots = +Math.hypot(other.position.x - c.root.position.x, other.position.z - c.root.position.z).toFixed(2);
    if (shared) { r.hits++; if (shared > r.worst) r.worst = shared, r.at = { t: +F.t.toFixed(2), stage: F.stage, roots, y: +(cy / shared * CELL).toFixed(2) }; }
    r.minRoots = Math.min(r.minRoots ?? 9, roots);
  };
  const partner = wf.root.parent === N.scenes.act;
  // he moves only through the game's own input (the act's walk: speed, play area and its margin), as a player's stick
  const steer = (tx, tz) => { const dx = tx - A.x, dz = tz - A.z, d = Math.hypot(dx, dz); if (d < 0.03) { N.input.tx = 0; N.input.ty = 0; return false; } N.input.tx = dx / d; N.input.ty = -dz / d; return true; };
  const walk = (frames, target, ph, other, who, every) => { for (let i = 0; i < frames; i++) { const [tx, tz] = target(); steer(tx, tz); N.stepFrame(1 / 60); if (other && i % every === 0) sample(ph, other, who); } N.input.tx = 0; N.input.ty = 0; };
  // 1. follow: he walks to the far side of the pool from the whiteface, then stands
  for (let i = 0; i < 120 && F.stage === 'settle'; i++) N.stepFrame(1 / 60);
  const side = wf.root.position.x >= F.px ? 1 : -1, fx = F.px - side * (F.N.pool + 1.0), fz = F.pz;
  walk(150, () => [fx, fz], 'follow', partner ? wf.root : null, 'whiteface', 3);
  for (let i = 0; i < 60; i++) { N.stepFrame(1 / 60); if (i % 3 === 0 && partner) sample('follow', wf.root, 'whiteface'); }
  // 2. into the light until the button lights
  for (let i = 0; i < 600 && !(F.stage === 'roll' && !F.on && btn.classList.contains('lit')); i++) {
    steer(F.px, F.pz); N.stepFrame(1 / 60); if (i % 3 === 0 && partner) sample('walk in', wf.root, 'whiteface');
  }
  N.input.tx = 0; N.input.ty = 0;
  // 3. the press and the blow, every frame
  N.fallPress(0);
  const hand = wf.root.getObjectByName('hand_R'), head = c.root.getObjectByName('head'), hv = new THREE.Vector3(), qv = new THREE.Vector3(); let blow = 9;
  const cHands = ['hand_L', 'hand_R'].map((nm) => c.root.getObjectByName(nm)).filter(Boolean), cv = cHands.map(() => new THREE.Vector3());
  for (let i = 0; i < 90; i++) { N.stepFrame(1 / 60); if (partner) { if (hand) { wf.root.updateMatrixWorld(true); c.root.updateMatrixWorld(true); hand.getWorldPosition(hv); cHands.forEach((h, k) => h.getWorldPosition(cv[k])); } sample('press', wf.root, 'whiteface', id === 'trade' && hand ? [hv, ...cv] : null); if (id === 'trade' && hand && head) { head.getWorldPosition(qv); blow = Math.min(blow, hv.distanceTo(qv)); } } }
  for (let i = 0; i < 60; i++) N.stepFrame(1 / 60);
  // 4. he walks straight at the partner for 2 s (a player testing him)
  walk(120, () => [wf.root.position.x, wf.root.position.z], 'walk at him', partner ? wf.root : null, 'whiteface', 3);
  // 5. he walks at the band leader (and at the whiteface's own place when he is not the partner) for 3 s: the play area's edge stops him
  const edges = [[sh, 'stagehand']];
  if (!partner && shown(wf.root)) edges.push([wf.root, 'whiteface']);
  for (const [o, who] of edges) {
    if (!o || o.parent !== N.scenes.act) continue;
    walk(180, () => [o.position.x, o.position.z], 'edge', o, who, 3);
  }
  // 6. measurement, not a gate: how far apart (roots) the clown and each figure must stand, idle and facing each other, to share no cell
  const need = {};
  for (const [o, who] of [[wf.root, 'whiteface'], [sh, 'stagehand']]) {
    if (!o || o.parent !== N.scenes.act) continue;
    const keep = [o.position.clone(), o.rotation.y, c.root.position.clone(), c.root.rotation.y];
    for (let d = 0.45; d <= 1.3; d += 0.05) {
      c.root.position.set(0, 0, 0); c.root.rotation.y = Math.PI / 2; o.position.set(d, 0, 0); o.rotation.y = -Math.PI / 2;
      const a = cells(c.root), b = cells(o); let shared = 0; for (const k of a) if (b.has(k)) { shared++; break; }
      if (!shared) { need[who] = +d.toFixed(2); break; }
    }
    o.position.copy(keep[0]); o.rotation.y = keep[1]; c.root.position.copy(keep[2]); c.root.rotation.y = keep[3];
  }
  return { partner, rows, need, blow: +blow.toFixed(3), reach: N1.tradeReach, drillMin: N1.drillMin };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  for (const [name, hash, id] of [['night 5 tit-for-tat', '#n=5&m=1&s=0', 'trade'], ['night 2 tit-for-tat', '#n=2&m=1&s=0', 'trade'], ['night 5 drill', '#n=5&m=1&s=0', 'drill'], ['night 5 the fall', '#n=5&m=1&s=0', 'fall']]) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage();
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    try {
      const t0 = Date.now(), tl = [];
      // session 60: when a load is slow, where the time went (requests, responses, the page's own events; ms from the start)
      const mark = (what) => tl.push([Date.now() - t0, what]);
      pg.on('request', (q) => mark('ask ' + q.url().split('/').pop().slice(0, 40)));
      pg.on('requestfinished', (q) => mark('got ' + q.url().split('/').pop().slice(0, 40)));
      pg.on('requestfailed', (q) => mark('failed ' + q.url().split('/').pop().slice(0, 40)));
      pg.on('domcontentloaded', () => mark('domcontentloaded'));
      pg.on('load', () => mark('load'));
      pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') mark('console ' + m.text().slice(0, 80)); });
      await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`, { timeout: 180000 }); await pg.reload({ timeout: 180000 });
      console.log(`INFO ${name}: page loaded twice in ${Date.now() - t0} ms`);
      if (Date.now() - t0 > 15000) { const gaps = tl.map((e, i) => [i ? e[0] - tl[i - 1][0] : e[0], e[0], e[1], i ? tl[i - 1][1] : 'start']).filter((g) => g[0] > 2000); console.log(`INFO ${name}: slow load, ${tl.length} events, gaps over 2 s (gap ms, at ms, event, after) | ${JSON.stringify(gaps).slice(0, 900)}`); }
      await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
      const r = await pg.evaluate(RUN, id);
      if (!Object.keys(r.rows).length) report(false, `${name}: something sampled`, r);
      for (const [k, row] of Object.entries(r.rows)) report(row.hits === 0, `${name}, ${k}: the clown does not pass into him`, { ...row, reach: r.reach, drillMin: r.drillMin, apartNeeded: r.need, blowHandToHead: r.blow });
    } catch (x) { report(false, `${name}: run`, String(x).slice(0, 300)); }
    await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s55 acttouch ${pass} of ${all} pass`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
