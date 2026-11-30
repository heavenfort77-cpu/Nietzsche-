// Session 50 batch 2 probe (owner 28 Nov 21:32 item 5: "the timing game for fall is perfect. other act use the same timing game but the act must be
// different: replace the fall, word and action for respective act"). Runs on CI (tools/probe_ci.sh), software GL, desktop, game time only
// (stepFrame at 1/60 s; the page's audio is taken away so the roll runs on game time). 640x360 keeps software GL fast; he is 62 CSS px tall at any size.
// Each act (the fall as the control, the sweep, the scale, the drill, tit-for-tat) is started in the ring on night 5 (every act exists), he is put in
// each light and presses on the first lit frame, three times:
//   the gold button and the goal, count and keyboard hint carry the act's own word (the fall keeps Fall), and the lit button its own "now";
//   the press starts the act's own move (the fall keeps the trip), he lands with his hips near the floor at the crash (fallLand after the press),
//   the drill turns him about (half a turn) and tit-for-tat a quarter; every lit press grades perfect or good with the act's own words;
//   the act ends after three and its result is the fall's (three grades).
// Prints a sheet of the five moves (rows; columns: the press, mid-move, the landing) cut round him from the canvas, as base64 between BEGIN FILE and END FILE.
// MUT=off serves N1.actMoveOn false (every act's word and move steps must FAIL). Ends with RESULT s50 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT === 'off' && path.basename(f) === PAGE) { const t = fs.readFileSync(f, 'utf8'), a = '  actMoveOn: true,'; if (t.split(a).length !== 2) throw new Error('switch not found once'); r.end(t.replace(a, '  actMoveOn: false,')); return; }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const WANT = { fall: { clip: 'trip', btn: 'Fall', turn: 0 }, sweep: { clip: 'slip', btn: 'Slip', turn: 0 }, scale: { clip: 'flat', btn: 'Weigh in', turn: 0 }, drill: { clip: 'turn', btn: 'About turn', turn: 0.5 }, trade: { clip: 'swipe', btn: 'Hit back', turn: 0.25 } };
// the whole act in one evaluate: walk-on, three lights, a press on the first lit frame of each roll; three pictures of the first move
const PLAY = (id) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, S = N.S, c = N.chars.clown, btn = document.getElementById('fallBtn');
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  // no audio: the roll then runs on game time (stepFrame), never on the audio clock, which keeps real time while this loop steps the game
  window.AudioContext = undefined; window.webkitAudioContext = undefined; if (NS.audio) { try { NS.audio.close(); } catch (e) { /* closed */ } NS.audio = null; }
  NS.touch = false; N.startAct(id);
  const out = { id, presses: [], btnIdle: '', goal: '', hint: '', pics: [] };
  const gl = document.getElementById('gl'), sheet = document.createElement('canvas'), W = 220, H = 220;
  sheet.width = 3 * W; sheet.height = H;
  const sx = sheet.getContext('2d');
  sx.fillStyle = '#000'; sx.fillRect(0, 0, sheet.width, H);
  const hips = () => { const v = new (c.root.position.constructor)(); c.pb.hips.getWorldPosition(v); return v; };
  const pic = (col) => {
    N.stepFrame(1 / 60);
    const v = hips().project(N.actCam);
    const px = (v.x + 1) / 2 * gl.width, py = (1 - v.y) / 2 * gl.height, z = 2.2;
    sx.drawImage(gl, px - W / z / 2, py - H / z / 2 - 10, W / z, H / z, col * W, 0, W, H);
  };
  let t = 0, fallsSeen = 0, lastStage = '';
  for (let i = 0; i < 60 * 60 && !(NS.A && NS.A.F && NS.A.F.stage === 'done'); i++) {
    const A = NS.A, F = A && A.F;
    if (F && A.phase === 'fall') {
      if (!out.goal) { out.btnIdle = btn.textContent; out.goal = document.getElementById('fallGoal') ? document.getElementById('fallGoal').textContent : ''; out.hint = document.getElementById('hint').textContent; }
      if (!F.on && F.up <= 0 && F.stage !== 'result') { A.x = F.px; A.z = F.pz; }
      if (F.stage === 'roll' && !F.on && btn.classList.contains('lit')) {
        const lit = btn.textContent, yaw0 = A.yaw, side = F.dir;
        N.fallPress(0);
        const p = { lit, clip: c.gp.kind, dir: side, x0: +A.x.toFixed(3) };
        const first = out.presses.length === 0;
        if (first) pic(0);
        let tt = 0, hipY = 9, yawLand = 0;
        for (let k = 0; k < 120 && !F.landed; k++) { N.stepFrame(1 / 60); tt += 1 / 60; if (first && Math.abs(tt - 0.42) < 0.009) pic(1); }
        hipY = +hips().y.toFixed(3); yawLand = A.yaw;
        if (first) pic(2);
        p.landAt = +tt.toFixed(3); p.hipY = hipY; p.yawEnd = +yawLand.toFixed(3); p.yawTurn = +(((yawLand - side * Math.PI / 2) / (2 * Math.PI)) % 1 + 1) % 1; p.dx = +(A.x - p.x0).toFixed(3);
        for (let k = 0; k < 60 && F.grades.length < out.presses.length + 1; k++) N.stepFrame(1 / 60);
        // a Perfect holds the child's line for a beat (fallSeenBeat), then shows its own words
        for (let k = 0; k < 120 && F.hush > 0; k++) N.stepFrame(1 / 60);
        p.grade = F.grades[F.grades.length - 1]; p.cap = F.cap; p.count = F.count;
        out.presses.push(p);
        continue;
      }
    }
    N.stepFrame(1 / 60); t += 1 / 60;
  }
  out.done = !!(NS.A && NS.A.F && NS.A.F.stage === 'done'); out.info = NS.actInfo ? { game: NS.actInfo.game, beats: NS.actInfo.beatCount } : null;
  out.sheet = sheet.toDataURL('image/jpeg', 0.85).split(',')[1];
  out.text = N.ACT_TEXT[id] || N1.fallText;
  out.text = { btn: out.text.btn, btnNow: out.text.btnNow, goal: out.text.goal, perfect: out.text.perfect, good: out.text.good, count: out.text.count };
  return out;
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const sheets = [];
  for (const id of ['fall', 'sweep', 'scale', 'drill', 'trade']) {
    const ctx = await b.newContext({ viewport: { width: 640, height: 360 } });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}#n=5&m=1&s=0`); await pg.reload();
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
    await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
    const r = await pg.evaluate(PLAY, id);
    const w = WANT[id], ps = r.presses, P0 = ps[0] || {};
    const word = (s) => typeof s === 'string' && s.indexOf(w.btn) >= 0;
    report(r.btnIdle === w.btn && word(P0.lit) && P0.lit !== w.btn, `${id}: the gold button says ${w.btn}, and its own "now" when lit`, { idle: r.btnIdle, lit: P0.lit });
    report(word(r.hint) && ps.length && /\d of \d/.test(P0.count) && P0.count === r.text.count.replace('{f}', 1).replace('{t}', 3) && r.goal.indexOf(r.text.goal) >= 0, `${id}: the goal, the count and the keyboard hint are the act's own`, { goal: r.goal, count: P0.count, hint: r.hint });
    report(ps.length === 3 && ps.every((p) => p.clip === w.clip), `${id}: every press starts the act's own move (${w.clip})`, ps.map((p) => p.clip));
    report(ps.length === 3 && ps.every((p) => Math.abs(p.landAt - 0.74) < 0.03 && p.hipY < 0.45), `${id}: he lands at the crash time after the press (0.74 s) with his hips near the floor`, ps.map((p) => [p.landAt, p.hipY]));
    report(ps.length === 3 && ps.every((p) => [w.turn, 1 - w.turn].some((x) => Math.min(Math.abs(p.yawTurn - x), 1 - Math.abs(p.yawTurn - x)) < 0.05) && (w.turn !== 0.25 || Math.abs(Math.sin(p.yawEnd)) < 0.1 && Math.cos(p.yawEnd) > 0.9)), `${id}: he turns ${w.turn} of a turn in the move${w.turn === 0.25 ? ', ending facing the house' : ''}`, ps.map((p) => +p.yawTurn.toFixed(3)));
    report(ps.length === 3 && ps.every((p) => (p.grade === 'perfect' && p.cap === r.text.perfect) || (p.grade === 'good' && p.cap === r.text.good)), `${id}: every lit press grades perfect or good, in the act's words`, ps.map((p) => [p.grade, p.cap]));
    report(r.done && r.info && r.info.game === 'fall' && r.info.beats === 3, `${id}: three, then the act ends with the fall's result`, r.info);
    report(!errs.length, `${id}: no page errors`, errs.slice(0, 3));
    sheets.push([id, r.sheet]);
    await ctx.close();
  }
  for (const [id, b64] of sheets) { console.log(`BEGIN FILE s50-move-${id}.jpg ${b64.length}`); console.log(b64.replace(/(.{1000})/g, '$1\n')); console.log('END FILE'); }
  console.log(`RESULT s50 b2 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
