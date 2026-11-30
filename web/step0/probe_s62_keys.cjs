// Session 62 (owner 30 Nov 21:33 "check mapping to keyboard"): every key of the bindings table is pressed on a real keyboard event in the scene
// that listens for it, and its action must happen. Night1.html, software GL, waits on game state.
// chart  the table against the owner's chart (references/controls-reference.jpg): W A S D move, E activate, Esc pause, Shift sprint (dash),
//        Space jump (the drop), mouse left the attack (slap), mouse right the other hand (pie), 1-5 hotkeys (the acts).
// title  Enter starts.  paint: a key paints, Enter goes on.  board: 1 opens the first act's note, Esc goes back, 2 opens the second, Enter performs.
// mw     W A S D and the four arrows move him (W against S, A against D, each arrow as its letter); J and the left mouse button slap; K and the
//        right mouse button throw a pie (the curtain opened first); Space drops; ShiftLeft and ShiftRight dash (once bought); Esc pauses and Esc resumes.
// Ends with RESULT s62 keys n of m pass.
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
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const open = async () => {
    const pg = await b.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready && !document.getElementById('start').disabled, null, { timeout: 300000 });
    return pg;
  };
  const W = { timeout: 180000 };
  // the table against the chart
  try {
    const pg = await open();
    const B = await pg.evaluate(() => { const b = window.__walkTest.CONFIG.binds, o = {}; for (const k in b) o[k] = { keys: b[k].keys, mouse: b[k].mouse }; return o; });
    const want = { up: 'KeyW', left: 'KeyA', down: 'KeyS', right: 'KeyD', interact: 'KeyE', pause: 'Escape', dash: 'ShiftLeft', fall: 'Space', act1: 'Digit1', act2: 'Digit2', act3: 'Digit3', act4: 'Digit4', act5: 'Digit5' };
    const off = Object.keys(want).filter((a) => !B[a] || B[a].keys.indexOf(want[a]) < 0);
    report(off.length === 0, 'chart: W A S D move, E activates, Esc pauses, Shift dashes, Space drops, 1-5 pick the acts', { off });
    report(B.slap.mouse.indexOf(0) >= 0 && B.pie.mouse.indexOf(2) >= 0, 'chart: the left mouse button slaps, the right one throws the pie', { slap: B.slap, pie: B.pie });
    console.log('INFO keys not on the chart for their action: ' + JSON.stringify({ slap: B.slap.keys, pie: B.pie.keys, interact: B.interact.keys, confirm: B.confirm.keys, sit: B.sit.keys, arrows: [B.up.keys[1], B.left.keys[1], B.down.keys[1], B.right.keys[1]] }));
    // title, paint, board by keys only
    await sleep(3400);
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__night.NS.scene !== 'title' && window.__night.NS.scene !== 'logo', null, W).then(() => report(true, 'title: Enter starts', {}), () => report(false, 'title: Enter starts', {}));
    await sleep(1500); await pg.keyboard.press('Space');
    const painted = await pg.waitForFunction(() => window.__night.NS.painted, null, W).then(() => true, () => false);
    report(painted, 'paint: Space paints his face', {});
    let board = false;
    for (let i = 0; i < 6 && !board; i++) { await pg.keyboard.press('Enter'); board = await pg.waitForFunction(() => window.__night.NS.scene === 'boardwall', null, { timeout: 20000 }).then(() => true, () => false); }
    report(board, 'paint and the Dazai card: Enter goes on to the act board', { scene: await pg.evaluate(() => window.__night.NS.scene) });
    const sc = () => pg.evaluate(() => ({ scene: window.__night.NS.scene, note: window.__night.NS.noteAct || '', acts: window.__night.NS.acts.map((a) => a.id) }));
    const until = (s) => pg.waitForFunction((x) => window.__night.NS.scene === x, s, { timeout: 60000 }).then(() => true, () => false);
    await pg.keyboard.press('Digit1'); const a1 = (await until('note')) && await sc();
    await pg.keyboard.press('Escape'); const back = await until('boardwall');
    // night 1's board holds one act (probe run 239: acts ["fall"]); 2 is pressed only when a second act is there
    let a2 = null; if (a1 && a1.acts.length > 1) { await pg.keyboard.press('Digit2'); a2 = (await until('note')) && await sc(); } else { await pg.keyboard.press('Digit1'); await until('note'); }
    report(a1 && a1.note === a1.acts[0] && (a1.acts.length < 2 || (a2 && a2.note === a2.acts[1])), 'board: 1 opens the first act (2 the second, when the board has one)', { a1, a2 });
    report(back, 'note: Esc goes back to the board', {});
    await pg.keyboard.press('Enter');
    const gone = await pg.waitForFunction(() => window.__night.NS.scene !== 'note', null, { timeout: 60000 }).then(() => true, () => false);
    report(gone, 'note: Enter performs the act (the walk starts)', await sc());
    await pg.close();
  } catch (e) { report(false, 'title to board: probe crashed', String(e && e.stack || e).slice(0, 300)); }
  // the Mirror World
  try {
    const pg = await open();
    // the curtain is opened first (probe run 239: with it still closed the two mouse clicks never reached the picture)
    await sleep(3400); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__night.NS.scene !== 'title' && window.__night.NS.scene !== 'logo', null, W); await sleep(2500);
    await pg.evaluate(() => {
      const N = window.__night, NS = N.NS;
      NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 2, goods: 1, misses: 0, actLaughs: 200, mask: 1 };
      NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = 200; NS.mwPaged = 2;
      if (NS.bought.indexOf('dash') < 0) NS.bought.push('dash');
      N.enterMW();
      const M = NS.mw; if (M.bag) M.bag.length = 0; M.brk = null; N.mwLeaveLeg(); M.leg = M.route.length - 1; N.mwEnterLeg(M); M.queue.length = 0;
      for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0; M.tollRate = 0;
    });
    const st = () => pg.evaluate(() => { const N = window.__night, M = N.NS.mw; return { x: M.x, z: M.z, t: M.t, laughs: M.laughs, pies: N.NS.pies, cd: M.cd, fall: !!M.fall, dash: !!M.dash, paused: !!N.NS.paused, over: M.over }; });
    const reset = () => pg.evaluate(() => { const N = window.__night, M = N.NS.mw; M.x = 0; M.z = 0; M.cd = 0; if (M.fall) { M.fall = null; N.gpStop(N.chars.clown); } M.dash = null; M.dashCd = 0; M.laughs = 200; N.NS.pies = 3; });
    const tick = (s) => pg.evaluate(() => window.__night.NS.mw.t).then((t0) => pg.waitForFunction((t) => window.__night.NS.mw.t >= t, t0 + s, W));
    const mv = {};
    for (const k of ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
      await reset(); await tick(0.1); const a = await st(); await pg.keyboard.down(k); await tick(0.5); await pg.keyboard.up(k); const z = await st();
      mv[k] = [+(z.x - a.x).toFixed(2), +(z.z - a.z).toFixed(2)];
    }
    const len = (v) => Math.hypot(v[0], v[1]), dot = (p, q) => p[0] * q[0] + p[1] * q[1];
    report(Object.values(mv).every((v) => len(v) > 0.2), 'mw: W A S D and the four arrows each move him', mv);
    report(dot(mv.KeyW, mv.KeyS) < 0 && dot(mv.KeyA, mv.KeyD) < 0 && Math.abs(dot(mv.KeyW, mv.KeyA)) < 0.3 * len(mv.KeyW) * len(mv.KeyA), 'mw: W against S, A against D, W across A', mv);
    report(dot(mv.KeyW, mv.ArrowUp) > 0 && dot(mv.KeyS, mv.ArrowDown) > 0 && dot(mv.KeyA, mv.ArrowLeft) > 0 && dot(mv.KeyD, mv.ArrowRight) > 0, 'mw: each arrow moves him as its letter does', mv);
    const act = async (name, press, ok) => { await reset(); await tick(0.1); const a = await st(); await press(); await tick(0.1); const z = await st(); report(ok(a, z), name, { before: { laughs: a.laughs, pies: a.pies }, after: { laughs: z.laughs, pies: z.pies, cd: +z.cd.toFixed(2), fall: z.fall, dash: z.dash } }); };
    await act('mw: J slaps (Laughs spent)', () => pg.keyboard.press('KeyJ'), (a, z) => z.laughs < a.laughs && z.pies === a.pies);
    await act('mw: the left mouse button slaps', () => pg.mouse.click(320, 150, { button: 'left' }), (a, z) => z.laughs < a.laughs && z.pies === a.pies);
    await act('mw: K throws a pie', () => pg.keyboard.press('KeyK'), (a, z) => z.pies === a.pies - 1);
    await act('mw: the right mouse button throws a pie', () => pg.mouse.click(320, 150, { button: 'right' }), (a, z) => z.pies === a.pies - 1);
    await act('mw: Space drops (the dodge)', () => pg.keyboard.press('Space'), (a, z) => z.fall && z.laughs < a.laughs);
    for (const k of ['ShiftLeft', 'ShiftRight']) await act(`mw: ${k} dashes while he walks`, async () => { await pg.keyboard.down('KeyW'); await tick(0.1); await pg.keyboard.press(k); await pg.keyboard.up('KeyW'); }, (a, z) => z.laughs < a.laughs);
    await reset(); await pg.keyboard.press('Escape'); await sleep(400); const p1 = await st(); await pg.keyboard.press('Escape'); await sleep(400); const p2 = await st();
    report(p1.paused && !p2.paused, 'mw: Esc pauses, Esc resumes', { paused: [p1.paused, p2.paused] });
    report(!(await st()).over, 'mw: the night is still going after all the presses', {});
    await pg.close();
  } catch (e) { report(false, 'Mirror World keys: probe crashed', String(e && e.stack || e).slice(0, 300)); }
  report(errs.length === 0, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s62 keys ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
