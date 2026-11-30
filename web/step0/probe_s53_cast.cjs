// Session 53 batch 3 probe (owner 29 Nov 12:40 item 5: "use /cocolito to fill the blank place holder with correct art character"). CI, software GL, game time.
// Night 5 (a night with the whiteface's early call), the act the scale (session 54: tit-for-tat brings him into the play area, probe_s54_trade.cjs), then the fall: in the ring the band leader's black box is hidden and the
// approved stagehand stands at the leader's place facing the play area with the gold stick by his hand; the crimson box and silver cone are hidden and the
// approved whiteface stands at its place facing the play area, its idle running; after the act and Walk back both stand where they stood in the corridor
// and wings. Night 1 (no early call): the stagehand leads, no whiteface in the ring. Prints the ring at play size (desk 1280x720 and phone portrait
// 390x844) between BEGIN FILE and END FILE. MUT=off serves actCast false (the cast steps must FAIL). Ends with RESULT s53 cast n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  let body = fs.readFileSync(f);
  if (MUT === 'off' && path.basename(f) === PAGE) { const a = '  actCast: true,'; const t = body.toString(); if (t.indexOf(a) < 0) throw new Error('MUT anchor'); body = t.replace(a, '  actCast: false,'); }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(body);
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
// into the act: game time only, no audio (the roll on game time)
const ENTER = (id) => {
  const N = window.__night, NS = N.NS, S = N.S;
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  const sh = N.cast.stagehand, wf = N.chars.whiteface;
  window.__s53 = { sh0: [sh.position.x, sh.position.z, sh.rotation.y], wf0: wf ? [wf.root.position.x, wf.root.position.z, wf.root.rotation.y] : null };
  NS.touch = false; N.startAct(id);
  for (let i = 0; i < 90; i++) N.stepFrame(1 / 60);
  const L = N.N1.fallLeader, W = N.N1.fallWhite, act = N.scenes.act, toward = (o, P) => { const y = Math.atan2(-P[0], -P[1]); return Math.abs(Math.atan2(Math.sin(o.rotation.y - y), Math.cos(o.rotation.y - y))) < 0.05; };
  const t0 = wf && wf.idle ? wf.idle.time : 0;
  for (let i = 0; i < 30; i++) N.stepFrame(1 / 60);
  return {
    phase: NS.A && NS.A.phase,
    shIn: sh.parent === act, shAt: [+sh.position.x.toFixed(2), +sh.position.z.toFixed(2)], shFace: toward(sh, L), shWant: L,
    wfIn: !!wf && wf.root.parent === act, wfAt: wf ? [+wf.root.position.x.toFixed(2), +wf.root.position.z.toFixed(2)] : null, wfFace: !!wf && toward(wf.root, W), wfWant: W,
    wfIdle: wf && wf.idle ? +(wf.idle.time - t0).toFixed(3) : null
  };
};
// the boxes: read from the act scene (meshes at the leader's and whiteface's places with box geometry)
const BOXES = () => {
  const N = window.__night, L = N.N1.fallLeader, W = N.N1.fallWhite, out = { leader: false, white: false };
  N.scenes.act.traverse((o) => { if (!o.isMesh || !o.visible || !o.geometry || o.matrixAutoUpdate) return; const near = (P) => Math.abs(o.position.x - P[0]) < 0.01 && Math.abs(o.position.z - P[1]) < 0.01 && o.position.y === 0; if (near(L)) out.leader = true; if (near(W)) out.white = true; });
  return out;
};
const PIC = () => { const N = window.__night; N.stepFrame(1 / 60); return document.getElementById('gl').toDataURL('image/jpeg', 0.85); };
// play the act out (press on each lit roll), then Walk back
const LEAVE = () => {
  const N = window.__night, NS = N.NS, btn = document.getElementById('fallBtn');
  for (let i = 0; i < 60 * 90 && !document.getElementById('walkBack'); i++) {
    const A = NS.A, F = A && A.F;
    if (F && A.phase === 'fall') { if (!F.on && F.up <= 0 && F.stage !== 'result') { A.x = F.px; A.z = F.pz; } if (F.stage === 'roll' && !F.on && btn && btn.classList.contains('lit')) N.fallPress(0); }
    N.stepFrame(1 / 60);
  }
  const wb = document.getElementById('walkBack'); if (!wb) return { walkBack: false };
  wb.click();
  const sh = N.cast.stagehand, wf = N.chars.whiteface, s0 = window.__s53, walk = N.scenes.walk;
  const back = (o, p) => !!p && o.parent === walk && Math.abs(o.position.x - p[0]) < 1e-6 && Math.abs(o.position.z - p[1]) < 1e-6 && Math.abs(o.rotation.y - p[2]) < 1e-6;
  return { walkBack: true, shBack: back(sh, s0.sh0), wfBack: wf ? back(wf.root, s0.wf0) : null };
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
    ['night 5 the scale, desk', { viewport: { width: 1280, height: 720 } }, '#n=5&m=1&s=0', 'scale', true],
    ['night 5 the scale, phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, '#n=5&m=1&s=0', 'scale', true],
    ['night 1 fall, desk', { viewport: { width: 1280, height: 720 } }, '', 'fall', false],
  ];
  for (const [name, vp, hash, id, white] of runs) {
    const { ctx, pg, errs: e } = await open(b, vp, hash);
    try {
      const r = await pg.evaluate(ENTER, id);
      const bx = await pg.evaluate(BOXES);
      report(r.shIn && r.shFace && Math.abs(r.shAt[0] - r.shWant[0]) < 0.01 && !bx.leader, `${name}: the stagehand stands at the band leader's place facing the play area; the black box is gone`, { r, bx });
      if (white) report(r.wfIn && r.wfFace && Math.abs(r.wfAt[0] - r.wfWant[0]) < 0.01 && r.wfIdle > 0.2 && !bx.white, `${name}: the whiteface stands at its place facing the play area, idle running; the crimson box and cone are gone`, { r, bx });
      else report(!r.wfIn && !bx.white, `${name}: no whiteface in the ring on a night with no early call`, { r, bx });
      if (name.indexOf('fall') < 0) { const u = await pg.evaluate(PIC); console.log(`BEGIN FILE s53-ring-cast-${vp.viewport.width}.jpg`); console.log(u); console.log('END FILE'); }
      if (name.indexOf('phone') < 0) {
        const l = await pg.evaluate(LEAVE);
        report(l.walkBack && l.shBack && (white ? l.wfBack : true), `${name}: after Walk back each stands where it stood before the act`, l);
      }
    } catch (x) { report(false, `${name}: run`, String(x).slice(0, 300)); }
    errs.push(...e); await ctx.close();
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 3));
  console.log(`RESULT s53 cast ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close();
  process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
