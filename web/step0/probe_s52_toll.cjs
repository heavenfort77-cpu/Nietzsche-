// Session 52 batch 3 (handoff open item since session 50; owner 29 Nov 05:50 item 6: "the amount of laugh earn should barely get the player out of
// Mirror world"). A bot sweep, not a gate on the numbers: on nights 1, 4 and 7 three bot players cross the game's own Mirror route and the probe logs
// the Laughs he brought, the Laughs left at each door and how the route ended (out, lost at 0, met the Performer on the last night).
// Runs on CI (tools/probe_ci.sh), software GL, logic only (rule 12): small viewport, the renderer's draw call replaced by a no-op (test side), the
// page's own loop stopped and game time stepped with window.__night.stepFrame at 0.05 s (the game's dt clamp); a cut waits on the page's fade. Movement is world-aligned
// (mwClown: stick x -> +x, stick y -> -z), so the bot steers by the stick toward each space's way out.
// Bots (lead's model, labelled; not measured players):
//   good: full stick, steers around every figure up (2.0 m), slaps a figure that stands within 1.1 m between him and the way out, drops (dodge, Space)
//         when a figure within 1.8 m shows its tell, reacts at once
//   mid:  0.8 stick, steers around figures within 1.2 m, reacts 0.4 s late (steering and dodge), a slow wander (+-25 degrees), slaps at 0.9 m
//   poor: 0.6 stick, no steering around figures, a wide wander (+-50 degrees), never gags or dodges
// Where the Laughs went, per run: the toll (M.tollRate x game time outside cuts), gags and drops (their N1 costs), the rest (hits and the gnaw).
// Laughs brought = tonight's act paid by the game's own fallPay at that skill (good 3 Perfect, mid 1 Perfect 2 Good, poor 2 Good 1 miss) plus the
// trip (N1.hurtTrip). Night 1 the fall, night 4 the drill, night 7 tit-for-tat (the tryout order).
// Checks (correctness only): no page error; every run ends (out, lost or the Performer) inside 300 s of game time; a door is logged for each space
// passed. Ends with RESULT s52 toll n of m pass, then one TABLE line per run.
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
const NIGHTS = [
  { n: 1, act: 'fall', hash: '' },
  { n: 4, act: 'drill', hash: '#n=4&m=2&s=0&b=&t=sweep.scale&lo=0&sp=photo.void.parade' },
  { n: 7, act: 'trade', hash: '#n=7&m=2&s=0&b=&t=sweep.scale.drill&lo=0&sp=photo.void.parade.tilt' },
];
const BOTS = {
  good: { stick: 1.0, avoid: 2.0, late: 0, wander: 0, slap: 1.1, dodge: 1.8, grades: ['perfect', 'perfect', 'perfect'] },
  mid: { stick: 0.8, avoid: 1.2, late: 0.4, wander: 25, slap: 0.9, dodge: 1.8, grades: ['perfect', 'good', 'good'] },
  poor: { stick: 0.6, avoid: 0, late: 0, wander: 50, slap: 0, dodge: 0, grades: ['good', 'good', 'miss'] },
};
async function open(b, hash) {
  const ctx = await b.newContext({ viewport: { width: 480, height: 270 } });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/${PAGE}${hash}`); if (hash) await pg.reload();
  await pg.waitForFunction(() => window.__night && window.__night.S.ready, null, { timeout: 180000 });
  await pg.waitForSelector('#logo.hidden', { state: 'attached', timeout: 30000 });
  return { ctx, pg, errs };
}
// one bot run in the page: enter the Mirror on the game's own route with the act's Laughs, step game time, steer, log each door
async function botRun(arg) {
  const { act, bot, seed } = arg;
  const N = window.__night, NS = N.NS, N1 = N.N1, S = N.S, R = window.__walkTest.renderer;
  if (!R.__noDraw) { R.__noDraw = true; R.render = () => {}; }
  let rs = seed; const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
  NS.act = act;
  const g = { perfect: 0, good: 0, miss: 0 }; for (const k of bot.grades) g[k]++;
  const actLaughs = N.fallPay('perfect') * g.perfect + N.fallPay('good') * g.good, brought = actLaughs + N1.hurtTrip;
  NS.actInfo = { scene: 'results', perfects: g.perfect, goods: g.good, misses: g.miss, actLaughs, mask: 1 };
  NS.hurt = { falls: 0, total: 0, rows: [], best: '', bestN: 0 }; NS.routeOrder = null; NS.laughs = brought; NS.mwPaged = 2;
  N.enterMW();
  S.running = false; if (S.raf) { cancelAnimationFrame(S.raf); S.raf = 0; }
  const M = NS.mw, route = M.route.map((r) => r.style), doors = [];
  const target = () => {
    if (M.space === 'corridor') return [0, N1.mwCorDoor - 0.3];
    const P = N.boxRoom(M.space);
    if (P) return [P.at[0] + M.vs * P.doorX, P.at[1] - P.half[1] + 0.1];
    if (M.space === 'void') { const V = N1.voidRoom, d = M.smile ? M.smile.spots[M.smile.i] : (M.vs === -1 ? [-V.doorAlt[0], V.doorAlt[1]] : V.door); return [V.at[0] + d[0], V.at[1] + d[1]]; }
    return [NS.escDoorX, NS.escDoorZ];
  };
  let t = 0, leg = M.leg, wand = 0, wandT = 0, seenAt = {}, tellAt = {}, slaps = 0, drops = 0, hits0 = M.laughs, end = '';
  const spent = { toll: 0, gags: 0, drops: 0, rest: 0 };
  const key = (type) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ', bubbles: true }));
  const dt = 0.05;
  while (t < 300) {
    if (M.over) { end = M.over === 'win' ? 'out' : M.over === 'lose' ? 'lost' : String(M.over); break; }
    if (M.perfMet) { end = 'performer'; break; }
    if (M.leg !== leg) { doors.push({ from: route[leg], laughs: +M.laughs.toFixed(1), t: +t.toFixed(1) }); leg = M.leg; }
    // a cut between spaces runs on the page's wall-clock fade (fadeThen): wait for it in real time, no game time passes
    if (M.cutting) { N.input.tx = 0; N.input.ty = 0; await new Promise((r) => setTimeout(r, 40)); continue; }
    let ix = 0, iy = 0, dodgeNow = false;
    if (!M.cutting && !(M.reveal > 0)) {
      const [tx, tz] = target(), dx = tx - M.x, dz = tz - M.z, d = Math.hypot(dx, dz) || 1;
      let vx = dx / d, vz = dz / d;
      if ((wandT -= dt) <= 0) { wand = (rnd() * 2 - 1) * bot.wander * Math.PI / 180; wandT = 1.5 + rnd() * 1.5; }
      const c = Math.cos(wand), s = Math.sin(wand); [vx, vz] = [vx * c - vz * s, vx * s + vz * c];
      for (const f of N.foes) {
        if (!f.alive) continue;
        const fx = M.x - f.x, fz = M.z - f.z, fd = Math.hypot(fx, fz);
        // a figure is seen only after the bot's reaction time
        const k = f.kind + (f.x * 10 | 0); if (fd < bot.avoid) { seenAt[k] = seenAt[k] === undefined ? t : seenAt[k]; } else delete seenAt[k];
        if (bot.avoid > 0 && fd < bot.avoid && t - seenAt[k] >= bot.late) { const w = (bot.avoid - fd) / bot.avoid * 1.6; vx += fx / fd * w; vz += fz / fd * w; }
        // slap one standing in the way to the door (ahead of him, within reach)
        if (bot.slap > 0 && fd < bot.slap && ((f.x - M.x) * dx + (f.z - M.z) * dz) / (fd * d) > 0.5 && M.cd <= 0 && M.laughs > N1.slap.cost + 1) { const l0 = M.laughs; N.gag('slap'); if (M.laughs < l0) { slaps++; spent.gags += l0 - M.laughs; } }
        // drop (dodge) when a figure near him shows its tell, after the bot's reaction time
        if (f.tell >= 0) { tellAt[k] = tellAt[k] === undefined ? t : tellAt[k]; } else delete tellAt[k];
        if (bot.dodge > 0 && f.tell >= 0 && fd < bot.dodge && t - tellAt[k] >= bot.late && !M.fall && M.laughs > N1.fall.cost + 1) { dodgeNow = true; }
      }
      const vl = Math.hypot(vx, vz) || 1;
      ix = vx / vl * bot.stick; iy = -vz / vl * bot.stick;
    }
    N.input.tx = ix; N.input.ty = iy;
    if (dodgeNow) { const l0 = M.laughs; key('keydown'); key('keyup'); if (M.laughs < l0) { drops++; spent.drops += l0 - M.laughs; } }
    const l1 = M.laughs, toll = !M.cutting && !M.perfMet ? (M.tollRate || 0) * dt : 0;
    N.stepFrame(dt); t += dt;
    const lost = l1 - M.laughs; if (lost > 0) { const a = Math.min(lost, toll); spent.toll += a; spent.rest += lost - a; }
  }
  N.input.tx = 0; N.input.ty = 0;
  if (!end) end = 'timeout';
  for (const k in spent) spent[k] = +spent[k].toFixed(1);
  return { brought, route, doors, end, left: +((NS.mw && NS.mw.laughs) || 0).toFixed(1), t: +t.toFixed(1), slaps, drops, spent, start: hits0 };
}
(async () => {
  await new Promise((r) => srv.listen(0, r));
  const b = await pw.chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  require('./probe_nav.cjs')(b);
  const rows = [], errsAll = [];
  for (const nt of NIGHTS) {
    for (const [name, bot] of Object.entries(BOTS)) {
      const { ctx, pg, errs } = await open(b, nt.hash);
      try {
        const night = await pg.evaluate(() => window.__night.NS.night);
        const r = await pg.evaluate(botRun, { act: nt.act, bot, seed: nt.n * 31 + name.length });
        r.night = night; r.bot = name; rows.push(r);
        report(night === nt.n, `night ${nt.n} ${name}: the page is on night ${nt.n}`, { night });
        report(r.end !== 'timeout', `night ${nt.n} ${name}: the route ends inside 300 s of game time (${r.end} at ${r.t} s)`, { end: r.end, t: r.t, doors: r.doors.length, route: r.route.length });
        const wantDoors = r.end === 'out' ? r.route.length - 1 : r.doors.length;
        report(r.doors.length === wantDoors && r.doors.every((d) => typeof d.laughs === 'number'), `night ${nt.n} ${name}: a door logged for each space passed`, { doors: r.doors.length, want: wantDoors });
      } catch (e) { report(false, `night ${nt.n} ${name}: probe crashed`, String(e).slice(0, 300)); }
      errsAll.push(...errs);
      await ctx.close();
    }
  }
  report(!errsAll.length, 'no page errors', errsAll.slice(0, 3));
  console.log(`RESULT s52 toll ${pass} of ${all} pass`);
  for (const r of rows) console.log(`TABLE night ${r.night} ${r.bot}: brought ${r.brought}, doors ${r.doors.map((d) => `${d.from} ${d.laughs}@${d.t}s`).join(' > ') || '-'}, end ${r.end} with ${r.left} at ${r.t}s (${r.left > 0 && r.brought ? Math.round(100 * r.left / r.brought) : 0}% left), slaps ${r.slaps}, drops ${r.drops}, spent ${JSON.stringify(r.spent)}, route ${r.route.join('.')}`);
  await b.close(); srv.close(); process.exit(pass === all ? 0 : 1);
})();
