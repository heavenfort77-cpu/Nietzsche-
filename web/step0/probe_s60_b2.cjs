// Session 60 batch 2 probe (owner's panel 30 Nov, design/PANEL-s60-cost-dash-ending-figures-losscard-30nov.md; owner 30 Nov 10:18 on the true ending).
// Runs on CI (tools/probe_ci.sh), software GL, logic and layout only; the game is stepped on game time with drawing off.
// D  the dash he bought costs N1.dash.cost (1) Laugh a use, shows as spent, and does nothing when he has less than that;
// L  the lost last night's card: the first fall has no "Again."; from the second fall "Again." stands on its own line right under the count;
// T  the true ending: the five step in Nietzsche, Camus, Kierkegaard, Zhuangzi, Dazai (Dazai last), each with his own word; the camera is
//    6.0 m back at 2.1 m; on the desk screen all five are in the frame; the words ("I quit.", "Thank you.") sit just under the picture on a
//    tall phone screen and no lower than their usual place on a wide one.
// MUT=freedash, noagain, dazaifirst, cam74, capfoot put each thing back as it was (each must fail its own line).
// Ends with RESULT s60 b2 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html';
const SAY_NEW = "    ['Friedrich Nietzsche', 'Glückwunsch!', -26, 'stache'],\n    ['Albert Camus', 'Félicitations !', -56, 'coat'],\n    ['Søren Kierkegaard', 'Tillykke!', 62, 'hat'],\n    ['Zhuangzi', '恭喜', -84, 'robe'],\n    ['Dazai Osamu', 'おめでとう', 26, 'kimono'],\n";
const SAY_OLD = "    ['Dazai Osamu', 'おめでとう', 26, 'kimono'],\n    ['Friedrich Nietzsche', 'Glückwunsch!', -26, 'stache'],\n    ['Albert Camus', 'Félicitations !', -56, 'coat'],\n    ['Søren Kierkegaard', 'Tillykke!', 62, 'hat'],\n    ['Zhuangzi', '恭喜', -84, 'robe'],\n";
const MUTS = {
  freedash: [['dash: { dist: 3.2, secs: 0.22, cd: 1.6, cost: 1 },', 'dash: { dist: 3.2, secs: 0.22, cd: 1.6, cost: 0 },']],
  noagain: [["loopAgain: 'Again.', loopAgainFrom: 2,", "loopAgain: 'Again.', loopAgainFrom: 99,"]],
  dazaifirst: [[SAY_NEW, SAY_OLD], ["trueGlb: ['nietzsche', 'camus', 'kierkegaard', 'zhuangzi', 'dazai'],", "trueGlb: ['dazai', 'nietzsche', 'camus', 'kierkegaard', 'zhuangzi'],"]],
  cam74: [['trueCam: [0, 2.1, 6.0],', 'trueCam: [0, 2.1, 7.4],']],
  capfoot: [['  #prompt.underPic { top: calc(var(--capY) * 1px); bottom: auto; }', '']],
};
const MUT = process.env.MUT || '';
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  if (MUT && u === '/' + PAGE) {
    let s = fs.readFileSync(f, 'utf8');
    for (const [a, b] of MUTS[MUT]) { if (s.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a.slice(0, 60)); process.exit(1); } s = s.replace(a, b); }
    r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(s); return;
  }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info).slice(0, 600)}`); };
async function open(b, hash, vp, touch) {
  const ctx = await b.newContext({ viewport: vp, hasTouch: !!touch, isMobile: !!touch });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 240000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 60000 });
  return { ctx, pg, errs };
}
// the page's own loop stopped and drawing off: the probe steps game time itself
const quiet = () => { const N = window.__night, R = window.__walkTest.renderer; N.S.running = false; if (N.S.raf) { cancelAnimationFrame(N.S.raf); N.S.raf = 0; } R.render = () => {}; };
// D: in the Mirror World with the dash bought
const dashRun = () => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  NS.act = 'sweep'; NS.actInfo = { scene: 'results', perfects: 3, goods: 0, misses: 0, actLaughs: 50, mask: 1 }; NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.mwPaged = 2;
  N.enterMW();
  const M = NS.mw, press = () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true })); };
  M.laughs = 40; M.dash = null; M.dashCd = 0; M.fall = null;
  const l0 = M.laughs; press();
  const a = { cost: N1.dash.cost, before: l0, after: M.laughs, dashed: !!M.dash, hud: '' };
  N.stepFrame(0.05); a.hud = document.getElementById('mwHud').textContent;
  M.dash = null; M.dashCd = 0; M.laughs = Math.max(0, N1.dash.cost - 0.5);
  const l1 = M.laughs; press();
  const b = { before: l1, after: M.laughs, dashed: !!M.dash };
  return { a, b, pad: document.getElementById('padDash').textContent };
};
// L: the lost last night's card as shown
const lossCard = () => { const N = window.__night; N.NS.result = 'lose'; N.NS.mwKept = 1; N.endCard(); return { lines: [...document.querySelectorAll('.card .loop p')].map((p) => p.textContent), quit: !!document.getElementById('quitJob') }; };
// T: the true ending stepped on game time; who steps in when, the camera, the frame, the words' place
const trueRun = async () => {
  const N = window.__night, NS = N.NS, N1 = N.N1;
  document.getElementById('quitJob').click();
  const order = [], caps = [], prompt = document.getElementById('prompt'), cv = window.__walkTest.renderer.domElement;
  const cap = (what) => { const p = prompt.getBoundingClientRect(), c = cv.getBoundingClientRect(); caps.push({ what, text: prompt.textContent, under: prompt.classList.contains('underPic'), gap: Math.round(p.top - c.bottom), top: Math.round(p.top), bottom: Math.round(p.bottom), winH: window.innerHeight, picBottom: Math.round(c.bottom) }); };
  let said = 0, k = 0, quitSeen = false;
  while (!(NS.end && NS.end.step === 'tthank') && k < 6000) {
    N.stepFrame(0.05); k++;
    const E = NS.end, figs = N.endObj.trueFig;
    if (!quitSeen && prompt.textContent === N1.trueQuitLine) { quitSeen = true; cap('I quit.'); }
    if (E && E.said > said) { said = E.said; const F = figs[said - 1]; order.push({ label: F.lab.textContent.replace(/\s+/g, ' ').trim(), shown: !F.lab.classList.contains('hidden'), visible: F.m.visible }); }
    if (k % 40 === 0) await new Promise((ok) => setTimeout(ok, 5));
  }
  if (!(NS.end && NS.end.step === 'tthank')) return { fail: 'did not reach the thanks: step ' + (NS.end && NS.end.step), order };
  cap('Thank you.');
  const cam = N.mwCam, E = NS.end;
  cam.updateMatrixWorld(true);
  const v = cam.position.clone(), figs = N.endObj.trueFig.map((F) => { v.set(F.at[0], F.h, F.at[1]).project(cam); const head = [+v.x.toFixed(2), +v.y.toFixed(2)]; v.set(F.at[0], 0, F.at[1]).project(cam); return { head, feet: [+v.x.toFixed(2), +v.y.toFixed(2)] }; });
  v.set(E.x, 0, E.z).project(cam);
  return { order, caps, cam: cam.position.toArray().map((x) => +x.toFixed(2)), fov: cam.fov, figs, him: [+v.x.toFixed(2), +v.y.toFixed(2)], want: { gap: N1.endCapGap, foot: N1.endCapFoot, say: N1.trueSay.map((x) => x[0]) } };
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errsAll = [];
  // ---------- D
  {
    const { ctx, pg, errs } = await open(b, '#n=3&m=2&s=0&b=dash&t=sweep&lo=0&sp=', { width: 1280, height: 720 });
    try {
      await pg.evaluate(quiet);
      const d = await pg.evaluate(dashRun);
      report(d.a.cost === 1 && d.a.dashed && Math.abs(d.a.before - d.a.after - 1) < 1e-6, 'D: a dash costs 1 Laugh and carries him', d.a);
      report(/\(-1\)/.test(d.a.hud), 'D: the Laugh spent shows beside the Laughs', { hud: d.a.hud });
      report(!d.b.dashed && d.b.after === d.b.before, 'D: with less than its cost he does not dash and pays nothing', d.b);
      // session 69: the pad is a picture over its cost
      report(d.pad === '-1', 'D: the touch pad names the cost', { pad: d.pad });
    } catch (e) { report(false, 'D: run', String(e).slice(0, 300)); }
    errsAll.push(...errs); await ctx.close();
  }
  // ---------- L
  for (const [tag, hash, want] of [['first fall', '#n=7&m=2&s=3&b=&t=&lo=0&sp=', 1], ['second fall', '#n=7&m=2&s=3&b=&t=&lo=0&sp=&f=1', 2], ['third fall', '#n=7&m=2&s=3&b=&t=&lo=0&sp=&f=2', 3]]) {
    const { ctx, pg, errs } = await open(b, hash, { width: 390, height: 844 }, true);
    try {
      await pg.evaluate(quiet);
      const c = await pg.evaluate(lossCard), i = c.lines.indexOf(`Falls: ${want}`);
      report(i === 1 && c.quit, `L ${tag}: the card counts his falls (Falls: ${want}) and offers "Quit the job."`, c);
      if (want === 1) report(c.lines.length === 3 && c.lines.indexOf('Again.') < 0, `L ${tag}: no "Again." yet`, c.lines);
      else report(c.lines.length === 4 && c.lines[i + 1] === 'Again.', `L ${tag}: "Again." on its own line right under the count`, c.lines);
    } catch (e) { report(false, `L ${tag}: run`, String(e).slice(0, 300)); }
    errsAll.push(...errs); await ctx.close();
  }
  // ---------- T
  for (const [tag, vp, touch] of [['desk', { width: 1280, height: 720 }, false], ['phone', { width: 390, height: 844 }, true], ['land', { width: 844, height: 390 }, true]]) {
    const { ctx, pg, errs } = await open(b, '#n=7&m=2&s=3&b=&t=&lo=0&sp=', vp, touch);
    try {
      await pg.evaluate(quiet);
      await pg.evaluate(lossCard);
      const t = await pg.evaluate(trueRun);
      if (t.fail) { report(false, `T ${tag}: reaches the thanks`, t); errsAll.push(...errs); await ctx.close(); continue; }
      const names = t.order.map((o) => o.label);
      const wantOrder = ['Nietzsche', 'Camus', 'Kierkegaard', 'Zhuangzi', 'Dazai'], words = ['Glückwunsch!', 'Félicitations !', 'Tillykke!', '恭喜', 'おめでとう'];
      report(names.length === 5 && wantOrder.every((n, i) => names[i].indexOf(n) >= 0 && names[i].indexOf(words[i]) >= 0) && t.order.every((o) => o.shown && o.visible), `T ${tag}: they step in Nietzsche, Camus, Kierkegaard, Zhuangzi, Dazai, each with his own word`, names);
      report(t.cam[0] === 0 && t.cam[1] === 2.1 && t.cam[2] === 6 && t.fov === 40, `T ${tag}: the camera is 6.0 m back at 2.1 m, 40 degrees`, { cam: t.cam, fov: t.fov });
      const inFrame = t.figs.filter((f) => Math.abs(f.head[0]) < 1 && f.head[1] < 1 && Math.abs(f.feet[0]) < 1 && f.feet[1] > -1).length;
      if (tag === 'desk') report(inFrame === 5 && Math.abs(t.him[0]) < 0.2 && t.him[1] > -1, 'T desk: all five in the frame head to foot, him in the middle', { figs: t.figs, him: t.him });
      else console.log(`INFO T ${tag}: ${inFrame} of 5 figures in the frame head to foot | ${JSON.stringify(t.figs)}`);
      const c2 = t.caps.filter((c) => c.text);
      const okCap = c2.length === 2 && c2.every((c) => c.under && ((c.gap >= 0 && c.gap <= t.want.gap + 1) || Math.abs(c.top - (c.winH - t.want.foot)) <= 1) && c.bottom <= c.winH);
      report(okCap, `T ${tag}: "I quit." and "Thank you." sit just under the picture, or at their usual place when the picture fills the height`, c2);
      if (tag === 'phone') report(c2.length === 2 && c2.every((c) => c.gap >= 0 && c.gap <= t.want.gap + 1), 'T phone: on the tall screen the words are within 8 px of the picture', c2.map((c) => ({ what: c.what, gap: c.gap, picBottom: c.picBottom, top: c.top })));
    } catch (e) { report(false, `T ${tag}: run`, String(e).slice(0, 300)); }
    errsAll.push(...errs); await ctx.close();
  }
  report(!errsAll.length, 'no page errors', errsAll.slice(0, 3));
  console.log(`RESULT s60 b2 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((x) => { console.log('FAIL probe error | ' + String(x && x.stack || x).slice(0, 400)); process.exit(1); });
