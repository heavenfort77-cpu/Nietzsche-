// Session 62 batch 3: the owner's fault calls of 1 Dec 00:43 on a player's comment and screenshot (design/OPEN-FAULTS-s62.md items 1-3).
// F75 "must fall, must show thought": the corridor may not end until he has fallen for the girl and her "...on purpose." has been followed by his
//     thought; her FALL prompt shows wherever he walks past her (the middle of the hall and the far side, not only within 1.5 m of her);
//     the goal line points to her until he has fallen.
// F76 the pie's words are true: the take caption, the switched-off dressing-table item, the no-pies tip and the props girl's words agree with
//     the number of pies (N1.pies) and the throw's cost (N1.pie.cost), say nothing is free, and say "in hand" only if a pie is drawn there.
// Night1.html, software GL, the loop stopped and stepped by hand (game time), nothing drawn while stepping.
// Ends with RESULT s62 b3 n of m pass.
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
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

// in the page: from the walk scene, past the rope and the whiteface, at (x, y), the loop stopped, nothing drawn
const PLACE = ([x, y]) => {
  const N = window.__night, NS = N.NS, S = N.S, W = window.__walkTest;
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  if (!W.renderer.__noDraw) { W.renderer.__noDraw = true; W.renderer.render = () => {}; }
  NS.verbs.fall = true; NS.wfStopped = 1; NS.wfHold = 0; NS.anim = null;
  S.x = x; S.y = y;
  return { scene: NS.scene, x: S.x, y: S.y, endY: S.data.endY };
};
// in the page: hold "up" for `secs` of game time; record the prompt, the goal and the thought on the way
const HOLD = (secs) => {
  const N = window.__night, NS = N.NS, S = N.S, W = window.__walkTest, o = { prompt: '', goal: '', goals: [], ended: false, yMax: S.y, thought: '' };
  const verb = document.getElementById('verb'), goal = document.getElementById('goal'), th = document.getElementById('thought');
  for (let t = 0; t < secs && !S.ended; t += 0.05) {
    W.input.kx = 0; W.input.ky = NS.anim || NS.belong === 2 ? 0 : 1;
    N.stepFrame(0.05);
    if (!verb.classList.contains('hidden') && !o.prompt) o.prompt = verb.textContent;
    if (o.goals.indexOf(goal.textContent) < 0) o.goals.push(goal.textContent);
    if (!th.classList.contains('hidden') && !o.thought) o.thought = th.textContent;
    o.yMax = Math.max(o.yMax, S.y);
  }
  W.input.ky = 0;
  o.ended = S.ended; o.goal = goal.textContent; o.trip = NS.verbs.trip; o.belong = NS.belong; o.y = +S.y.toFixed(2); o.yMax = +o.yMax.toFixed(2);
  return o;
};
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const errs = [];
  const toWalk = async () => {
    const pg = await b.newPage({ viewport: { width: 640, height: 360 }, deviceScaleFactor: 1 });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready && !document.getElementById('start').disabled, null, { timeout: 300000 });
    await sleep(3400); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__night.NS.scene !== 'title' && window.__night.NS.scene !== 'logo', null, { timeout: 180000 });
    await sleep(1500); await pg.keyboard.press('Space');
    for (let i = 0; i < 12; i++) {
      const sc = await pg.evaluate(() => window.__night.NS.scene);
      if (sc === 'walk') break;
      if (sc === 'note') { await pg.keyboard.press('Enter'); await sleep(1500); continue; }
      if (sc === 'boardwall') { await pg.keyboard.press('Digit1'); await sleep(1200); continue; }
      await pg.keyboard.press('Enter'); await sleep(1500);
    }
    await pg.waitForFunction(() => window.__night.NS.scene === 'walk' && window.__night.S.mode !== 'act', null, { timeout: 180000 });
    await sleep(800);
    return pg;
  };
  // F75: the middle of the hall, then the far side; on each, walk on, press the prompt if it shows, walk on again
  // the hall near her runs x -2.7 to 0.2 (shots.json walk rect); she stands at x -2.25. Run 242 placed the far side at x 1.8, off the floor
