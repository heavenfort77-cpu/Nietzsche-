// Session 54 batch 1 probe (owner 29 Nov 12:40 item 5: tit-for-tat "there nothing to show for it"). CI, software GL, game time.
// Tit-for-tat (trade) on night 5 (early-call night; desk and phone portrait) and night 2 (no early call; desk): the whiteface comes into the ring;
// with the clown outside the light he walks over (walk clip) and stands tradeReach beside him, facing him; on night 5 the early "Now!" call shows
// over the whiteface where he stands; on Hit back the whiteface's slap runs and his right hand comes nearest the clown's head at fallStagger (within
// 0.1 s) and within 0.35 m; the clown is knocked away from him; the whiteface is back on idle after the blow; after the act and Walk back he stands
// where he stood before it. Prints the blow at play size (desk 1280x720) between BEGIN FILE and END FILE. MUT=off serves tradeWhite false (the
// partner steps must FAIL). Ends with RESULT s54 trade n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  // session 55: REACH=<m> / KEEP=<m> serve tradeReach / tradeKeep changed (to measure a value before it goes into the game)
  for (const [k, v] of [['tradeReach', process.env.REACH], ['tradeKeep', process.env.KEEP]]) if (v && path.basename(f) === PAGE) { const re = new RegExp('\\b' + k + ': [0-9.]+'), s = body.toString(); if (!re.test(s)) throw new Error(k + ' anchor'); body = s.replace(re, k + ': ' + v); }
  if (MUT === 'off' && path.basename(f) === PAGE) { const a = '  tradeWhite: true,'; const t = body.toString(); if (t.indexOf(a) < 0) throw new Error('MUT anchor'); body = t.replace(a, '  tradeWhite: false,'); }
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
// follow, the early call, the blow
const PLAY = (grab) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, wf = N.chars.whiteface, c = N.chars.clown, A = NS.A, F = A.F, btn = document.getElementById('fallBtn');
  const out = {};
  const ang = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // outside the light, on the far side of the pool from the whiteface
  for (let i = 0; i < 120 && F.stage === 'settle'; i++) N.stepFrame(1 / 60);
  const side = wf.root.position.x >= F.px ? 1 : -1;
  A.x = Math.max(-3.6, Math.min(3.6, F.px - side * (F.N.pool + 1.0))); A.z = F.pz;
  let walked = 0;
  for (let i = 0; i < 180; i++) { N.stepFrame(1 / 60); if (wf.walk.isRunning() && wf.walk.getEffectiveWeight() > 0.5) walked++; }
  const p = wf.root.position;
  out.follow = { stage: F.stage, clown: [+A.x.toFixed(2), +A.z.toFixed(2)], wf: [+p.x.toFixed(2), +p.z.toFixed(2)], gap: +Math.abs(p.x - A.x).toFixed(3), dz: +Math.abs(p.z - A.z).toFixed(3),
    face: +ang(wf.root.rotation.y, Math.atan2(A.x - p.x, A.z - p.z)).toFixed(3), walkedFrames: walked, reach: N1.tradeKeep };
  // into the light at his walk speed (as a player walks in), then the call (night 5) and the lit button
  let call = null;
  for (let i = 0; i < 600 && !(F.stage === 'roll' && !F.on && btn.classList.contains('lit')); i++) {
    const s = N1.fallWalk / 60, dx = F.px - A.x; A.x += Math.abs(dx) <= s ? dx : Math.sign(dx) * s; A.z = F.pz;
    N.stepFrame(1 / 60);
    const ce = document.getElementById('fallCall');
    if (!call && ce && ce.textContent && !ce.classList.contains('hidden')) {
      const v = wf.root.position.clone(); v.y = 2.3; v.project(N.actCam);
      call = { x: +ce.style.getPropertyValue('--x'), want: Math.round((v.x + 1) / 2 * N.S.w), text: ce.textContent };
    }
  }
  out.call = call;
  out.lit = btn.classList.contains('lit');
  // the press and the blow
  const x0 = A.x, wx = wf.root.position.x, hand = wf.root.getObjectByName('hand_R'), head = c.root.getObjectByName('head'), h = hand.position.clone(), q = head.position.clone();
  N.fallPress(0);
  let geo = null, best = 1e9, bestT = -1, slapSeen = false, pic = null;
  for (let i = 0; i < 80; i++) {
    N.stepFrame(1 / 60);
    wf.root.updateMatrixWorld(true); c.root.updateMatrixWorld(true);
    hand.getWorldPosition(h); head.getWorldPosition(q);
    const d = h.distanceTo(q);
    if (d < best) { best = d; bestT = F.t; geo = { handY: +h.y.toFixed(2), headY: +q.y.toFixed(2), dx: +(q.x - h.x).toFixed(2), dz: +(q.z - h.z).toFixed(2), roots: +Math.hypot(wf.root.position.x - c.root.position.x, wf.root.position.z - c.root.position.z).toFixed(2) }; }
    const T = N.actObj.tr; if (T && T.slapOn && T.slap.time > 0.3) slapSeen = true;
    if (grab && !pic && F.t >= N1.fallStagger) pic = document.getElementById('gl').toDataURL('image/jpeg', 0.85);
  }
  out.blow = { minDist: +best.toFixed(3), atT: +bestT.toFixed(3), want: N1.fallStagger, slapSeen, dir: F.dir, wfSide: Math.sign(wx - x0), moved: +(A.x - x0).toFixed(3), geo };
  for (let i = 0; i < 120; i++) N.stepFrame(1 / 60);
  const T = N.actObj.tr;
  out.after = { idle: !!T && T.cur === wf.idle, hit: T ? T.hit : null };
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
    ['night 5 tit-for-tat, desk', { viewport: { width: 1280, height: 720 } }, '#n=5&m=1&s=0', true, true],
    ['night 5 tit-for-tat, phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, '#n=5&m=1&s=0', true, false],
    ['night 2 tit-for-tat, desk', { viewport: { width: 1280, height: 720 } }, '#n=2&m=1&s=0', false, false],
  ];
  for (const [name, vp, hash, fake, grab] of runs) {
    const { ctx, pg, errs: e } = await open(b, vp, hash);
    try {
      const r = await pg.evaluate(ENTER, 'trade');
      report(r.phase === 'fall' && r.wfIn, `${name}: the whiteface is in the ring`, r);
      const o = await pg.evaluate(PLAY, grab);
      const f = o.follow;
      report(f.walkedFrames > 5 && Math.abs(f.gap - f.reach) < 0.15 && f.dz < 0.15 && f.face < 0.2, `${name}: he walks over and stands tradeKeep beside him, facing him`, f);
      if (fake) report(!!o.call && Math.abs(o.call.x - o.call.want) <= 3, `${name}: the early call shows over the whiteface where he stands`, o.call);
      report(o.lit, `${name}: the gold button lit for the press`, { lit: o.lit });
      const w = o.blow;
      report(w.slapSeen && Math.abs(w.atT - w.want) <= 0.1 && w.minDist <= 0.35, `${name}: on Hit back his slap lands on the clown's head at fallStagger`, w);
      report(w.dir === w.wfSide && Math.sign(w.moved) === -w.wfSide && Math.abs(w.moved) > 0.1, `${name}: the clown is knocked away from him`, w);
      report(o.after.idle && o.after.hit < 0, `${name}: back on idle after the blow`, o.after);
      if (o.pic) { console.log(`BEGIN FILE s54-trade-blow-${vp.viewport.width}.jpg`); console.log(o.pic); console.log('END FILE'); }
      if (name.indexOf('phone') < 0) {
        const l = await pg.evaluate(LEAVE);
        report(l.walkBack && l.wfBack && !l.slapRunning, `${name}: after Walk back he stands where he stood before the act, no slap running`, l);
      }
    } catch (x) { report(false, `${name}: run`, String(x).slice(0, 300)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s54 trade ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
