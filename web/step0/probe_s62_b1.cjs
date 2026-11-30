// Session 62 batch 1: empty hands (owner 30 Nov 17:09 "panel decided then next batch", 17:26 "pick 1"; panel
// design/PANEL-s61-no-laughs-mirror-30nov.md, B 13 of 13, W2 10, D2 10, N1 13). Night1.html, software GL, game time only, the loop stopped and
// stepped by hand, nothing drawn in the stepped parts.
// B   at 0 Laughs the toll and the gnaw take nothing and do not end the night; a drain or a blow that empties him does not end it either;
//     a blow from a figure with empty hands ends it at once; a figure's steady drain ends it only after bareTouchSecs on him without a gap.
//     Real play: a Shame on him with empty hands ends the night, no sooner than its own tell plus bareTouchSecs.
// D2  slap, pie, drop and dash do nothing with empty hands (and work with Laughs: the control); the pads are disabled and say the lock word;
//     the HUD says bareHud; the tip is queued once.
// N1  the night's end names the figure that touched him (all 9 kinds), with another kind standing nearer; the card's first line is
//     "<name> got you this time." from N1.loseBy and N1.mwNames; every kind has a name.
// W2  the ring's door with empty hands: he is out (result 'bare'), the card reads N1.bareWhy, pressing its button takes no paint off
//     (Mask and the paint amount unchanged), the glass is kept whole and the shop line starts with N1.bareKept. Control: the same door with
//     Laughs is a win with N1.winWhy.
// Words: the intro page's fourth line is the owner's pick; the old line and the old cost tip are gone from the page.
// MUT=off serves the page with bareOn false (0 Laughs ends the night as before session 62): the B, D2 label and W2 lines must FAIL.
//     Touch means near: a blow or a drain from a figure farther than bareReach takes nothing and ends nothing; real play: a Stare 5 m away
//     looks at him for 6 s and the night goes on; a Stare 1 m away ends it after its tell.
// MUT=notell serves it with bareTouchSecs 0: the steady-drain lines must FAIL.
// MUT=far serves it with bareReach 99 (any blow from any distance): the far lines must FAIL.
// Ends with RESULT s62 b1 n of m pass.
const path = require('path'), http = require('http'), fs = require('fs');
const pw = require(path.join(__dirname, '..', 'node_modules', 'playwright-core'));
const ROOT = __dirname, PAGE = 'night1.html', MUT = process.env.MUT || '';
const MUTS = { off: ['  bareOn: true,', '  bareOn: false,'], notell: ['  bareTouchSecs: 0.4,', '  bareTouchSecs: 0,'], far: ['  bareReach: 1.6,', '  bareReach: 99,'] };
if (MUT && !MUTS[MUT]) { console.log('FAIL unknown MUT ' + MUT); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  if (MUT && path.basename(f) === PAGE) {
    const h = fs.readFileSync(f, 'utf8'), [a, z] = MUTS[MUT];
    if (h.split(a).length !== 2) { console.log('FAIL mutation anchor not found once: ' + a); process.exit(1); }
    r.end(h.replace(a, z)); return;
  }
  r.end(fs.readFileSync(f));
});
let pass = 0, all = 0;
const report = (ok, name, info) => { all++; if (ok) pass++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name} | ${JSON.stringify(info)}`); };
const PICK = 'No Laughs left? The Mirror has nothing to drink. Run with empty hands. One touch ends the night.';
const KINDS = ['light', 'whisper', 'stare', 'shame', 'sergeant', 'weigher', 'neighbour', 'double', 'performer'];

// in the page: enter the Mirror World with `laughs`, the loop stopped, nothing drawn
const ENTER = (laughs) => {
  const N = window.__night, NS = N.NS, S = N.S, R = window.__walkTest.renderer;
  if (!R.__noDraw) { R.__noDraw = true; R.render = () => {}; }
  NS.act = 'fall'; NS.actInfo = { scene: 'results', perfects: 0, goods: 0, misses: 2, actLaughs: 0, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = laughs; NS.mwPaged = 2;
  N.enterMW();
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  return NS.mw.route.map((l) => l.style);
};
// in the page, one call, no waiting: every rule that needs no card
const RULES = (KINDS) => {
  const N = window.__night, NS = N.NS, N1 = N.N1, M = NS.mw, o = {};
  const empty = () => { for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0; M.queue.length = 0; };
  const fresh = (l) => { M.over = ''; M.by = ''; M.laughs = l; M.fall = null; M.dash = null; M.dashCd = 0; M.cd = 0; M.cutting = false; M.bareAt = -9; M.bareFrom = 0; };
  const steps = (s) => { for (let i = 0, n = Math.round(s * 20); i < n && !M.over; i++) N.stepFrame(0.05); };
  const at = (kind, d) => ({ kind, x: M.x + d, z: M.z });
  empty();
  // B: entry with 0 Laughs, no figure about: 20 s of game time
  o.entry = { laughs: M.laughs, tollRate: M.tollRate };
  N.stepFrame(0.05);
  o.tip = [M.tip].concat(M.tips).indexOf(N1.bareTip) >= 0;
  steps(20); o.entry.over = M.over; o.entry.after = M.laughs; o.entry.tollPaid = M.tollPaid;
  o.hud = document.getElementById('mwHud').textContent;
  o.pads = ['padSlap', 'padPie', 'padFall', 'padDash'].map((id) => { const b = document.getElementById(id); return { id, text: b.textContent, off: b.disabled }; });
  o.words = { hud: N1.bareHud, lock: N1.bareLock };
  // B: the toll's and the gnaw's own drain at 0, and a drain that empties him
  fresh(0); N.mwDrain(5); o.drain0 = M.over;
  fresh(3); N.mwDrain(5); o.drainTo0 = { over: M.over, laughs: M.laughs };
  fresh(3); N.mwHurt(50, true, at('stare', 0.5)); o.blowTo0 = { over: M.over, laughs: M.laughs };
  // D2: the tricks with empty hands, then with Laughs (control)
  const tricks = (l) => {
    const r = {};
    fresh(l); NS.pies = 3; N.gag('slap', null); r.slap = { laughs: M.laughs, cd: M.cd };
    fresh(l); N.gag('pie', null); r.pie = { laughs: M.laughs, cd: M.cd };
    fresh(l); N.pratfall(); r.drop = { laughs: M.laughs, fall: !!M.fall }; M.fall = null; N.gpStop(N.chars.clown);
    if (NS.bought.indexOf('dash') < 0) NS.bought.push('dash');
    fresh(l); N.dash(); r.dash = { laughs: M.laughs, dash: !!M.dash }; M.dash = null;
    return r;
  };
  o.locked = tricks(0); o.free = tricks(40);
  fresh(40); N.stepFrame(0.05); o.padsFree = ['padSlap', 'padFall'].map((id) => { const b = document.getElementById(id); return { id, text: b.textContent, off: b.disabled }; });
  // B: a steady drain with empty hands: no end before bareTouchSecs, an end soon after; a gap starts the count again
  const hold = (plan) => { fresh(0); M.t = 100; let t = 0; for (const [on, s] of plan) for (let i = 0, n = Math.round(s * 60); i < n && !M.over; i++) { M.t += 1 / 60; t += 1 / 60; if (on) N.mwDrain(0.1, at('shame', 0.4)); } return { over: M.over, by: M.by, t: +t.toFixed(3) }; };
  o.steady = hold([[1, 2]]); o.short = hold([[1, 0.3]]); o.gap = hold([[1, 0.3], [0, 0.3], [1, 0.3]]); o.touchSecs = N1.bareTouchSecs;
  // real play: a Shame on him with empty hands
  empty(); fresh(0); M.t = 200; N.addFoe('shame');
  { const f = N.foes[N.foes.length - 1]; f.x = M.x + 0.3; f.z = M.z; f.stun = 0; f.reach = 0; f.cling = false; let t = 0; while (t < 12 && !M.over) { N.stepFrame(0.05); t += 0.05; } o.shame = { over: M.over, by: M.by, t: +t.toFixed(2), tell: f.cfg.tell }; }
  // N1: a blow from each kind with empty hands, a Stare standing nearer than anything
  empty(); N.addFoe('stare'); { const f = N.foes[N.foes.length - 1]; f.x = M.x + 0.2; f.z = M.z; }
  o.blows = KINDS.map((k) => { fresh(0); N.mwHurt(5, false, at(k, 1.2)); return { k, over: M.over, by: M.by, name: N1.mwNames[k], line: N1.mwNames[k] ? N1.loseBy.replace('{who}', N1.mwNames[k]) : '' }; });
  // touch means near: a blow and a steady drain from 5 m, then a real Stare 5 m away for 6 s, then 1 m away
  fresh(0); N.mwHurt(5, false, at('stare', 5)); o.farBlow = M.over;
  fresh(0); M.t = 300; for (let i = 0; i < 120 && !M.over; i++) { M.t += 1 / 60; N.mwDrain(0.1, at('light', 5)); } o.farDrain = M.over;
  o.reach = N1.bareReach;
  const stare = (d) => { empty(); fresh(0); N.addFoe('stare'); const f = N.foes[N.foes.length - 1]; f.x = M.x + d; f.z = M.z; f.yaw = Math.atan2(M.x - f.x, M.z - f.z); f.gazeT = 0; f.judgeT = 0; let t = 0; while (t < 6 && !M.over) { N.stepFrame(0.05); t += 0.05; } return { over: M.over, by: M.by, t: +t.toFixed(2), gazed: +f.gazeT.toFixed(2), d: +Math.hypot(f.x - M.x, f.z - M.z).toFixed(2) }; };
  o.stareFar = stare(5); o.stareNear = stare(1);
  o.page4 = N1.mwPageList[1][1][3]; o.costTip = N.TIPS.cost; o.costKey = N1.costTip;
  return o;
};
// in the page: to the ring's door with `laughs`, no figure about
const DOOR = (laughs) => {
  const N = window.__night, NS = N.NS, M = NS.mw;
  for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0; M.queue.length = 0;
  if (M.bag) M.bag.length = 0; M.brk = null;
  N.mwLeaveLeg(); M.leg = M.route.length - 1; N.mwEnterLeg(M); M.queue.length = 0;
  for (const f of N.foes) { f.alive = false; f.root.visible = false; } N.foes.length = 0;
  M.laughs = laughs; M.shards = 6; M.over = ''; M.cutting = false; M.fall = null;
  const paint = N.chars.clown.face.material.uniforms.uPaintAmt.value;
  M.x = NS.escDoorX; M.z = NS.escDoorZ + 0.3;
  for (let i = 0; i < 4 && !M.over; i++) N.stepFrame(0.05);
  return { space: M.space, over: M.over, result: NS.result, kept: NS.mwKept, mask: NS.mask, paint };
};
// the cards after the Mirror World, by condition (wall-clock fades): the Nietzsche card, then the card at the mirror, its button, the shop
async function cards(pg) {
  await pg.waitForFunction(() => { const b = document.querySelector('#toKept'); return document.querySelector('#smallGo') || (b && !b.classList.contains('held')); }, null, { timeout: 180000 });
  await pg.evaluate(() => { const b = document.querySelector('#toKept'); if (b && !document.querySelector('#smallGo')) b.click(); });
  await pg.waitForFunction(() => document.querySelector('#smallGo'), null, { timeout: 180000 });
  const card = await pg.evaluate(() => ({ lines: [...document.querySelectorAll('.pageTxt p')].map((p) => p.textContent), button: document.querySelector('#smallGo').textContent, mask: window.__night.NS.mask, paint: window.__night.chars.clown.face.material.uniforms.uPaintAmt.value }));
  await pg.evaluate(() => document.querySelector('#smallGo').click());
  await pg.waitForFunction(() => window.__night.NS.keptLine && document.querySelector('#keptLine'), null, { timeout: 180000 });
  const after = await pg.evaluate(() => { const N = window.__night, NS = N.NS; return { done: NS.smallDone, mask: NS.mask, paint: N.chars.clown.face.material.uniforms.uPaintAmt.value, kept: NS.mwKept, shop: document.querySelector('#keptLine').textContent }; });
  return { card, after };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const open = async () => {
    const pg = await b.newPage({ viewport: { width: 480, height: 270 }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 300000 });
    return pg;
  };
  const N1 = await (async () => { const pg = await open(); const v = await pg.evaluate(() => { const c = window.__night.N1; return { bareWhy: c.bareWhy, winWhy: c.winWhy, loseWhy: c.loseWhy, bareKept: c.bareKept, loseBy: c.loseBy, names: c.mwNames, winDone: c.winDone }; }); await pg.close(); return v; })();

  // page 1: the rules
  try {
    const pg = await open();
    const route = await pg.evaluate(ENTER, 0);
    const o = await pg.evaluate(RULES, KINDS);
    console.log(`INFO night 1 route ${route.join('.')}, entry ${JSON.stringify(o.entry)}`);
    report(o.entry.laughs === 0 && o.entry.over === '' && o.entry.after === 0 && o.entry.tollPaid === 0, 'B: 20 s in the Mirror World with 0 Laughs and no figure about: the night goes on, no toll is taken', o.entry);
    report(o.drain0 === '', 'B: the toll or the gnaw draining at 0 Laughs does not end the night', { over: o.drain0 });
    report(o.drainTo0.over === '' && o.drainTo0.laughs === 0, 'B: a drain that takes his last Laughs leaves him with empty hands, the night goes on', o.drainTo0);
    report(o.blowTo0.over === '' && o.blowTo0.laughs === 0, 'B: a blow that takes his last Laughs leaves him with empty hands, the night goes on', o.blowTo0);
    report(o.hud.indexOf(o.words.hud) >= 0, 'D2: the HUD says his hands are empty', { hud: o.hud });
    report(o.pads.every((p) => p.off && p.text.indexOf(o.words.lock) >= 0), 'D2: every pad is disabled and says the lock word', o.pads);
    report(o.tip, 'D2: the empty-hands tip is queued', { tip: o.tip });
    const L = o.locked, F = o.free;
    report(L.slap.laughs === 0 && L.slap.cd === 0 && L.pie.cd === 0 && !L.drop.fall && !L.dash.dash, 'D2: slap, pie, drop and dash do nothing with empty hands', L);
    report(F.slap.laughs < 40 && F.slap.cd > 0 && F.pie.laughs < 40 && F.drop.fall && F.drop.laughs < 40 && F.dash.dash, 'control: with 40 Laughs each trick works and costs', F);
    report(o.padsFree.every((p) => !p.off && p.text.indexOf(o.words.lock) < 0), 'control: with Laughs again the pads are free and show their cost', o.padsFree);
    report(o.steady.over === 'lose' && o.steady.by === 'shame' && o.steady.t >= o.touchSecs && o.steady.t <= o.touchSecs + 0.1, `B: a figure's steady drain ends the night after ${o.touchSecs} s on him, named`, o.steady);
    report(o.short.over === '', 'B: 0.3 s of a steady drain does not end the night', o.short);
    report(o.gap.over === '', 'B: 0.3 s, a 0.3 s gap, 0.3 s: the count starts again, the night goes on', o.gap);
    report(o.shame.over === 'lose' && o.shame.by === 'shame' && o.shame.t >= o.shame.tell + o.touchSecs - 0.06, 'B, real play: a Shame on him with empty hands ends the night, after its tell and the touch time', o.shame);
    const bad = o.blows.filter((x) => x.over !== 'lose' || x.by !== x.k);
    report(bad.length === 0, 'N1: a blow with empty hands ends the night and names its own figure, with a Stare standing nearer (9 kinds)', { bad, n: o.blows.length });
    report(o.farBlow === '' && o.farDrain === '', `B: a blow and a drain from a figure 5 m away (past bareReach ${o.reach} m) end nothing with empty hands`, { blow: o.farBlow, drain: o.farDrain });
    report(o.stareFar.over === '' && o.stareFar.gazed > 1, 'B, real play: a Stare 5 m away looks at him for 6 s with empty hands and the night goes on', o.stareFar);
    report(o.stareNear.over === 'lose' && o.stareNear.by === 'stare' && o.stareNear.t >= 0.55, 'B, real play: a Stare 1 m away ends the night with its gaze, after its tell', o.stareNear);
    const noName = o.blows.filter((x) => !x.name || x.line !== `${x.name} got you this time.`);
    report(noName.length === 0, 'N1: every kind has a name and its card line', { noName });
    report(o.page4 === PICK, "words: the intro page's fourth line is the owner's pick", { line: o.page4 });
    report(o.costTip === o.costKey && !/wake/.test(o.costTip), 'words: the cost tip comes from its config key and no longer says he wakes at the mirror', { tip: o.costTip });
    const html = fs.readFileSync(path.join(ROOT, PAGE), 'utf8');
    report(html.indexOf('No Laughs left? You wake up at the mirror') < 0 && html.indexOf('At 0 Laughs you wake at the mirror') < 0, 'words: the two lines B makes untrue are gone from the page', {});
    await pg.close();
  } catch (e) { report(false, 'page 1 (rules): probe crashed', String(e && e.stack || e).slice(0, 300)); }

  // page 2: the door with empty hands; page 3: the door with Laughs; page 4: a touch with empty hands, to the card
  for (const kase of ['bare', 'win', 'touch']) {
    try {
      const pg = await open();
      await pg.evaluate(ENTER, kase === 'win' ? 30 : 0);
      let d;
      if (kase === 'touch') d = await pg.evaluate(() => { const N = window.__night, M = N.NS.mw; M.shards = 6; M.laughs = 0; N.mwHurt(5, false, { kind: 'stare', x: M.x + 1, z: M.z }); return { over: M.over, result: N.NS.result, kept: N.NS.mwKept, mask: N.NS.mask, paint: N.chars.clown.face.material.uniforms.uPaintAmt.value }; });
      else d = await pg.evaluate(DOOR, kase === 'win' ? 30 : 0);
      const c = await cards(pg);
      const info = { door: d, card: c.card, after: c.after };
      if (kase === 'bare') {
        report(d.over === 'bare' && d.result === 'bare', 'W2: the ring door with empty hands: he is out, result bare', d);
        report(JSON.stringify(c.card.lines) === JSON.stringify(N1.bareWhy) && c.card.lines[0] === 'You got out with nothing.' && c.card.lines[1] === 'The paint stays.', 'W2: the card reads "You got out with nothing." "The paint stays."', c.card);
        report(c.after.mask === d.mask && c.after.mask === c.card.mask && c.after.paint === c.card.paint && c.after.done !== N1.winDone, 'W2: no paint comes off (Mask and the paint amount unchanged)', info);
        report(d.kept === 6 && c.after.shop.indexOf(N1.bareKept) === 0, 'W2: the glass is kept whole and the shop line says he got out with empty hands', { kept: d.kept, shop: c.after.shop });
      } else if (kase === 'win') {
        report(d.over === 'win' && JSON.stringify(c.card.lines) === JSON.stringify(N1.winWhy) && c.after.done === N1.winDone, 'control: the ring door with 30 Laughs is a win with the win card and the wipe', info);
      } else {
        report(d.over === 'lose' && c.card.lines[0] === 'The Stare got you this time.' && JSON.stringify(c.card.lines.slice(1)) === JSON.stringify(N1.loseWhy.slice(1)), 'N1: the loss card names the figure: "The Stare got you this time."', c.card);
        report(d.kept === 3 && c.after.mask === d.mask, 'N1: a loss keeps half the glass and no paint comes off, as before', { kept: d.kept, mask: [d.mask, c.after.mask] });
      }
      await pg.close();
    } catch (e) { report(false, `page ${kase}: probe crashed`, String(e && e.stack || e).slice(0, 300)); }
  }
  report(errs.length === 0, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s62 b1 ${pass} of ${all} pass${MUT ? ' (MUT=' + MUT + ')' : ''}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