for (const [name, x] of [['far side of the hall (x 0.1)', 0.1], ['middle of the hall (x -1.2)', -1.2]]) {
    try {
      const pg = await toWalk();
      const at = await pg.evaluate(PLACE, [x, 15.6]);
      const a = await pg.evaluate(HOLD, 12);
      const goalTrip = await pg.evaluate(() => window.__night.N1.goalText.entranceTrip || '');
      report(!a.ended, `F75 ${name}: walking on without the fall does not end the corridor`, { at, ended: a.ended, yMax: a.yMax, endY: at.endY });
      report(/fall/i.test(a.prompt), `F75 ${name}: her FALL prompt shows as he passes her`, { prompt: a.prompt });
      report(goalTrip && a.goals.indexOf(goalTrip) >= 0 && !/^Walk into the light/.test(a.goal), `F75 ${name}: the goal line points to her until he falls`, { goals: a.goals, goalTrip });
      if (!a.ended && a.prompt) {
        await pg.evaluate(() => document.getElementById('verb').click());
        const c = await pg.evaluate(HOLD, 30);
        const want = await pg.evaluate(() => { const N = window.__night; return N.N1.belongNights[N.NS.night - 1] || N.N1.belongText; });
        report(c.trip && c.thought === want, `F75 ${name}: after the fall his thought shows`, { trip: c.trip, thought: c.thought.slice(0, 60), want: want.slice(0, 60) });
        report(c.ended && c.belong === 3, `F75 ${name}: after the thought the corridor ends as he walks on`, { ended: c.ended, belong: c.belong, y: c.y });
        report(c.goals.indexOf(goalTrip) < 0 || c.goal !== goalTrip, `F75 ${name}: after the fall the goal no longer points to her`, { goal: c.goal });
      } else {
        report(false, `F75 ${name}: after the fall his thought shows`, { skipped: 'the corridor ended or no prompt' });
        report(false, `F75 ${name}: after the thought the corridor ends as he walks on`, { skipped: 'the corridor ended or no prompt' });
        report(false, `F75 ${name}: after the fall the goal no longer points to her`, { skipped: 'the corridor ended or no prompt' });
      }
      await pg.close();
    } catch (e) { report(false, `F75 ${name}: probe crashed`, String(e && e.stack || e).slice(0, 300)); }
  }
  // F76: every pie word against the build's numbers
  try {
    const pg = await b.newPage({ viewport: { width: 640, height: 360 } });
    pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}`);
    await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 300000 });
    const w = await pg.evaluate(() => {
      const N1 = window.__night.N1, C = window.__walkTest.CONFIG, girl = N1.crew.find((m) => m.id === 'props_girl'), prep = (C.prep || []).find((p) => p.id === 'pie');
      return { pies: N1.pies, cost: N1.pie.cost, hand: !!N1.pieHand, take: N1.verbCap.take, prep: prep ? prep.note : '', noPies: N1.noPiesTip || '', line: girl.line, lines: girl.lines || {}, verbText: girl.verbText };
    });
    const n = String(w.pies), word = WORDS[w.pies] || n;
    const says = (t) => new RegExp('\\b(' + n + '|' + word + ')\\b', 'i').test(t);
    report(!/free/i.test(w.take) && says(w.take) && new RegExp('\\b' + w.cost + ' Laughs').test(w.take) && (w.hand || !/in hand/i.test(w.take)), 'F76 the take caption: the number of pies, the throw\'s cost in Laughs, nothing free, "in hand" only if drawn', w);
    report(!/free/i.test(w.prep) && (!w.prep || new RegExp('\\b' + w.cost + ' Laughs').test(w.prep)), 'F76 the dressing-table item (switched off): nothing free, the throw\'s cost in Laughs', { note: w.prep });
    report(w.noPies && !/\bhad one\b/i.test(w.noPies) && (w.pies < 2 || says(w.noPies)), 'F76 the no-pies tip comes from a config key and gives the number she had', { tip: w.noPies });
    const sing = /\b(your|the|a) pie\b/i, girlWords = [w.line, w.verbText].concat(Object.values(w.lines));
    report(w.pies < 2 ? true : girlWords.every((t) => !sing.test(t)), 'F76 the props girl\'s words: no single pie when she gives more than one', { words: girlWords, pies: w.pies });
    const html = fs.readFileSync(path.join(ROOT, PAGE), 'utf8');
    report(html.indexOf("tip('No pies. The props girl had one for you.')") < 0, 'F76 no pie tip written as a literal in the code', {});
    await pg.close();
  } catch (e) { report(false, 'F76: probe crashed', String(e && e.stack || e).slice(0, 300)); }
  report(errs.length === 0, 'no page errors', errs.slice(0, 2));
  console.log(`RESULT s62 b3 ${pass} of ${all} pass`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})().catch((e) => { console.log('FAIL probe error | ' + String(e && e.stack || e).slice(0, 400)); process.exit(1); });
