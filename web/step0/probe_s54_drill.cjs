// Session 54 batch 2 probe (owner 29 Nov 12:40 item 5, the drill: "The whiteface barks the drill"). CI, software GL, game time.
// The drill on night 5 (early-call night; desk and phone portrait) and night 2 (desk): the whiteface comes into the ring; when a light settles he walks
// (walk clip) to drillGap upstage of its edge and faces the clown; "Fall in!" shows over him while the light settles and waits; "Eyes front!" while the
// drum rolls; on night 5 the early call is the drill's word "About turn!", over him; when the clown walks at him (farther than the gap between them) he steps back, never nearer than drillMin;
// on the press he does not slap; after Walk back he stands where he stood, walk speed put back. Prints the drill at play size (desk 1280x720) between
// BEGIN FILE and END FILE. MUT=off serves drillWhite false (the partner steps must FAIL). Ends with RESULT s54 drill n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  if (MUT === 'off' && path.basename(f) === PAGE) { const a = '  drillWhite: true,'; const t = body.toString(); if (t.indexOf(a) < 0) throw new Error('MUT anchor'); body = t.replace(a, '  drillWhite: false,'); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// into the act on game time, no audio; wait for the fall phase
const ENTER = (id) => {
  const N = window.__night, NS = N.NS, S = N.S;
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  const wf = N.chars.whiteface;
  window.__s54 = { wf0: [wf.root.position.x, wf.root.position.z, wf.root.rotation.y] };
  NS.touch = false; N.startAct(id);
  for (let i = 0; i < 600 && !(NS.A && NS.A.phase === 'fall'); i++) N.stepFrame(1 / 60);
  return { phase: NS.A && NS.A.phase, wfIn: wf.root.parent === N.scenes.act };
};
// his place, the barks, the call, the stand-off, the press
const PLAY = (grab) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, wf = N.chars.whiteface, A = NS.A, F = A.F, btn = document.getElementById('fallBtn'), ce = document.getElementById('fallCall');
  const out = {}, p = wf.root.position;
  const ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const over = () => { const v = p.clone(); v.y = 2.3; v.project(N.actCam); return { text: ce.classList.contains('hidden') ? '' : ce.textContent, x: +ce.style.getPropertyValue('--x'), want: Math.round((v.x + 1) / 2 * N.S.w) }; };
  // the clown well clear of the light (downstage), the whiteface walks to his place
  A.x = Math.max(-3.6, Math.min(3.6, F.px + 2.4 * (F.px > 0 ? -1 : 1))); A.z = Math.min(2.3, F.pz + 1.6);
  let walked = 0, settleBark = null;
  for (let i = 0; i < 240; i++) { N.stepFrame(1 / 60); if (wf.walk.isRunning() && wf.walk.getEffectiveWeight() > 0.5) walked++; if (!settleBark && (F.stage === 'settle' || F.stage === 'wait')) { const o = over(); if (o.text) settleBark = o; } }
  const wantZ = Math.max(-N1.fallArea[1] - 0.4, F.pz - F.N.pool - N1.drillGap);
  out.place = { stage: F.stage, pool: [+F.px.toFixed(2), +F.pz.toFixed(2), F.N.pool], wf: [+p.x.toFixed(2), +p.z.toFixed(2)], want: [+F.px.toFixed(2), +wantZ.toFixed(2)],
    face: +ang(wf.root.rotation.y, Math.atan2(A.x - p.x, A.z - p.z)).toFixed(3), walkedFrames: walked };
  out.settleBark = settleBark || over();
  // he walks at the whiteface: the whiteface steps back
  const sx = A.x, sz = A.z;
  let near = 1e9, trip = 0;
  const d0 = Math.hypot(p.x - A.x, p.z - A.z);
  // the clown stays in his area, as the game's walk keeps him (fallInArea, margin 0.3)
  const inArea = (x, z) => { const rx = N1.fallArea[0] - 0.3, rz = N1.fallArea[1] - 0.3, dx = x - N1.actSpotAt[0], dz = z - N1.actSpotAt[1]; return dx * dx / (rx * rx) + dz * dz / (rz * rz) <= 1; };
  for (let i = 0; i < 300; i++) { const dx = p.x - A.x, dz = p.z - A.z, d = Math.hypot(dx, dz), s = N1.fallWalk / 60; if (d > 0.05) { const nx = A.x + dx / d * Math.min(s, d), nz = A.z + dz / d * Math.min(s, d); if (inArea(nx, nz)) { A.x = nx; A.z = nz; trip += Math.min(s, d); } } N.stepFrame(1 / 60); if (i > 30) near = Math.min(near, Math.hypot(p.x - A.x, p.z - A.z)); }
  out.standOff = { nearest: +near.toFixed(3), min: N1.drillMin, closed: +(d0 - near).toFixed(2), start: +d0.toFixed(2), walked: +trip.toFixed(2) };
  A.x = sx; A.z = sz;
  for (let i = 0; i < 90; i++) N.stepFrame(1 / 60);
  // into the light at his walk speed; the roll bark, the call (night 5), the lit button
  let rollBark = null, call = null, pic = null;
  for (let i = 0; i < 900 && !(F.stage === 'roll' && !F.on && btn.classList.contains('lit')); i++) {
    const s = N1.fallWalk / 60, dx = F.px - A.x, dz = F.pz - A.z, d = Math.hypot(dx, dz); if (d > 1e-3) { A.x += dx / d * Math.min(s, d); A.z += dz / d * Math.min(s, d); }
    N.stepFrame(1 / 60);
    if (F.stage === 'roll') { const o = over(); if (!rollBark && o.text && !F.fakeShown) rollBark = o; if (!call && F.fakeShown && o.text) call = o; }
    if (grab && !pic && rollBark) pic = document.getElementById('gl').toDataURL('image/jpeg', 0.85);
  }
  out.rollBark = rollBark; out.call = call; out.lit = btn.classList.contains('lit');
  N.fallPress(0);
  let slap = false;
  for (let i = 0; i < 80; i++) { N.stepFrame(1 / 60); const T = N.actObj.tr; if (T && (T.slapOn || T.slap.isRunning())) slap = true; }
  out.press = { slap, mode: N.actObj.tr ? N.actObj.tr.mode : null };
  out.pic = pic;
  return out;
};
const LEAVE = () => {
  const N = window.__night, NS = N.NS, btn = document.getElementById('fallBtn');
  for (let i = 0; i < 60 * 90 && !document.getElementById('walkBack'); i++) {
    const A = NS.A, F = A && A.F;
    if (F && A.phase === 'fall') { if (!F.on && F.up <= 0 && F.stage !== 'result') { A.x = F.px; A.z = F.pz; } if (F.stage === 'roll' && !F.on && btn && btn.classList.contains('lit')) N.fallPress(0); }
    N.stepFrame(1 / 60);
  }
  const wb = document.getElementById('walkBack'); if (!wb) return { walkBack: false };
  wb.click();
  const wf = N.chars.whiteface, s0 = window.__s54.wf0, o = wf.root;
  return { walkBack: true, wfBack: o.parent === N.scenes.walk && Math.abs(o.position.x - s0[0]) < 1e-6 && Math.abs(o.position.z - s0[1]) < 1e-6 && Math.abs(o.rotation.y - s0[2]) < 1e-6,
    walkScale: wf.walk.timeScale, slapRunning: !!N.actObj.tr && N.actObj.tr.slap.isRunning() };
};
async function open(b, vp, hash) {
  const ctx = await b.newContext(vp);
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 }).catch(() => {});
  return { ctx, pg, errs };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const runs = [
    ['night 5 drill, desk', { viewport: { width: 1280, height: 720 } }, '#n=5&m=1&s=0', true, true],
    ['night 5 drill, phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, '#n=5&m=1&s=0', true, false],
    ['night 2 drill, desk', { viewport: { width: 1280, height: 720 } }, '#n=2&m=1&s=0', false, false],
  ];
  for (const [name, vp, hash, fake, grab] of runs) {
    const { ctx, pg, errs: e } = await open(b, vp, hash);
    try {
      const r = await pg.evaluate(ENTER, 'drill');
      report(r.phase === 'fall' && r.wfIn, `${name}: the whiteface is in the ring`, r);
      const o = await pg.evaluate(PLAY, grab);
      const q = o.place;
      report(q.walkedFrames > 5 && Math.abs(q.wf[0] - q.want[0]) < 0.15 && Math.abs(q.wf[1] - q.want[1]) < 0.15 && q.face < 0.2, `${name}: he walks to drillGap upstage of the light and faces the clown`, q);
      report(o.settleBark.text === 'Fall in!' && Math.abs(o.settleBark.x - o.settleBark.want) <= 3, `${name}: "Fall in!" over him while the light settles and waits`, o.settleBark);
      report(o.standOff.nearest <= o.standOff.min + 0.3 && o.standOff.nearest >= o.standOff.min - 0.1, `${name}: walked at, he steps back (never nearer than drillMin)`, o.standOff);
      report(!!o.rollBark && o.rollBark.text === 'Eyes front!' && Math.abs(o.rollBark.x - o.rollBark.want) <= 3, `${name}: "Eyes front!" over him while the drum rolls`, o.rollBark);
      if (fake) report(!!o.call && o.call.text === 'About turn!' && Math.abs(o.call.x - o.call.want) <= 3, `${name}: the early call is "About turn!", over him`, o.call);
      report(o.lit && !o.press.slap && o.press.mode === 'drill', `${name}: the press: no slap from him`, { lit: o.lit, press: o.press });
      if (o.pic) { console.log(`BEGIN FILE s54-drill-${vp.viewport.width}.jpg`); console.log(o.pic); console.log('END FILE'); }
      if (name.indexOf('phone') < 0) {
        const l = await pg.evaluate(LEAVE);
        report(l.walkBack && l.wfBack && !l.slapRunning, `${name}: after Walk back he stands where he stood before the act`, l);
      }
    } catch (x) { report(false, `${name}: run`, String(x).slice(0, 300)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s54 drill ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
